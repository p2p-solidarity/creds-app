/** The kind 10050 decision for our own inbox, apart from the relay I/O in `relays.ts`. */
import { parseDmRelayList } from '@solidarity/shared';

export const DM_RELAYS: readonly string[] = ['wss://nos.lol', 'wss://relay.primal.net'];

export type OwnDmRelayDecision =
  | { readonly kind: 'use'; readonly relays: readonly string[]; readonly closed: boolean }
  | { readonly kind: 'publish' }
  | { readonly kind: 'unknown' };

/**
 * What to do with our own latest 10050 (`null` = none found). Writing over a
 * list we could not fully read might replace one set in another client, so
 * nothing is published unless every relay answered.
 */
export function decideOwnDmRelays(latest: { readonly kind: number; readonly tags: readonly (readonly string[])[] } | null, complete: boolean, reopen: boolean): OwnDmRelayDecision {
  const listed = latest === null ? [] : parseDmRelayList(latest);
  if (latest !== null && !(reopen && listed.length === 0 && complete)) {
    return { kind: 'use', relays: [...new Set([...listed, ...DM_RELAYS])], closed: listed.length === 0 };
  }
  return complete ? { kind: 'publish' } : { kind: 'unknown' };
}
