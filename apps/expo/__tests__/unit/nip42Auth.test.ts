/**
 * #31: relay.damus.io serves kind 1059 only after NIP-42 AUTH. The inbox
 * subscription answers the relay's challenge once and asks again.
 */
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { schnorr } from '@noble/curves/secp256k1.js';
import { bytesToHex } from '@noble/hashes/utils.js';

import { computeNip01EventId } from '../../src/nostr/nip01';
import { openSubscription, subscribeEvents, type NostrEvent } from '../../src/nostr/nostrAdapter';

const RELAY = 'wss://relay.example.com';
const KEY = new Uint8Array(32).fill(7);
const PUB = bytesToHex(schnorr.getPublicKey(KEY));

function sign(kind: number, tags: string[][], content = ''): NostrEvent {
  const base = { pubkey: PUB, created_at: 1_765_000_000, kind, tags, content };
  const id = computeNip01EventId(base);
  return { ...base, id, sig: bytesToHex(schnorr.sign(Buffer.from(id, 'hex'), KEY)) };
}

class FakeSocket {
  static last: FakeSocket | null = null;
  readonly sent: unknown[][] = [];
  onopen: (() => void) | null = null;
  onmessage: ((ev: { data: string }) => void) | null = null;
  onerror: (() => void) | null = null;
  onclose: ((ev: { code: number }) => void) | null = null;
  constructor(readonly url: string) {
    FakeSocket.last = this;
  }
  send(text: string): void {
    this.sent.push(JSON.parse(text) as unknown[]);
  }
  close(): void {}
  receive(frame: unknown[]): void {
    this.onmessage?.({ data: JSON.stringify(frame) });
  }
}

const realWebSocket = globalThis.WebSocket;
beforeEach(() => {
  (globalThis as unknown as { WebSocket: unknown }).WebSocket = FakeSocket;
});
afterEach(() => {
  (globalThis as unknown as { WebSocket: unknown }).WebSocket = realWebSocket;
});

const tick = () => new Promise((r) => setTimeout(r, 0));

describe('subscribeEvents with NIP-42', () => {
  it('answers auth-required with one AUTH for that relay and challenge, then gets the events', async () => {
    const got: NostrEvent[] = [];
    const errors: string[] = [];
    const signedFor: string[] = [];
    const sub = openSubscription(RELAY, { kinds: [1059] }, { onEvent: (e) => got.push(e), onError: (m) => errors.push(m) }, {
      auth: async (relay, challenge) => {
        signedFor.push(relay, challenge);
        return sign(22242, [['relay', relay], ['challenge', challenge]]);
      },
    });
    const ws = FakeSocket.last!;
    ws.onopen?.();
    ws.receive(['AUTH', 'c-123']);
    ws.receive(['CLOSED', sub.subscriptionId, 'auth-required: show your key']);
    await tick();
    expect(signedFor).toEqual([RELAY, 'c-123']);
    const auth = ws.sent.find((f) => f[0] === 'AUTH')![1] as NostrEvent;
    expect(auth.kind).toBe(22242);

    ws.receive(['OK', auth.id, true, '']);
    expect(ws.sent.filter((f) => f[0] === 'REQ')).toHaveLength(2);
    const wrap = sign(1059, [['p', PUB]]);
    ws.receive(['EVENT', sub.subscriptionId, wrap]);
    expect(got.map((e) => e.id)).toEqual([wrap.id]);
    expect(errors).toEqual([]);
  });

  it('reports the CLOSED instead of hanging when it cannot or may not authenticate', async () => {
    const errors: string[] = [];
    const sub = subscribeEvents(RELAY, { kinds: [1059] }, () => {}, undefined, (m) => errors.push(m));
    const ws = FakeSocket.last!;
    ws.onopen?.();
    ws.receive(['AUTH', 'c-1']);
    ws.receive(['CLOSED', sub.subscriptionId, 'auth-required: nope']);
    await tick();
    expect(ws.sent.some((f) => f[0] === 'AUTH')).toBe(false);
    expect(errors).toEqual(['closed: auth-required: nope']);
  });

  it('tries AUTH once: a rejected AUTH or a second auth-required is an error', async () => {
    const errors: string[] = [];
    const sub = openSubscription(RELAY, { kinds: [1059] }, { onEvent: () => {}, onError: (m) => errors.push(m) }, {
      auth: async (relay, challenge) => sign(22242, [['relay', relay], ['challenge', challenge]]),
    });
    const ws = FakeSocket.last!;
    ws.onopen?.();
    ws.receive(['AUTH', 'c-2']);
    ws.receive(['CLOSED', sub.subscriptionId, 'auth-required: x']);
    await tick();
    const auth = ws.sent.find((f) => f[0] === 'AUTH')![1] as NostrEvent;
    ws.receive(['OK', auth.id, false, 'bad']);
    ws.receive(['CLOSED', sub.subscriptionId, 'auth-required: x']);
    await tick();
    expect(ws.sent.filter((f) => f[0] === 'AUTH')).toHaveLength(1);
    expect(errors).toEqual(['auth rejected', 'closed: auth-required: x']);
  });
});
