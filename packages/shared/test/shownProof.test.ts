/**
 * Proofs shown in person (handoff §14). Failure modes, each must NOT show a
 * result:
 *   - an old code or a screenshot (signed more than a minute ago), or one dated ahead
 *   - a code with no signature, or with no device key on file for its holder
 *   - a tampered statement, or a device key attested for another account
 *   - a statement with a field nobody chose, or no claim at all
 * And a chip that did not pass passive authentication is never "verified".
 */
import { describe, expect, test } from 'bun:test';

import { CREDS_DEVICE_TRUST } from '../src/deviceproof/trust';
import type { DeviceProof } from '../src/deviceproof/witness';
import { err, ok } from '../src/types/result';
import {
  SHOWN_PROOF_TTL_SECONDS,
  buildShownProof,
  deviceKeyRecordOf,
  parseDeviceKeyRecord,
  parseShownProof,
  shownProofUrl,
  verifyShownProofWith,
  type ShownProofKind,
} from '../src/shownProof';

const NOW = 1_800_000_000;
const HOLDER = 'ab'.repeat(32);
const KNOWN = { over18: true, nationality: 'TWN', sex: 'F' as const, name: 'LIN MEI LING' };
const IOS: DeviceProof = { platform: 'ios', attestation: 'QUJD', keyId: 'S0VZ', assertion: 'c2lnbmF0dXJl' };
const RECORD = deviceKeyRecordOf(IOS);

function statement(chosen: readonly ShownProofKind[], over: Partial<{ chip: 'passiveAuth' | 'simulated'; signedAt: number }> = {}): string {
  const built = buildShownProof({ holderHex: HOLDER, known: KNOWN, chosen, chip: over.chip ?? 'passiveAuth', signedAt: over.signedAt ?? NOW });
  if (!built.ok) throw new Error(built.error);
  return built.value;
}
function code(text: string, signature: string | null = 'c2lnbmF0dXJl') {
  const parsed = parseShownProof(shownProofUrl(text, signature));
  if (!parsed.ok) throw new Error('code');
  return parsed.value;
}
/** Accepts the bytes it was built for, from a key attested for HOLDER. */
const verifyFor = (text: string) =>
  verifyShownProofWith((device, bytes, witnessHex) =>
    witnessHex === HOLDER && new TextDecoder().decode(bytes) === text && device.platform === 'ios' && device.assertion === 'c2lnbmF0dXJl'
      ? ok(new Uint8Array([1]))
      : err('no'));

describe('building', () => {
  test('carries only what was chosen', () => {
    const text = statement(['human', 'over18']);
    expect(JSON.parse(text).claims).toEqual({ human: true, over18: true });
    expect(text).not.toContain('LIN');
    expect(text).not.toContain('TWN');
  });
  test('a creds.id name rides along; anything that is not a name is left out', () => {
    const named = buildShownProof({ holderHex: HOLDER, page: 'meiling', known: KNOWN, chosen: ['human'], chip: 'passiveAuth', signedAt: NOW });
    const odd = buildShownProof({ holderHex: HOLDER, page: 'Mei Ling/..', known: KNOWN, chosen: ['human'], chip: 'passiveAuth', signedAt: NOW });
    if (!named.ok || !odd.ok) throw new Error('build');
    expect(JSON.parse(named.value).page).toBe('meiling');
    expect('page' in JSON.parse(odd.value)).toBe(false);
    expect(verifyFor(named.value)(code(named.value), RECORD, NOW, CREDS_DEVICE_TRUST)).toMatchObject({ ok: true, value: { claimedPage: 'meiling' } });
  });

  test('nothing chosen, or a claim this phone does not hold, builds nothing', () => {
    expect(buildShownProof({ holderHex: HOLDER, known: KNOWN, chosen: [], chip: 'passiveAuth', signedAt: NOW })).toEqual(err('nothingChosen'));
    expect(buildShownProof({ holderHex: HOLDER, known: {}, chosen: ['sex'], chip: 'passiveAuth', signedAt: NOW })).toEqual(err('claimUnavailable'));
  });
});

