/**
 * Answer a website's question (handoff §16, docs/ref/19 A): yes / no / declined,
 * from this phone's saved passport, signed with a one-off attested key and
 * gift-wrapped from a throw-away key to the page. Nothing else leaves the phone.
 */
import { randomBytes } from '@noble/hashes/utils.js';
import { bytesToHex, buildSiteAnswer, err, ok, wrapSiteAnswer, type DeviceProof, type Result, type SiteAnswer, type SiteRequest } from '@solidarity/shared';

import { translate } from '@/i18n';
import { requireSensitiveAction } from '@/keychain/biometricGatekeeper';
import { publishEvent } from '@/nostr/nostrAdapter';
import { DEFAULT_RELAYS, publishToRelays } from '@/nostr/publish';
import { isAdultAt, privateClaimsExpiry, readPassportPrivateClaims, type PassportPrivateClaims } from '@/passport/privateClaims';
import { deviceAttestSupported, signWithFreshDeviceKey } from '@/witness/deviceKey';

export type SiteAnswerState =
  | { readonly kind: 'ready'; readonly answer: 'yes' | 'no' }
  | { readonly kind: 'noPassport' }
  /** Saved before 2.0.4 (no age on file) or expired: a rescan can answer. */
  | { readonly kind: 'needsRescan' };

/** What this phone would answer — shown to the visitor before they approve. */
export function siteAnswerFor(request: SiteRequest, nowSeconds: number, claims = readPassportPrivateClaims()): SiteAnswerState {
  if (claims === null) return { kind: 'noPassport' };
  const expiresAt = privateClaimsExpiry(claims);
  if (expiresAt !== null && expiresAt <= nowSeconds) return { kind: 'needsRescan' };
  if (request.q === 'over18') {
    const adult = isAdultAt(claims, nowSeconds);
    return adult === null ? { kind: 'needsRescan' } : { kind: 'ready', answer: adult ? 'yes' : 'no' };
  }
  if (request.q === 'human') return { kind: 'ready', answer: 'yes' };
  const country = request.q.slice('nationality:'.length);
  if (claims.nationality === undefined) return { kind: 'needsRescan' };
  return { kind: 'ready', answer: claims.nationality === country ? 'yes' : 'no' };
}

/** What a signed statement may say about the chip: passive authentication only with a known expiry. */
export function presentableChip(claims: PassportPrivateClaims): PassportPrivateClaims['chip'] {
  // L3 needs a known expiry (audit 2026-12-10 C5), as for private answers.
  return claims.chip === 'passiveAuth' && privateClaimsExpiry(claims) === null ? 'unverified' : claims.chip;
}

export type SiteSendFailure = 'expired' | 'faceIdDenied' | 'deviceSignFailed' | 'notAnswerable' | 'relays';

export async function sendSiteAnswer(request: SiteRequest, decision: 'approve' | 'decline'): Promise<Result<{ readonly answer: SiteAnswer['answer'] }, SiteSendFailure>> {
  const now = () => Math.floor(Date.now() / 1000);
  if (request.exp <= now()) return err('expired');
  const claims = readPassportPrivateClaims();
  let answer: SiteAnswer['answer'] = 'declined';
  if (decision === 'approve') {
    const state = siteAnswerFor(request, now(), claims);
    if (state.kind !== 'ready') return err('notAnswerable');
    const gate = await requireSensitiveAction('sendPrivate', translate('security.prompt.sendPrivate'));
    if (!gate.success) return err('faceIdDenied');
    if (request.exp <= now()) return err('expired');
    answer = state.answer;
  }
  const key = bytesToHex(randomBytes(32));
  const statement = buildSiteAnswer(request, { answer, chip: decision === 'approve' && claims !== null ? presentableChip(claims) : 'none', key, signedAt: now() });
  if (!statement.ok) return err('notAnswerable');
  // A decline carries no claim, so it needs no device proof.
  let device: DeviceProof | null = null;
  if (decision === 'approve') {
    const signed = await signWithFreshDeviceKey(key, statement.value);
    // A phone that can attest must not quietly send a weaker answer.
    if (!signed.ok && deviceAttestSupported()) return err('deviceSignFailed');
    device = signed.ok ? signed.value : null;
  }
  const wrap = wrapSiteAnswer({ statement: statement.value, device }, request, now());
  if (!wrap.ok) return err('notAnswerable');
  const report = await publishToRelays(wrap.value, request.relays ?? DEFAULT_RELAYS, publishEvent);
  return report.acceptedCount > 0 ? ok({ answer }) : err('relays');
}
