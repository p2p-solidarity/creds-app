/**
 * Relays for NIP-17 private messages (docs/ref/16 §2.3).
 *
 * `DM_RELAYS` were measured on 2026-11-05 with throwaway keys: nos.lol and
 * relay.primal.net store kind 1059 and serve it back. relay.damus.io stores it
 * but serves it only after NIP-42 AUTH, which this app does not speak yet.
 *
 * Blind-read rule: a kind 10050 lookup that reached no relay's EOSE is
 * "unknown", never "has none" — we neither publish our own list over it nor
 * tell the user someone cannot receive.
 */
import {
  KIND_DM_RELAYS,
  buildDmRelayListEvent,
  err,
  ok,
  parseDmRelayList,
  type Result,
} from '@solidarity/shared';

import {
  eventMatchesFilter,
  openSubscription,
  publishEvent,
  subscribeEvents,
  type NostrEvent,
  type NostrFilter,
  type RelayAuthSigner,
  type SubscribeOptions,
  type SubscriptionHandle,
} from '@/nostr/nostrAdapter';
import { DEFAULT_RELAYS, fetchLatestEvent, publishToRelays } from '@/nostr/publish';
import { getNostrPubkey, signNostrEvent } from '@/nostr/userKey';
import { getMmkv } from '@/storage/mmkv';

import { DM_RELAYS, decideOwnDmRelays } from './ownDmRelays';

export { DM_RELAYS };

const LOOKUP_RELAYS: readonly string[] = [...new Set([...DEFAULT_RELAYS, ...DM_RELAYS])];
const LOOKUP_TIMEOUT_MS = 6000;
const PUBLISHED_LIST_KEY = 'privateExchange:dmRelayList:v1';

export type DmRelayLookup =
  | { readonly kind: 'found'; readonly relays: readonly string[]; readonly event: NostrEvent }
  | { readonly kind: 'none' }
  | { readonly kind: 'unreachable' };

/** Someone's kind 10050, waiting for every relay (this feeds writers). */
export async function lookupDmRelays(pubkeyHex: string): Promise<DmRelayLookup> {
  const { event, confirmed } = await fetchLatestEvent(
    LOOKUP_RELAYS,
    { kinds: [KIND_DM_RELAYS], authors: [pubkeyHex], limit: 1 },
    subscribeEvents,
    LOOKUP_TIMEOUT_MS
  );
  if (event !== null) return { kind: 'found', relays: parseDmRelayList(event), event };
  return confirmed ? { kind: 'none' } : { kind: 'unreachable' };
}

/** The id of the kind 10050 this app published, if any — so account deletion takes back only ours. */
export function readPublishedDmRelayListId(): string | null {
  try {
    return getMmkv().getString(PUBLISHED_LIST_KEY) ?? null;
  } catch {
    return null;
  }
}

let ownListInFlight: Promise<readonly string[]> | null = null;
/** Keyed by npub hex: a local wipe can bring a different key in the same process. */
let ownList: { readonly hex: string; readonly relays: readonly string[]; readonly closed: boolean } | null = null;

/**
 * Make sure others can reach us, and return the relays to read our inbox from.
 * Publishes `DM_RELAYS` as our 10050 only after every relay confirmed "none"; an existing
 * list (maybe set in another client) is kept and read from.
 *
 * An empty list is a closed inbox (account deletion writes one). It stays
 * closed, except with `reopen` — passed only after this key published its
 * Page again — when a fully read, empty latest list is replaced by `DM_RELAYS`.
 */
export function ensureOwnDmRelays(options: { readonly reopen?: boolean } = {}): Promise<readonly string[]> {
  const reopen = options.reopen === true;
  if (!reopen && ownListInFlight !== null) return ownListInFlight;
  const previous = ownListInFlight;
  const run = (async () => {
    // A reopen waits for a plain check already running, then decides on its own read.
    if (previous !== null) await previous.catch(() => undefined);
    return checkOwnDmRelays(reopen);
  })();
  ownListInFlight = run;
  void run.finally(() => {
    if (ownListInFlight === run) ownListInFlight = null;
  }).catch(() => undefined);
  return run;
}