describe('code', () => {
  test('round-trips through the link, with and without a signature', () => {
    const text = statement(['nationality']);
    const signed = code(text);
    expect(signed.statement).toBe(text);
    expect(signed.signature).toBe('c2lnbmF0dXJl');
    expect(signed.holderHex).toBe(HOLDER);
    expect(code(text, null).signature).toBeNull();
  });
  test('a link with an extra field, another type or junk is refused', () => {
    const extra = JSON.stringify({ ...JSON.parse(statement(['human'])), birth: '1990-01-01' });
    expect(parseShownProof(shownProofUrl(extra, null))).toEqual(err('malformed'));
    const noClaims = JSON.stringify({ ...JSON.parse(statement(['human'])), claims: {} });
    expect(parseShownProof(shownProofUrl(noClaims, null))).toEqual(err('malformed'));
    expect(parseShownProof('https://creds.id/verify#show=bm9wZQ')).toEqual(err('malformed'));
    expect(parseShownProof('https://creds.id/verify#req=abc')).toEqual(err('malformed'));
  });
  test('four results and an iOS-sized signature fit one still code', () => {
    const url = shownProofUrl(statement(['human', 'over18', 'nationality', 'sex']), 'A'.repeat(180));
    expect(url.length).toBeLessThan(560);
  });
});

describe('checking', () => {
  test('a fresh code from an attested phone and a passive-auth chip is verified', () => {
    const text = statement(['human', 'over18', 'nationality']);
    expect(verifyFor(text)(code(text), RECORD, NOW + 30, CREDS_DEVICE_TRUST)).toEqual(
      ok({ holderHex: HOLDER, claimedPage: null, claims: { human: true, over18: true, nationality: 'TWN' }, verified: true, signedAt: NOW }),
    );
  });
  test('a chip that did not pass passive authentication is not verified', () => {
    const text = statement(['human'], { chip: 'simulated' });
    const checked = verifyFor(text)(code(text), RECORD, NOW, CREDS_DEVICE_TRUST);
    expect(checked.ok && checked.value.verified).toBe(false);
  });
  test('an old code, a screenshot, or one dated ahead is refused', () => {
    const text = statement(['human']);
    const check = verifyFor(text);
    expect(check(code(text), RECORD, NOW + SHOWN_PROOF_TTL_SECONDS + 60, CREDS_DEVICE_TRUST)).toEqual(err('expired'));
    expect(check(code(text), RECORD, NOW - 120, CREDS_DEVICE_TRUST)).toEqual(err('notCurrent'));
  });
  test('no signature, or no device key on file, shows nothing', () => {
    const text = statement(['human']);
    expect(verifyFor(text)(code(text, null), RECORD, NOW, CREDS_DEVICE_TRUST)).toEqual(err('unsigned'));
    expect(verifyFor(text)(code(text), null, NOW, CREDS_DEVICE_TRUST)).toEqual(err('noDeviceKey'));
  });
  test('a tampered statement or another account’s device key is refused', () => {
    const text = statement(['over18']);
    const forged = text.replace(HOLDER, 'cd'.repeat(32));
    expect(verifyFor(text)(code(forged), RECORD, NOW, CREDS_DEVICE_TRUST)).toEqual(err('deviceRejected'));
    const other = { ...code(text), signature: 'b3RoZXI' };
    expect(verifyFor(text)(other, RECORD, NOW, CREDS_DEVICE_TRUST)).toEqual(err('deviceRejected'));
  });
});

describe('device key record', () => {
  test('keeps the attestation, never a signature, and refuses a notary', () => {
    expect(RECORD).toEqual({ platform: 'ios', attestation: 'QUJD', keyId: 'S0VZ' });
    expect(parseDeviceKeyRecord(JSON.stringify(RECORD))).toEqual(ok(RECORD));
    expect(deviceKeyRecordOf({ platform: 'notary' })).toBeNull();
    expect(parseDeviceKeyRecord('{"platform":"notary"}').ok).toBe(false);
    expect(parseDeviceKeyRecord('nope').ok).toBe(false);
  });
});
