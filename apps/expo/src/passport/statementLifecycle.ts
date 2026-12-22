/**
 * When a passport statement reaches a public relay (docs/ref/17): only after the
 * user turns on "Count me as a real person", then every 30 days until they turn
 * it off or delete the passport. Saving a passport signs one on this phone to
 * prove the read (L3) and throws the event away.
 *
 * Relays, keys and the clock come in as `StatementDeps`; `npubBinding.ts` wires
 * the real ones.
 */
import {
  PASSPORT_STATEMENT_D_TAG,
  WITNESS_EVENT_KIND,
  err,
  hexToNpub,
  ok,
  type NostrEvent,
  type PassportStatement,
  type Result,
  type UnsignedNostrEvent,
} from '@solidarity/shared';

import {
  clearWithdrawal,
  forgetPassportStatement,
  hasCheckedPublished,
  isPublished,
  markCheckedPublished,
  queueWithdrawal,
  readStoredStatement,
  readWithdrawal,
  statementGeneration,
  writeStoredStatement,
  type StoredStatement,
} from './statementStore';
import type { DeviceKeyFailure } from '@/witness/deviceKey';

const RENEW_AFTER_MS = 30 * 86_400_000;
const KIND_DELETION = 5;

export type PassportStatementFailure =
  | DeviceKeyFailure
  | 'noNostrKey'
  | 'deviceRejected'
  | 'passportDeleted'
  | 'needsRescan'
  | 'relaysUnreachable';

export interface StatementDeps {
  readonly pubkey: () => Promise<string | null>;
  /** Device key + Nostr key, verified on this phone. Sends nothing. */
  readonly sign: (statement: PassportStatement, npubHex: string) => Promise<Result<NostrEvent, PassportStatementFailure>>;
  readonly signPlain: (unsigned: UnsignedNostrEvent) => Promise<NostrEvent | null>;
  /** True once a majority of relays accepted. */
  readonly publish: (event: NostrEvent) => Promise<boolean>;
  /** This key's statement on the relays; `confirmed` once every relay answered in full. */
  readonly fetchOwn: (npubHex: string) => Promise<{ readonly events: readonly NostrEvent[]; readonly confirmed: boolean }>;
  readonly now: () => number;
}

export type CountingState = 'on' | 'off' | 'needsRescan' | 'none';

/** What the "Count me as a real person" switch can show. */
export function countingState(npubHex: string | null, nowMs: number): CountingState {
  const stored = readStoredStatement();
  if (stored === null) return 'none';
  if (isPublished(stored)) return 'on';
  return canPublish(stored, npubHex, nowMs) ? 'off' : 'needsRescan';
}

function canPublish(stored: StoredStatement, npubHex: string | null, nowMs: number): boolean {
  if (stored.nullifier === undefined || stored.npubHex !== npubHex) return false;
  return stored.passportExpiresAt === null || stored.passportExpiresAt > nowMs;
}

// One relay write at a time, so a renewal can't land after the user's "off".
let queue: Promise<unknown> = Promise.resolve();
function serial<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task, task);
  queue = next.catch(() => undefined);
  return next;
}

/** Signed at `signedAtSeconds`, newer than anything already sent for this key. */
async function sign(
  deps: StatementDeps,
  stored: Omit<StoredStatement, 'signedAt'>,
  includeNullifier: boolean,
): Promise<Result<NostrEvent, PassportStatementFailure>> {
  const holder = hexToNpub(stored.npubHex);
  if (!holder.ok) return err('noNostrKey');
  const pending = readWithdrawal();
  const floor = Math.max(stored.lastEventAt ?? 0, pending?.npubHex === stored.npubHex ? pending.after + 1 : 0);
  const signedAt = Math.max(Math.floor(deps.now() / 1000), floor + 1);
  return deps.sign(
    {
      v: 1,
      holder: holder.value,
      ageOver18: stored.ageOver18,
      ...(includeNullifier && stored.nullifier !== undefined ? { nullifier: stored.nullifier } : {}),
      readAt: Math.floor(stored.readAt / 1000),
      signedAt,
    },
    stored.npubHex,
  );
}

/**
 * At passport save: prove this phone can sign for the read and remember what a
 * later "count me" needs. Nothing is sent.
 */
export async function recordStatement(
  deps: StatementDeps,
  input: Omit<StoredStatement, 'signedAt' | 'published' | 'lastEventAt'>,
): Promise<Result<void, PassportStatementFailure>> {
  // Not queued behind relay traffic: it sends nothing, and the generation
  // counter covers a delete that races it.
  const generation = statementGeneration();
  const signed = await sign(deps, input, false);
  if (!signed.ok) return signed;
  // A different passport was counted: the new one has not been chosen.
  forgetPassportStatement();
  const stored = { ...input, signedAt: signed.value.created_at * 1000, published: false };
  // `forget` above bumped the generation once; anything more is a real delete.
  return writeStoredStatement(stored, generation + 1) ? ok(undefined) : err('passportDeleted');
}

