/**
 * p2p witnesses (docs/ref/10 §3.11): this phone fetches a Page's linked
 * profile itself (tier 4), and — only when the user taps — publishes a
 * witness signed by their npub and their attested device key (tier 3). The
 * owner's own check is the same thing with `witness === subject`.
 *
 * Every witness is verified with the same shared verifier a viewer runs
 * before it leaves the phone; one whose attestation no longer verifies
 * (expired RKP chain) gets a fresh device key once.
 */
import {
  buildWitnessEvent,
  checkSocialMarker,
  CREDS_DEVICE_TRUST,
  err,
  ok,
  pageSocialClaim,
  summarizeWitnesses,
  verifyWitness,
  WITNESS_EVENT_KIND,
  witnessDTag,
  type MarkerCheckFailure,
  type PageFetch,
  type Result,
  type SocialTarget,
  type WitnessStatement,
  type WitnessSummary,
} from '@solidarity/shared';
import { fetch as expoFetch } from 'expo/fetch';

import { publishEvent, subscribeEvents, type NostrEvent, type SubscriptionHandle } from '@/nostr/nostrAdapter';
import { eventMatchesFilter, publishToRelays, type PublishReport } from '@/nostr/publish';
import { fetchKind0FromRelays } from '@/nostr/fetchKind0';
import { getNostrPubkey, npubEncode, signNostrEvent } from '@/nostr/userKey';
import { NIP05_SERVICE_ORIGIN } from '@/nip05/client';
import { createPublicPageFetch } from '@/profile/httpsOwnership';

import { dropDeviceKey, signWithDeviceKey, type DeviceKeyFailure } from './deviceKey';
import { viewerDeviceTrust } from './deviceTrust';

/**
 * Pages served to a phone. The host comes from someone else's Page, so every
 * hop goes through the https-only / no-private-IP guard. `expo/fetch` by name,
 * not the global: with EXPO_PUBLIC_USE_RN_FETCH the global is RN's fetch,
 * which follows redirects natively whatever `redirect` says.
 */
export const fetchPublicPage: PageFetch = createPublicPageFetch(expoFetch);

/** Tier 4: does `target`'s public page name `creds.id/<name>` (or the older `creds.id/@<name>`) right now, fetched by this phone? */
export function checkOnThisPhone(target: SocialTarget, name: string): Promise<Result<void, MarkerCheckFailure>> {
  return checkSocialMarker(target, name, fetchPublicPage);
}

export type WitnessFailure = MarkerCheckFailure | DeviceKeyFailure | 'noNostrKey' | 'deviceRejected';

async function myNpub(): Promise<Result<{ hex: string; npub: string }, 'noNostrKey'>> {
  const hex = await getNostrPubkey();
  if (!hex.ok) return err('noNostrKey');
  const npub = npubEncode(hex.value);
  return npub.ok ? ok({ hex: hex.value, npub: npub.value }) : err('noNostrKey');
}

async function signWitness(statement: WitnessStatement, npubHex: string): Promise<Result<NostrEvent, WitnessFailure>> {
  const text = JSON.stringify(statement);
  const device = await signWithDeviceKey(npubHex, text);
  if (!device.ok) return device;
  const signed = await signNostrEvent(buildWitnessEvent(statement, device.value));
  if (!signed.ok) return err('noNostrKey');
  const verified = verifyWitness(signed.value, CREDS_DEVICE_TRUST);
  return verified.ok ? ok(signed.value) : err('deviceRejected');
}

/**
 * Check `target` on this phone and build a signed witness for `subject`'s
 * Page (pass your own npub to prove your own link). Not published here.
 */
export async function createWitness(
  target: SocialTarget,
  name: string,
  subject: string,
): Promise<Result<NostrEvent, WitnessFailure>> {
  const me = await myNpub();
  if (!me.ok) return me;
  const checked = await checkOnThisPhone(target, name);
  if (!checked.ok) return checked;
  const statement: WitnessStatement = {
    v: 1,
    claim: pageSocialClaim(target.platform, target.handle),
    name,
    subject,
    witness: me.value.npub,
    observedAt: Math.floor(Date.now() / 1000),
  };
  const first = await signWitness(statement, me.value.hex);
  if (first.ok || first.error !== 'deviceRejected') return first;
  // The cached attestation no longer verifies (short-lived chain): attest a fresh key once.
  dropDeviceKey();
  return signWitness(statement, me.value.hex);
}

export function publishWitness(event: NostrEvent, relays: readonly string[]): Promise<PublishReport> {
  return publishToRelays(event, relays, publishEvent);
}

/**
 * Collect every matching event from `relays` until each answers EOSE (or the
 * deadline). Deliberately no first-answer grace: these are counted sets, and
 * a missed event can inflate a count — an owner's own witness that excludes
 * their second npub, or a newer passport binding that moves a passport away.
 */
