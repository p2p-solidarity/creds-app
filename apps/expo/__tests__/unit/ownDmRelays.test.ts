import { describe, expect, it } from 'bun:test';
import { KIND_DM_RELAYS } from '@solidarity/shared';

import type { NostrEvent } from '../../src/nostr/nostrAdapter';
import { DM_RELAYS, decideOwnDmRelays } from '../../src/privateExchange/ownDmRelays';

function list(relays: readonly string[]): NostrEvent {
  return {
    id: 'a'.repeat(64),
    pubkey: 'b'.repeat(64),
    created_at: 1_765_000_000,
    kind: KIND_DM_RELAYS,
    tags: relays.map((r) => ['relay', r]),
    content: '',
    sig: 'c'.repeat(128),
  };
}

// #36: account deletion leaves an empty 10050; publishing the Page again reopens it.
describe('decideOwnDmRelays', () => {
  it('keeps an empty list closed on launch', () => {
    expect(decideOwnDmRelays(list([]), true, false)).toEqual({ kind: 'use', relays: DM_RELAYS, closed: true });
  });

  it('republishes an empty list once the Page is published again', () => {
    expect(decideOwnDmRelays(list([]), true, true)).toEqual({ kind: 'publish' });
  });

  it('never writes over an empty list it could not fully read', () => {
    expect(decideOwnDmRelays(list([]), false, true).kind).toBe('use');
  });

  it('keeps a non-empty list set by another client, even on reopen', () => {
    expect(decideOwnDmRelays(list(['wss://relay.example.com']), true, true)).toEqual({
      kind: 'use',
      relays: ['wss://relay.example.com', ...DM_RELAYS],
      closed: false,
    });
  });

  it('publishes when every relay confirmed there is no list, and waits when unsure', () => {
    expect(decideOwnDmRelays(null, true, false)).toEqual({ kind: 'publish' });
    expect(decideOwnDmRelays(null, false, true)).toEqual({ kind: 'unknown' });
  });
});
