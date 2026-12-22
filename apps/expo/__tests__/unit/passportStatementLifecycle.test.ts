/**
 * When may a passport statement reach a public relay (docs/ref/17)?
 *
 * Failure modes covered: a scan publishes; the 30-day renewal publishes what the
 * user never chose; turning it off (or deleting the passport) leaves it up; a
 * half-sent publish is forgotten; a blind relay read withdraws nothing wrongly
 * or is taken as "nothing there"; an opted-in statement is withdrawn.
 */
import { beforeAll, beforeEach, describe, expect, it, mock } from 'bun:test';
import { PASSPORT_STATEMENT_D_TAG, buildPassportEvent, ok, type PassportStatement } from '@solidarity/shared';

import type { StatementDeps } from '../../src/passport/statementLifecycle';
import type { NostrEvent, UnsignedNostrEvent } from '@solidarity/shared';

const values = new Map<string, string>();

beforeAll(async () => {
  await mock.module('@/storage/mmkv', () => ({
    getMmkv: () => ({
      getString: (key: string): string | undefined => values.get(key),
      set: (key: string, value: string): void => { values.set(key, value); },
      remove: (key: string): void => { values.delete(key); },
      getAllKeys: (): string[] => Array.from(values.keys()),
    }),
  }));
});

const load = async () => ({
  ...(await import('../../src/passport/statementLifecycle')),
  ...(await import('../../src/passport/statementStore')),
});

const NPUB_HEX = 'a'.repeat(64);
const DAY = 86_400_000;
const START = 1_800_000_000_000;

let published: NostrEvent[] = [];
let accept = true;
let clock = START;
let relay: { events: NostrEvent[]; confirmed: boolean } = { events: [], confirmed: true };
let duringPublish: () => void = () => undefined;

const signed = (unsigned: UnsignedNostrEvent): NostrEvent => ({
  ...unsigned,
  created_at: unsigned.created_at ?? 0,
  id: `id-${String(unsigned.created_at)}-${String(unsigned.kind)}`,
  pubkey: NPUB_HEX,
  sig: 'sig',
});

const deps: StatementDeps = {
  pubkey: async () => NPUB_HEX,
  sign: async (statement: PassportStatement) =>
    ok(signed(buildPassportEvent(statement, { platform: 'android', chain: ['a', 'b'], signature: 's' }))),
  signPlain: async (unsigned) => signed(unsigned),
  publish: async (event) => {
    duringPublish();
    published.push(event);
    return accept;
  },
  fetchOwn: async () => relay,
  now: () => clock,
};

const INPUT = {
  npubHex: NPUB_HEX,
  ageOver18: true,
  nullifier: 'b'.repeat(64),
  readAt: START - 1000,
  passportExpiresAt: START + 1000 * DAY,
  credentialId: 'card-1',
};

const statements = () => published.filter((e) => e.kind === 30078 && e.content !== '');
const empties = () => published.filter((e) => e.kind === 30078 && e.content === '');

beforeEach(() => {
  values.clear();
  published = [];
  accept = true;
  clock = START;
  relay = { events: [], confirmed: true };
  duringPublish = () => undefined;
});

describe('saving a passport', () => {
  it('signs on the phone and publishes nothing, then or 31 days later', async () => {
    const m = await load();
    expect((await m.recordStatement(deps, INPUT)).ok).toBe(true);
    clock += 31 * DAY;
    await m.renewStatement(deps);
    expect(published).toEqual([]);
    expect(m.countingState(NPUB_HEX, clock)).toBe('off');
  });
});