export async function fetchEvents(
  relays: readonly string[],
  filter: Parameters<typeof subscribeEvents>[1],
  timeoutMs = 4000,
): Promise<readonly NostrEvent[]> {
  return (await fetchEventsWithEose(relays, filter, timeoutMs)).events;
}

/** `fetchEvents` plus how many relays answered EOSE (delivered their whole set) before the deadline. */
export function fetchEventsWithEose(
  relays: readonly string[],
  filter: Parameters<typeof subscribeEvents>[1],
  timeoutMs = 4000,
): Promise<{ readonly events: readonly NostrEvent[]; readonly eose: number }> {
  return new Promise((resolve) => {
    const found = new Map<string, NostrEvent>();
    const handles: SubscriptionHandle[] = [];
    let pending = relays.length;
    let eose = 0;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      for (const h of handles) h.close();
      resolve({ events: [...found.values()], eose });
    };
    const timer = setTimeout(finish, timeoutMs);
    const settled = new Set<number>();
    // Once per relay: a dropped socket reports through both ws.onerror and ws.onclose.
    const settle = (index: number, complete: boolean) => {
      if (settled.has(index)) return;
      settled.add(index);
      if (complete) eose += 1;
      pending -= 1;
      if (pending <= 0) finish();
    };
    if (relays.length === 0) finish();
    relays.forEach((relay, index) => {
      handles.push(
        subscribeEvents(
          relay,
          filter,
          (event) => {
            if (eventMatchesFilter(event, filter)) found.set(event.id, event);
          },
          () => settle(index, true),
          () => settle(index, false),
        ),
      );
    });
  });
}

/**
 * Every witness event for the given claims of one Page — one multi-`#d` REQ.
 * Needs no creds.id name, so it runs while the name is still resolving.
 */
export function fetchWitnessEvents(
  subjectHex: string,
  claims: readonly string[],
  relays: readonly string[],
): Promise<readonly NostrEvent[]> {
  if (claims.length === 0) return Promise.resolve([]);
  return fetchEvents(relays, { kinds: [WITNESS_EVENT_KIND], '#d': claims.map((c) => witnessDTag(c, subjectHex)) });
}

/** Witnesses of each claim of one Page, verified and counted (shared rules). */
export function summarizeWitnessEvents(
  events: readonly NostrEvent[],
  page: { readonly subject: string; readonly name: string; readonly claims: readonly string[] },
): ReadonlyMap<string, WitnessSummary> {
  const now = Math.floor(Date.now() / 1000);
  return new Map(
    page.claims.map((claim) => [
      claim,
      summarizeWitnesses(events, { subject: page.subject, claim, name: page.name }, viewerDeviceTrust(), now),
    ]),
  );
}

/**
 * What creds.id says about a Page's npub. Its kind-0 `nip05` must say
 * `name@creds.id` AND the directory must map that name back to the npub
 * (NIP-05). `unreachable` is kept apart from `none`: a directory outage must
 * never read as "this Page has no name" (audit 2026-12-10 V5). `reboundAt`
 * is set when the name changed hands (recovery, or an erased name claimed
 * again): a marker `creds.id/<name>` on a social profile may then have been
 * left by the previous holder (V6).
 */
export type CredsNameLookup =
  | { readonly kind: 'name'; readonly name: string; readonly reboundAt: number | null }
  | { readonly kind: 'none' }
  | { readonly kind: 'unreachable'; readonly claimed: string };

async function fetchReboundAt(name: string): Promise<number | null> {
  try {
    const res = await fetch(`${NIP05_SERVICE_ORIGIN}/id/history?name=${name}`);
    if (!res.ok) return null;
    const body = (await res.json()) as { rebindGeneration?: unknown; reboundAt?: unknown };
    return typeof body.rebindGeneration === 'number' && body.rebindGeneration > 0 && typeof body.reboundAt === 'number'
      ? body.reboundAt
      : null;
  } catch {
    return null;
  }
}

export async function resolveCredsName(npubHex: string, relays: readonly string[]): Promise<CredsNameLookup> {
  const kind0 = await fetchKind0FromRelays(npubHex, relays);
  const content = kind0?.contentJson;
  const nip05 = typeof content === 'object' && content !== null ? (content as Record<string, unknown>)['nip05'] : undefined;
  if (typeof nip05 !== 'string') return { kind: 'none' };
  const m = /^([a-z0-9]{3,30})@creds\.id$/u.exec(nip05.toLowerCase());
  const name = m?.[1];
  if (name === undefined) return { kind: 'none' };
  try {
    const [res, reboundAt] = await Promise.all([
      fetch(`${NIP05_SERVICE_ORIGIN}/.well-known/nostr.json?name=${name}`),
      fetchReboundAt(name),
    ]);
    if (res.status === 404) return { kind: 'none' };
    if (!res.ok) return { kind: 'unreachable', claimed: name };
    const body = (await res.json()) as { names?: Record<string, unknown> };
    return body.names?.[name] === npubHex ? { kind: 'name', name, reboundAt } : { kind: 'none' };
  } catch {
    return { kind: 'unreachable', claimed: name };
  }
}
