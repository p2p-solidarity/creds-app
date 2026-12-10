/**
 * Name recovery on this phone (creds-api `/id/recovery`, `/id/recover`; audit
 * 2026-12-10 V0). The shared client owns the wire; this file adds what only
 * the app has: the Page (its `dns:` claim, re-signed with Face ID), this
 * phone's Nostr key, and a DNS check before anything is sent, so the user sees
 * "the TXT record isn't there yet" instead of a server denial.
 */
import { queryDnsTxtCrossChecked } from '@/domains/doh';
import { NIP05_SERVICE_ORIGIN } from '@/nip05/client';
import { withActiveNostrClaim } from '@/nostr/nostrClaim';
import { DEFAULT_RELAYS, updateKind0AlsoKnownAs } from '@/nostr/publish';
import { getNostrPubkey, npubEncode, signNostrEvent } from '@/nostr/userKey';
import { useProfileStore } from '@/profile/store';
import { usePreferences } from '@/settings/preferences';
import {
  enrollNameRecovery,
  err,
  getRecoveryStatus,
  ok,
  parseDidPointerRecords,
  recoverNip05Name,
  recoveryBinding,
  revokeNameRecovery,
  type FetchLike,
  type RecoveryFailure,
  type RecoveryStatus,
  type Result,
} from '@solidarity/shared';

const fetchLike: FetchLike = (url, init) =>
  fetch(url, { method: init.method, headers: init.headers, ...(init.body === undefined ? {} : { body: init.body }) });

const clientOptions = { origin: NIP05_SERVICE_ORIGIN, fetchImpl: fetchLike } as const;

/** The TXT record the user adds at their DNS host. */
export function didTxtRecord(domain: string, did: string): { readonly host: string; readonly value: string } {
  return { host: `_did.${domain}`, value: `did=${did}` };
}

export type DomainCheck =
  | { readonly status: 'match' }
  | { readonly status: 'missing' }
  | { readonly status: 'otherDid'; readonly did: string }
  | { readonly status: 'unreachable' };

/** Does `_did.<domain>` point at `did` right now (Cloudflare and Google DoH must agree)? */
export async function checkDomainPointsAt(domain: string, did: string): Promise<DomainCheck> {
  const txt = await queryDnsTxtCrossChecked(`_did.${domain}`);
  if (!txt.ok) return txt.error === 'notFound' ? { status: 'missing' } : { status: 'unreachable' };
  const pointer = parseDidPointerRecords(txt.value);
  if (!pointer.ok || pointer.value === null) return { status: 'missing' };
  return pointer.value.did === did ? { status: 'match' } : { status: 'otherDid', did: pointer.value.did };
}

export function loadRecoveryStatus(name: string): Promise<RecoveryStatus> {
  return getRecoveryStatus(name, clientOptions);
}

export type PageClaimFailure = 'noProfile' | 'noNostrKey' | 'invalidDomain' | 'signDenied';

/**
 * Make the Page claim `dns:<domain>` (one domain: any other `dns:` claim is
 * replaced) and this phone's npub, re-signing it when that changes (one Face
 * ID), then publish it. Returns the signed Page record the server checks.
 */
export async function ensurePageDomainClaim(domain: string): Promise<Result<{ readonly jws: string; readonly did: string }, PageClaimFailure>> {
  const binding = recoveryBinding(domain);
  if (binding === null) return err('invalidDomain');
  const { record, jws, linkVisibility, saveProfile, publishToNostr } = useProfileStore.getState();
  if (record === null || jws === null) return err('noProfile');
  const pubkey = await getNostrPubkey();
  if (!pubkey.ok) return err('noNostrKey');
  const npub = npubEncode(pubkey.value);
  if (!npub.ok) return err('noNostrKey');

  const withNpub = withActiveNostrClaim(record.alsoKnownAs, npub.value);
  const others = withNpub.filter((claim) => !claim.startsWith('dns:'));
  const unchanged = withNpub === record.alsoKnownAs && record.alsoKnownAs.filter((c) => c.startsWith('dns:')).join() === binding;
  if (unchanged) return ok({ jws, did: record.did });

  const saved = await saveProfile(
    { displayName: record.displayName, bio: record.bio, links: record.links, linkVisibility },
    { alsoKnownAs: [...others, binding] },
  );
  if (!saved.ok) return err('signDenied');
  const next = useProfileStore.getState();
  if (next.jws === null || next.record === null) return err('noProfile');
  // The server reads the record from the request, not from relays; publishing
  // keeps the public Page honest about the claim. A relay failure is not fatal.
  await publishToNostr(DEFAULT_RELAYS);
  return ok({ jws: next.jws, did: next.record.did });
}

export type EnrollFailure = PageClaimFailure | 'noName' | RecoveryFailure;

export async function enrollRecovery(domain: string): Promise<Result<{ readonly domain: string }, EnrollFailure>> {
  const name = usePreferences.getState().publicPageRegisteredUsername;
  if (name === '') return err('noName');
  const page = await ensurePageDomainClaim(domain);
  if (!page.ok) return page;
  const enrolled = await enrollNameRecovery({ name, domain, recordJws: page.value.jws }, { ...clientOptions, signEvent: signNostrEvent });
  if (!enrolled.ok) return err(enrolled.error);
  return ok({ domain: enrolled.domain ?? domain });
}

export async function revokeRecovery(): Promise<Result<null, 'noName' | RecoveryFailure>> {
  const name = usePreferences.getState().publicPageRegisteredUsername;
  if (name === '') return err('noName');
  const revoked = await revokeNameRecovery(name, { ...clientOptions, signEvent: signNostrEvent });
  return revoked.ok ? ok(null) : err(revoked.error);
}

export type RecoverFailure = PageClaimFailure | RecoveryFailure;

export interface RecoveredName {
  readonly name: string;
  /** False when the name moved but the kind-0 `nip05` reverse claim did not reach a relay; the foreground retry finishes it. */
  readonly bindingReady: boolean;
}

/**
 * Take `name` back onto this phone's key. The caller has already shown that
 * `_did.<domain>` points at this Page's did (`checkDomainPointsAt`).
 */
export async function recoverName(name: string, domain: string): Promise<Result<RecoveredName, RecoverFailure>> {
  const page = await ensurePageDomainClaim(domain);
  if (!page.ok) return page;
  const pubkey = await getNostrPubkey();
  if (!pubkey.ok) return err('noNostrKey');
  const prefs = usePreferences.getState();
  const current = prefs.publicPageRegisteredUsername;
  const recovered = await recoverNip05Name(
    { name, newRecordJws: page.value.jws, releaseName: current === '' ? null : current, expectedPubkey: pubkey.value },
    { ...clientOptions, signEvent: signNostrEvent },
  );
  if (!recovered.ok) return err(recovered.error);

  prefs.set('publicPageUsername', recovered.name);
  prefs.set('publicPageRegisteredUsername', recovered.name);
  prefs.set('publicPageRetryAt', null);
  const kind0 = await updateKind0AlsoKnownAs({ did: page.value.did, nip05: recovered.identifier, relays: DEFAULT_RELAYS });
  const bindingReady = kind0.ok && kind0.value.acceptedCount > 0;
  prefs.set('publicPageBindingReady', bindingReady);
  prefs.set('publicPagePublishError', bindingReady ? '' : 'kind0_publish_failed');
  return ok({ name: recovered.name, bindingReady });
}
