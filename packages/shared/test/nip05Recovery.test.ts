/**
 * Name recovery client (src/nip05/recovery.ts). Failure modes covered:
 * the NIP-98 payload hash must match the exact body sent; a malformed domain
 * never reaches the network; server denial details map 1:1; a recover answer
 * that binds the name to another pubkey, or names another name, is refused;
 * a status body for another name, or an enrolled row with no usable domain,
 * is "unreachable", never "enrolled"/"not enrolled".
 */
import { describe, expect, it } from 'bun:test';

import { base64Decode, bytesToUtf8, utf8ToBytes } from '../src/crypto/base64';
import { sha256Bytes } from '../src/crypto/hash';
import { bytesToHex, hexToBytes } from '../src/crypto/hex';
import { signNostrEventWithScalar } from '../src/nostr/event';
import type { FetchInitLike, FetchLike, Nip05SignEvent } from '../src/nip05/client';
import {
  enrollNameRecovery,
  getRecoveryStatus,
  recoverNip05Name,
  revokeNameRecovery,
} from '../src/nip05/recovery';

const ORIGIN = 'https://creds.id';
const SCALAR = hexToBytes('11'.repeat(32));
const signEvent: Nip05SignEvent = async (unsigned) => signNostrEventWithScalar(unsigned, SCALAR, 1_700_000_000);
const ME = 'ab'.repeat(32);

function fake(status: number, body: unknown): { fetch: FetchLike; calls: { url: string; init: FetchInitLike }[] } {
  const calls: { url: string; init: FetchInitLike }[] = [];
  const fetch: FetchLike = (url, init) => {
    calls.push({ url, init });
    return Promise.resolve({ ok: status >= 200 && status < 300, status, text: () => Promise.resolve(JSON.stringify(body)) });
  };
  return { fetch, calls };
}

function payloadTag(init: FetchInitLike): string | undefined {
  const header = init.headers['authorization'] ?? '';
  const event = JSON.parse(bytesToUtf8(base64Decode(header.slice('Nostr '.length)))) as { tags: string[][] };
  return event.tags.find((t) => t[0] === 'payload')?.[1];
}

describe('enrollNameRecovery', () => {
  it('signs the exact body it sends and returns the enrolled domain', async () => {
    const { fetch, calls } = fake(200, { name: 'alice', enrolled: true, domain: 'example.com' });
    const r = await enrollNameRecovery({ name: 'Alice', domain: ' Example.com ', recordJws: 'a.b.c' }, { origin: ORIGIN, fetchImpl: fetch, signEvent });
    expect(r).toEqual({ ok: true, enrolled: true, domain: 'example.com' });
    expect(calls[0]?.url).toBe('https://creds.id/id/recovery');
    const body = calls[0]?.init.body ?? '';
    expect(JSON.parse(body)).toEqual({ name: 'alice', binding: 'dns:example.com', recordJws: 'a.b.c', consent: true });
    expect(payloadTag(calls[0]!.init)).toBe(bytesToHex(sha256Bytes(utf8ToBytes(body))));
  });

  it('never sends a request for a malformed domain', async () => {
    const { fetch, calls } = fake(200, {});
    expect(await enrollNameRecovery({ name: 'alice', domain: 'not a domain', recordJws: 'a.b.c' }, { origin: ORIGIN, fetchImpl: fetch, signEvent }))
      .toEqual({ ok: false, error: 'invalid_domain' });
    expect(calls).toHaveLength(0);
  });

  it('maps each server denial, and refuses an answer for another domain', async () => {
    for (const detail of ['jws_invalid', 'pubkey_mismatch', 'binding_not_claimed', 'binding_not_transferred', 'binding_unreachable']) {
      const { fetch } = fake(403, { error: 'enrollment_denied', detail });
      expect(await enrollNameRecovery({ name: 'alice', domain: 'example.com', recordJws: 'x' }, { origin: ORIGIN, fetchImpl: fetch, signEvent }))
        .toEqual({ ok: false, error: detail as never });
    }
    const notHolder = fake(403, { error: 'not_holder' });
    expect((await enrollNameRecovery({ name: 'alice', domain: 'example.com', recordJws: 'x' }, { origin: ORIGIN, fetchImpl: notHolder.fetch, signEvent })))
      .toEqual({ ok: false, error: 'not_holder' });
    const other = fake(200, { name: 'alice', enrolled: true, domain: 'evil.com' });
    expect((await enrollNameRecovery({ name: 'alice', domain: 'example.com', recordJws: 'x' }, { origin: ORIGIN, fetchImpl: other.fetch, signEvent })))
      .toEqual({ ok: false, error: 'server_error' });
  });
});

