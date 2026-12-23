/**
 * Website verification (handoff §16). Failure modes, each must NOT pass as a
 * verified yes:
 *   - an answer for another site, another request (nonce) or another question
 *   - an answer signed before the request existed or after it expired
 *   - a tampered statement (device signature over other bytes)
 *   - a notary "device" or a device proof that does not verify
 *   - no device proof, or a chip that did not pass passive authentication
 *   - a request link that is malformed, expired, or claims a non-https origin
 * And the answer must carry nothing that links two sites' answers: no npub,
 * no name / birth date, a different key and wrap author every time.
 */
import { describe, expect, test } from 'bun:test';

import { hexToBytes } from '../src/crypto/hex';
import type { DeviceProof } from '../src/deviceproof/witness';
import { CREDS_DEVICE_TRUST } from '../src/deviceproof/trust';
import { err, ok } from '../src/types/result';
import {
  buildSiteAnswer,
  newSiteRequest,
  parseSiteRequest,
  siteRequestUrl,
  unwrapSiteAnswer,
  verifySiteAnswer,
  verifySiteAnswerWith,
  wrapSiteAnswer,
  type SiteRequest,
} from '../src/siteVerify';

const NOW = 1_800_000_000;
const ORIGIN = 'https://shop.example';
const KEY = 'ab'.repeat(32);
const DEVICE: DeviceProof = { platform: 'ios', attestation: 'AA', keyId: 'AA', assertion: 'AA' };

function request(): { readonly request: SiteRequest; readonly secret: string } {
  const made = newSiteRequest('over18', ORIGIN, NOW);
  if (!made.ok) throw new Error('request');
  return made.value;
}
function answer(req: SiteRequest, over: Partial<{ answer: 'yes' | 'no' | 'declined'; chip: 'passiveAuth' | 'unverified'; signedAt: number }> = {}): string {
  const built = buildSiteAnswer(req, { answer: over.answer ?? 'yes', chip: over.chip ?? 'passiveAuth', key: KEY, signedAt: over.signedAt ?? NOW + 10 });
  if (!built.ok) throw new Error('answer');
  return built.value;
}
const expect_ = (req: SiteRequest, nowSeconds = NOW + 20) => ({ origin: req.origin, nonce: req.nonce, q: req.q, exp: req.exp, nowSeconds });
const deviceOk = verifySiteAnswerWith((_device, _bytes, witnessHex) => (witnessHex === KEY ? ok(new Uint8Array([1])) : err('bound to another key')));

describe('request link', () => {
  test('round-trips through the URL fragment', () => {
    const { request: req } = request();
    const url = siteRequestUrl(req);
    expect(url.startsWith('https://creds.id/verify#req=')).toBe(true);
    expect(parseSiteRequest(url, NOW)).toEqual(ok(req));
  });
  test('expired, malformed and non-https origins are refused', () => {
    const { request: req } = request();
    expect(parseSiteRequest(siteRequestUrl(req), NOW + 3600)).toEqual(err('expired'));
    expect(parseSiteRequest('https://creds.id/verify#req=bm9wZQ', NOW)).toEqual(err('malformed'));
    expect(newSiteRequest('over18', 'http://shop.example', NOW).ok).toBe(false);
    expect(newSiteRequest('over18', 'https://shop.example/path', NOW).ok).toBe(false);
    expect(newSiteRequest('nationality:twn' as 'human', ORIGIN, NOW).ok).toBe(false);
  });
});

describe('answer', () => {
  test('a device-attested yes from a passive-auth chip is a verified yes', () => {
    const { request: req } = request();
    expect(deviceOk({ statement: answer(req), device: DEVICE }, expect_(req), CREDS_DEVICE_TRUST)).toEqual(
      ok({ answer: 'yes', verified: true, signedAt: NOW + 10 }),
    );
  });
  test('without a device proof, or from an unverified chip, it is never verified', () => {
    const { request: req } = request();
    expect(deviceOk({ statement: answer(req), device: null }, expect_(req), CREDS_DEVICE_TRUST)).toEqual(
      ok({ answer: 'yes', verified: false, signedAt: NOW + 10 }),
    );
    const unverifiedChip = deviceOk({ statement: answer(req, { chip: 'unverified' }), device: DEVICE }, expect_(req), CREDS_DEVICE_TRUST);
    expect(unverifiedChip.ok && unverifiedChip.value.verified).toBe(false);
  });
  test('another site, request or question is refused', () => {
    const { request: req } = request();
    const wire = { statement: answer(req), device: DEVICE };
    expect(deviceOk(wire, { ...expect_(req), origin: 'https://evil.example' }, CREDS_DEVICE_TRUST)).toEqual(err('otherSite'));
    expect(deviceOk(wire, { ...expect_(req), nonce: 'cd'.repeat(32) }, CREDS_DEVICE_TRUST)).toEqual(err('otherRequest'));
    expect(deviceOk(wire, { ...expect_(req), q: 'human' }, CREDS_DEVICE_TRUST)).toEqual(err('otherQuestion'));
  });
  test('signed before the request or after it expired is refused', () => {
    const { request: req } = request();
    expect(deviceOk({ statement: answer(req, { signedAt: NOW - 1000 }), device: DEVICE }, expect_(req), CREDS_DEVICE_TRUST)).toEqual(err('notCurrent'));
    expect(deviceOk({ statement: answer(req, { signedAt: req.exp + 600 }), device: DEVICE }, expect_(req, req.exp + 600), CREDS_DEVICE_TRUST)).toEqual(err('notCurrent'));
  });
  test('a notary proof or one that does not verify rejects the whole answer', () => {
    const { request: req } = request();
    expect(deviceOk({ statement: answer(req), device: { platform: 'notary' } }, expect_(req), CREDS_DEVICE_TRUST)).toEqual(err('deviceRejected'));
    // Real verifier, junk proof: never passes.
    expect(verifySiteAnswer({ statement: answer(req), device: DEVICE }, expect_(req), CREDS_DEVICE_TRUST)).toEqual(err('deviceRejected'));
  });
  test('a statement with an extra field (a name, a did) is malformed', () => {
    const { request: req } = request();
    const withName = JSON.stringify({ ...JSON.parse(answer(req)), name: 'Mira' });
    expect(deviceOk({ statement: withName, device: DEVICE }, expect_(req), CREDS_DEVICE_TRUST)).toEqual(err('malformed'));
  });
});

describe('transport', () => {
  test('the page opens the answer; every wrap comes from a new author', () => {
    const { request: req, secret } = request();
    const wire = { statement: answer(req), device: DEVICE };
    const first = wrapSiteAnswer(wire, req, NOW);
    const second = wrapSiteAnswer(wire, req, NOW);
    if (!first.ok || !second.ok) throw new Error('wrap');
    expect(first.value.pubkey).not.toBe(second.value.pubkey);
    expect(unwrapSiteAnswer(first.value, hexToBytes(secret), NOW + 5)).toEqual(ok(wire));
    const other = request();
    expect(unwrapSiteAnswer(first.value, hexToBytes(other.secret), NOW + 5)).toEqual(err('notAnswer'));
  });
});
