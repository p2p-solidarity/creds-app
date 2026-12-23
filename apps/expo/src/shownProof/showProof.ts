/**
 * Showing a proof in person (handoff §14, docs/ref/19 B): the picked results,
 * signed by this phone's attested device key, as one link for a still code.
 * The device key record is published once so a reader can check the signature.
 */
import {
  DEVICE_KEY_RECORD_D,
  DEVICE_KEY_RECORD_KIND,
  buildShownProof,
  deviceKeyRecordOf,
  err,
  ok,
  shownProofUrl,
  type DeviceProof,
  type Result,
  type ShownProofKind,
} from '@solidarity/shared';

import { translate } from '@/i18n';
import { requireSensitiveAction } from '@/keychain/biometricGatekeeper';
import { publishEvent } from '@/nostr/nostrAdapter';
import { DEFAULT_RELAYS, publishToRelays } from '@/nostr/publish';
import { getNostrPubkey, signNostrEvent } from '@/nostr/userKey';
import { isAdultAt, privateClaimsExpiry, readPassportPrivateClaims, type PassportPrivateClaims } from '@/passport/privateClaims';
import { presentableChip } from '@/siteVerify/answerSiteRequest';
import { usePreferences } from '@/settings/preferences';
import { getMmkv } from '@/storage/mmkv';
import { deviceAttestSupported, signWithDeviceKey } from '@/witness/deviceKey';

const PUBLISHED_KEY = 'shownProof:recordPublished:v1';

/** Which results this phone can show from the saved passport. */
export function shownProofsAvailable(claims: PassportPrivateClaims, nowSeconds: number): ReadonlySet<ShownProofKind> {
  const expiresAt = privateClaimsExpiry(claims);
  if (expiresAt !== null && expiresAt <= nowSeconds) return new Set();
  const kinds = new Set<ShownProofKind>(['human']);
  if (isAdultAt(claims, nowSeconds) !== null) kinds.add('over18');
  if (claims.nationality !== undefined) kinds.add('nationality');
  if (claims.sex !== undefined) kinds.add('sex');
  if (claims.name !== undefined) kinds.add('name');
  return kinds;
}

/** One Face ID before the first proof goes on screen; picking more and renewing do not ask again. */
export async function unlockShownProofs(): Promise<boolean> {
  const gate = await requireSensitiveAction('sendPrivate', translate('security.prompt.sendPrivate'));
  return gate.success;
}

export type ShownProofFailure = 'noPassport' | 'needsRescan' | 'noAccount' | 'deviceSignFailed' | 'cannotAttest';

export interface ShownProofOnScreen {
  readonly url: string;
  readonly signedAt: number;
  /** False on a phone that cannot attest (a simulator): readers refuse the code. */
  readonly signed: boolean;
}

export async function signShownProof(
  chosen: readonly ShownProofKind[],
  opts: { readonly allowUnsigned: boolean },
): Promise<Result<ShownProofOnScreen, ShownProofFailure>> {
  const claims = readPassportPrivateClaims();
  if (claims === null) return err('noPassport');
  const signedAt = Math.floor(Date.now() / 1000);
  const adult = isAdultAt(claims, signedAt);
  const me = await getNostrPubkey();
  if (!me.ok) return err('noAccount');
  const statement = buildShownProof({
    holderHex: me.value,
    page: usePreferences.getState().publicPageRegisteredUsername,
    known: {
      ...(adult === null ? {} : { over18: adult }),
      ...(claims.nationality === undefined ? {} : { nationality: claims.nationality }),
      ...(claims.sex === undefined ? {} : { sex: claims.sex }),
      ...(claims.name === undefined ? {} : { name: claims.name }),
    },
    chosen: chosen.filter((kind) => shownProofsAvailable(claims, signedAt).has(kind)),
    chip: presentableChip(claims),
    signedAt,
  });
  if (!statement.ok) return err('needsRescan');

  const device = await signWithDeviceKey(me.value, statement.value);
  if (!device.ok) {
    // A phone that can attest must not quietly show a weaker code.
    if (deviceAttestSupported()) return err('deviceSignFailed');
    return opts.allowUnsigned ? ok({ url: shownProofUrl(statement.value, null), signedAt, signed: false }) : err('cannotAttest');
  }
  void publishDeviceKeyRecord(device.value);
  const signature = device.value.platform === 'ios' ? device.value.assertion : device.value.platform === 'android' ? device.value.signature : null;
  if (signature === null) return err('deviceSignFailed');
  return ok({ url: shownProofUrl(statement.value, signature), signedAt, signed: true });
}

let publishing = false;

/** Once per device key: readers fetch this the first time they meet this phone. Never throws. */
async function publishDeviceKeyRecord(device: DeviceProof): Promise<void> {
  const record = deviceKeyRecordOf(device);
  if (record === null || publishing) return;
  const mark = record.platform === 'ios' ? record.keyId : (record.chain[0] ?? '').slice(0, 64);
  try {
    if (getMmkv().getString(PUBLISHED_KEY) === mark) return;
  } catch {
    return;
  }
  publishing = true;
  try {
    const signed = await signNostrEvent({ kind: DEVICE_KEY_RECORD_KIND, tags: [['d', DEVICE_KEY_RECORD_D]], content: JSON.stringify(record) });
    if (!signed.ok) return;
    const report = await publishToRelays(signed.value, DEFAULT_RELAYS, publishEvent);
    if (report.acceptedCount > 0) getMmkv().set(PUBLISHED_KEY, mark);
  } catch {
    // Not published: the next code tries again.
  } finally {
    publishing = false;
  }
}