describe('revokeNameRecovery', () => {
  it('posts a revoke and expects enrolled: false back', async () => {
    const { fetch, calls } = fake(200, { name: 'alice', enrolled: false, domain: null });
    expect(await revokeNameRecovery('alice', { origin: ORIGIN, fetchImpl: fetch, signEvent })).toEqual({ ok: true, enrolled: false, domain: null });
    expect(JSON.parse(calls[0]?.init.body ?? '')).toEqual({ name: 'alice', revoke: true, consent: true });
    const wrong = fake(200, { name: 'alice', enrolled: true, domain: 'example.com' });
    expect((await revokeNameRecovery('alice', { origin: ORIGIN, fetchImpl: wrong.fetch, signEvent })).ok).toBe(false);
  });
});

describe('getRecoveryStatus', () => {
  it('reads enrolled / not enrolled / not found', async () => {
    expect(await getRecoveryStatus('alice', { origin: ORIGIN, fetchImpl: fake(200, { name: 'alice', enrolled: true, domain: 'example.com' }).fetch }))
      .toEqual({ status: 'enrolled', name: 'alice', domain: 'example.com' });
    expect(await getRecoveryStatus('alice', { origin: ORIGIN, fetchImpl: fake(200, { name: 'alice', enrolled: false, domain: null }).fetch }))
      .toEqual({ status: 'notEnrolled', name: 'alice' });
    expect(await getRecoveryStatus('alice', { origin: ORIGIN, fetchImpl: fake(404, { error: 'name_not_found' }).fetch }))
      .toEqual({ status: 'notFound', name: 'alice' });
  });

  it('treats an answer about another name, a bad domain, or an unknown 404 as unreachable', async () => {
    for (const [status, body] of [
      [200, { name: 'bob', enrolled: false, domain: null }],
      [200, { name: 'alice', enrolled: true, domain: 'not a domain' }],
      [404, '<!doctype html>'],
    ] as const) {
      expect((await getRecoveryStatus('alice', { origin: ORIGIN, fetchImpl: fake(status, body).fetch })).status).toBe('unreachable');
    }
  });
});

describe('recoverNip05Name', () => {
  const input = { name: 'alice', newRecordJws: 'n.r.j', releaseName: 'alice2', expectedPubkey: ME };

  it('returns the rebound name when the answer binds it to our key', async () => {
    const { fetch, calls } = fake(200, { name: 'alice', pubkey: ME, identifier: 'alice@creds.id', rebindGeneration: 1, releasedName: 'alice2' });
    expect(await recoverNip05Name(input, { origin: ORIGIN, fetchImpl: fetch, signEvent }))
      .toEqual({ ok: true, name: 'alice', identifier: 'alice@creds.id', rebindGeneration: 1, releasedName: 'alice2' });
    expect(JSON.parse(calls[0]?.init.body ?? '')).toEqual({ name: 'alice', newRecordJws: 'n.r.j', releaseName: 'alice2', consent: true });
  });

  it('refuses an answer that binds the name to another pubkey', async () => {
    const { fetch } = fake(200, { name: 'alice', pubkey: 'cd'.repeat(32), identifier: 'alice@creds.id', rebindGeneration: 1, releasedName: null });
    expect(await recoverNip05Name(input, { origin: ORIGIN, fetchImpl: fetch, signEvent })).toEqual({ ok: false, error: 'server_error' });
  });

  it('maps not_enrolled, state_changed and an unknown name', async () => {
    expect(await recoverNip05Name(input, { origin: ORIGIN, fetchImpl: fake(403, { error: 'recovery_denied', detail: 'not_enrolled' }).fetch, signEvent }))
      .toEqual({ ok: false, error: 'not_enrolled' });
    expect(await recoverNip05Name(input, { origin: ORIGIN, fetchImpl: fake(409, { error: 'state_changed' }).fetch, signEvent }))
      .toEqual({ ok: false, error: 'state_changed' });
    expect(await recoverNip05Name(input, { origin: ORIGIN, fetchImpl: fake(404, { error: 'name_not_found' }).fetch, signEvent }))
      .toEqual({ ok: false, error: 'name_not_found' });
  });
});