describe('counting as a real person', () => {
  it('publishes with the nullifier only when turned on, and renews after 30 days', async () => {
    const m = await load();
    await m.recordStatement(deps, INPUT);
    expect((await m.setCounting(deps, true)).ok).toBe(true);
    expect(statements()[0]?.tags).toContainEqual(['n', INPUT.nullifier]);
    expect(m.countingState(NPUB_HEX, clock)).toBe('on');
    expect(m.readWithdrawal()).toBeNull();
    clock += 31 * DAY;
    await m.renewStatement(deps);
    expect(statements()).toHaveLength(2);
  });

  it('turning it off replaces the statement with a newer empty one and stops renewals', async () => {
    const m = await load();
    await m.recordStatement(deps, INPUT);
    await m.setCounting(deps, true);
    await m.setCounting(deps, false);
    expect(empties()[0]?.created_at).toBeGreaterThan(statements()[0]!.created_at);
    expect(published.find((e) => e.kind === 5)?.tags).toContainEqual(['a', `30078:${NPUB_HEX}:${PASSPORT_STATEMENT_D_TAG}`]);
    clock += 31 * DAY;
    await m.renewStatement(deps);
    expect(statements()).toHaveLength(1);
  });

  it('says so when turning it off could not reach the relays', async () => {
    const m = await load();
    await m.recordStatement(deps, INPUT);
    await m.setCounting(deps, true);
    accept = false;
    expect((await m.setCounting(deps, false)).ok).toBe(false);
    expect(m.readWithdrawal()).not.toBeNull();
  });

  it('is not on when too few relays took it, and takes back what some may have', async () => {
    const m = await load();
    await m.recordStatement(deps, INPUT);
    accept = false;
    expect((await m.setCounting(deps, true)).ok).toBe(false);
    expect(m.countingState(NPUB_HEX, clock)).toBe('off');
    expect(m.readWithdrawal()).not.toBeNull();
    accept = true;
    await m.flushWithdrawal(deps);
    expect(empties().length).toBeGreaterThan(0);
    expect(m.readWithdrawal()).toBeNull();
  });

  it('deleting the passport withdraws it, even while it is still being published', async () => {
    const m = await load();
    await m.recordStatement(deps, INPUT);
    duringPublish = () => {
      duringPublish = () => undefined;
      m.forgetPassportStatement();
    };
    expect((await m.setCounting(deps, true)).ok).toBe(false);
    expect(empties()[0]?.created_at).toBeGreaterThan(statements()[0]!.created_at);
    expect(m.readStoredStatement()).toBeNull();
  });

  it('cannot be turned on for another key or an expired passport', async () => {
    const m = await load();
    await m.recordStatement(deps, INPUT);
    expect(m.countingState('c'.repeat(64), clock)).toBe('needsRescan');
    expect(m.countingState(NPUB_HEX, INPUT.passportExpiresAt)).toBe('needsRescan');
  });
});

describe('statements published by older versions', () => {
  const old = (nullifier?: string): NostrEvent =>
    signed(
      buildPassportEvent(
        { v: 1, holder: 'npub1x', ageOver18: true, readAt: 1, signedAt: START / 1000, ...(nullifier ? { nullifier } : {}) },
        { platform: 'android', chain: ['a', 'b'], signature: 's' },
      ),
    );

  it('withdraws one the user never opted in to, and says so once', async () => {
    const m = await load();
    relay = { events: [old()], confirmed: true };
    expect(await m.withdrawUnchosenOnce(deps)).toBe(true);
    expect(empties()).toHaveLength(1);
    expect(await m.withdrawUnchosenOnce(deps)).toBe(false);
    expect(empties()).toHaveLength(1);
  });

  it('keeps one the user opted in to', async () => {
    const m = await load();
    relay = { events: [old(INPUT.nullifier)], confirmed: true };
    await m.withdrawUnchosenOnce(deps);
    expect(published).toEqual([]);
  });

  it('asks again later when the relays could not confirm there is nothing', async () => {
    const m = await load();
    relay = { events: [], confirmed: false };
    await m.withdrawUnchosenOnce(deps);
    relay = { events: [old()], confirmed: true };
    expect(await m.withdrawUnchosenOnce(deps)).toBe(true);
  });
});