export function setCounting(deps: StatementDeps, on: boolean): Promise<Result<void, PassportStatementFailure>> {
  return serial(async () => {
    const stored = readStoredStatement();
    if (!on) {
      if (stored !== null) {
        queueWithdrawal({
          npubHex: stored.npubHex,
          after: stored.lastEventAt ?? Math.floor(stored.signedAt / 1000),
          notify: false,
        });
        writeStoredStatement({ ...stored, published: false }, statementGeneration());
        await flush(deps);
      }
      // Still queued means it is still public: say so rather than just "off".
      return readWithdrawal() === null ? ok(undefined) : err('relaysUnreachable');
    }

    const npubHex = await deps.pubkey();
    if (stored === null || !canPublish(stored, npubHex, deps.now())) return err('needsRescan');
    const generation = statementGeneration();
    const event = await sign(deps, stored, true);
    if (!event.ok) return event;
    // Queued before sending: if this dies half-way, some relay may hold it.
    queueWithdrawal({ npubHex: stored.npubHex, after: event.value.created_at, notify: false });
    const accepted = await deps.publish(event.value);
    const deleted = generation !== statementGeneration();
    if (!accepted || deleted) {
      await flush(deps);
      return err(deleted ? 'passportDeleted' : 'relaysUnreachable');
    }
    writeStoredStatement(
      { ...stored, published: true, signedAt: event.value.created_at * 1000, lastEventAt: event.value.created_at },
      generation,
    );
    clearWithdrawal();
    return ok(undefined);
  });
}

/** Re-sign a chosen statement once it is 30 days old (it lapses on its own if this keeps failing). */
export function renewStatement(deps: StatementDeps): Promise<void> {
  return serial(async () => {
    const stored = readStoredStatement();
    const nowMs = deps.now();
    if (stored === null || !isPublished(stored) || nowMs - stored.signedAt < RENEW_AFTER_MS) return;
    // A new npub needs a fresh chip read: the old statement is for the old identity.
    if (!canPublish(stored, await deps.pubkey(), nowMs)) return;
    const generation = statementGeneration();
    const event = await sign(deps, stored, true);
    if (!event.ok) {
      console.warn(`[passport] statement renewal failed — ${event.error}`);
      return;
    }
    const accepted = await deps.publish(event.value);
    if (generation !== statementGeneration()) {
      queueWithdrawal({ npubHex: stored.npubHex, after: event.value.created_at, notify: false });
      await flush(deps);
      return;
    }
    // Keep `signedAt` on failure so the next foreground tries again.
    if (accepted) {
      writeStoredStatement(
        { ...stored, published: true, signedAt: event.value.created_at * 1000, lastEventAt: event.value.created_at },
        generation,
      );
    }
  });
}

/** True when a withdrawal the user should be told about just went through. */
async function flush(deps: StatementDeps): Promise<boolean> {
  const pending = readWithdrawal();
  // Only the key that published it can replace it.
  if (pending === null || (await deps.pubkey()) !== pending.npubHex) return false;
  const createdAt = Math.max(Math.floor(deps.now() / 1000), pending.after + 1);
  const replacement = await deps.signPlain({
    kind: WITNESS_EVENT_KIND,
    tags: [['d', PASSPORT_STATEMENT_D_TAG]],
    content: '',
    created_at: createdAt,
  });
  // The empty replacement is what hides it; NIP-09 is a request on top.
  if (replacement === null || !(await deps.publish(replacement))) return false;
  const deletion = await deps.signPlain({
    kind: KIND_DELETION,
    tags: [['a', `${String(WITNESS_EVENT_KIND)}:${pending.npubHex}:${PASSPORT_STATEMENT_D_TAG}`], ['k', String(WITNESS_EVENT_KIND)]],
    content: '',
    created_at: createdAt,
  });
  if (deletion !== null) await deps.publish(deletion);
  clearWithdrawal();
  return pending.notify;
}

export function flushWithdrawal(deps: StatementDeps): Promise<boolean> {
  return serial(() => flush(deps));
}

/**
 * Once after the update: 2.0.x published every statement by itself. Take back
 * this key's own one unless it carries a nullifier, which only the user's
 * opt-in put there. Judged from the relays, so a reinstall is covered too.
 * True when the user should be told.
 */
export function withdrawUnchosenOnce(deps: StatementDeps): Promise<boolean> {
  return serial(async () => {
    if (!hasCheckedPublished()) {
      const npubHex = await deps.pubkey();
      if (npubHex !== null) {
        const read = await deps.fetchOwn(npubHex);
        const newest = read.events.reduce<NostrEvent | null>(
          (best, e) => (e.pubkey === npubHex && (best === null || e.created_at > best.created_at) ? e : best),
          null,
        );
        const unchosen = newest !== null && newest.content !== '' && !newest.tags.some((t) => t[0] === 'n');
        if (unchosen) queueWithdrawal({ npubHex, after: newest.created_at, notify: true });
        // "Nothing there" counts only when enough relays said so.
        if (unchosen || read.confirmed) markCheckedPublished();
      }
    }
    return flush(deps);
  });
}