async function checkOwnDmRelays(reopen: boolean): Promise<readonly string[]> {
  const me = await getNostrPubkey();
  if (!me.ok) return DM_RELAYS;
  if (!reopen && ownList?.hex === me.value) return ownList.relays;
  const filter: NostrFilter = { kinds: [KIND_DM_RELAYS], authors: [me.value], limit: 1 };
  let lookup = await collectEvents(LOOKUP_RELAYS, filter, LOOKUP_TIMEOUT_MS);
  // A relay's first dial of a cold process often drops (damus); one retry.
  if (!lookup.complete && lookup.events.length === 0) lookup = await collectEvents(LOOKUP_RELAYS, filter, LOOKUP_TIMEOUT_MS);
  const latest = lookup.events
    .filter((e) => e.pubkey === me.value)
    .reduce<NostrEvent | null>((best, e) => (best === null || e.created_at > best.created_at ? e : best), null);
  const decision = decideOwnDmRelays(latest, lookup.complete, reopen);
  if (decision.kind === 'unknown') return DM_RELAYS;
  if (decision.kind === 'use') {
    ownList = { hex: me.value, relays: decision.relays, closed: decision.closed };
    return ownList.relays;
  }
  const signed = await signNostrEvent(buildDmRelayListEvent(DM_RELAYS));
  if (!signed.ok) return DM_RELAYS;
  const report = await publishToRelays(signed.value, LOOKUP_RELAYS, publishEvent);
  if (report.acceptedCount > 0) {
    try {
      getMmkv().set(PUBLISHED_LIST_KEY, signed.value.id);
    } catch {
      // Without the id, deletion leaves this list alone — harmless.
    }
    ownList = { hex: me.value, relays: DM_RELAYS, closed: false };
  }
  return DM_RELAYS;
}

export type DeliverFailure = 'recipientNotReady' | 'unreachable' | 'notDelivered';

/** Publish a gift wrap to the recipient's kind 10050 relays (NIP-17 MUST). */
export async function deliverWrap(wrap: NostrEvent, recipientHex: string): Promise<Result<number, DeliverFailure>> {
  const lookup = await lookupDmRelays(recipientHex);
  if (lookup.kind === 'unreachable') return err('unreachable');
  if (lookup.kind === 'none' || lookup.relays.length === 0) return err('recipientNotReady');
  const report = await publishToRelays(wrap, lookup.relays, publishEvent);
  return report.acceptedCount > 0 ? ok(report.acceptedCount) : err('notDelivered');
}

export interface CollectedEvents {
  readonly events: readonly NostrEvent[];
  /** At least one relay delivered its whole result set. */
  readonly confirmed: boolean;
  /** Every relay delivered its whole result set. */
  readonly complete: boolean;
}

/** Every event matching `filter` across `relays`, plus whether any relay reached EOSE. */
export function collectEvents(
  relays: readonly string[],
  filter: NostrFilter,
  timeoutMs = 6000,
  options: SubscribeOptions = {}
): Promise<CollectedEvents> {
  return new Promise((resolve) => {
    const found = new Map<string, NostrEvent>();
    const handles: SubscriptionHandle[] = [];
    const settled = new Set<number>();
    let confirmed = false;
    let eoseCount = 0;
    let done = false;
    const finish = (): void => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      for (const h of handles) h.close();
      resolve({ events: [...found.values()], confirmed, complete: relays.length > 0 && eoseCount === relays.length });
    };
    const timer = setTimeout(finish, timeoutMs);
    const settle = (index: number, eose: boolean): void => {
      if (settled.has(index)) return;
      settled.add(index);
      if (eose) {
        confirmed = true;
        eoseCount += 1;
      }
      if (settled.size === relays.length) finish();
    };
    if (relays.length === 0) finish();
    relays.forEach((relay, index) => {
      handles.push(
        openSubscription(
          relay,
          filter,
          {
            onEvent: (event) => {
              if (eventMatchesFilter(event, filter)) found.set(event.id, event);
            },
            onEose: () => { settle(index, true); },
            onError: () => { settle(index, false); },
          },
          options
        )
      );
    });
  });
}

/**
 * NIP-42 answer for reading our own inbox: kind 22242 naming the relay and its
 * challenge, signed with our Nostr key. It tells that relay which key is
 * reading — which the `#p` filter already does.
 */
export const inboxAuth: RelayAuthSigner = async (relay, challenge) => {
  const signed = await signNostrEvent({
    kind: 22242,
    tags: [
      ['relay', relay],
      ['challenge', challenge],
    ],
    content: '',
  });
  return signed.ok ? signed.value : null;
};
