import { describe, expect, it } from 'bun:test';

import { GIVE_UP_SECONDS, prepareDueEntry, type RenewOutcome } from './renewal';

const DAY = 86_400;
const T0 = 1_765_000_000;
// Queued at T0 with a 7-day license; the notary rechecks 30 days later.
const entry = { did: 'did:key:zA', licenseExp: T0 + 7 * DAY, dueAt: T0 + 30 * DAY };
const at30 = T0 + 30 * DAY;
const expOf = (jws: string) => (jws === 'valid' ? at30 + 7 * DAY : null);
const answer = (o: RenewOutcome) => () => Promise.resolve(o);

describe('prepareDueEntry: the 30-day recheck with 7-day licenses', () => {
  it('renews an expired license and checks with the new expiry', async () => {
    const r = await prepareDueEntry(entry, at30, answer({ kind: 'license', jws: 'valid' }), expOf);
    expect(r).toEqual({ kind: 'check', entry: { ...entry, licenseExp: at30 + 7 * DAY } });
  });

  it('drops the entry once the store says the subscription ended', async () => {
    expect(await prepareDueEntry(entry, at30, answer({ kind: 'ended' }), expOf)).toEqual({ kind: 'drop' });
  });

  it('retries an outage next batch, and gives up after three days', async () => {
    expect(await prepareDueEntry(entry, at30, answer({ kind: 'retry' }), expOf)).toEqual({ kind: 'later' });
    expect(await prepareDueEntry(entry, at30 + GIVE_UP_SECONDS + 1, answer({ kind: 'retry' }), expOf)).toEqual({ kind: 'drop' });
  });

  it('treats a renewed license that does not verify as an outage, never as valid', async () => {
    expect(await prepareDueEntry(entry, at30, answer({ kind: 'license', jws: 'forged' }), expOf)).toEqual({ kind: 'later' });
  });

  it('does not call creds-api while the license still holds', async () => {
    let calls = 0;
    const fresh = { ...entry, licenseExp: at30 + DAY };
    const r = await prepareDueEntry(fresh, at30, () => { calls += 1; return Promise.resolve({ kind: 'ended' }); }, expOf);
    expect(r).toEqual({ kind: 'check', entry: fresh });
    expect(calls).toBe(0);
  });
});
