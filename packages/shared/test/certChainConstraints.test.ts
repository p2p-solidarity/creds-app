/**
 * Chain constraints (audit 2026-12-10 C8). Failure modes: an issuer whose
 * keyUsage forbids certificate signing, a pathLenConstraint exceeded by the
 * CAs below it, and a critical extension the verifier doesn't act on — each
 * must fail even though every signature verifies. Certificates are built here
 * (P-256) because no public sample breaks exactly one constraint.
 */
import { describe, expect, it } from 'bun:test';
import { p256 } from '@noble/curves/nist.js';
import { sha256 } from '@noble/hashes/sha2.js';

import { verifyCertChain } from '../src/deviceproof/chain';

function tlv(tag: number, ...parts: Uint8Array[]): Uint8Array {
  const body = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { body.set(p, o); o += p.length; }
  const len = body.length < 128 ? [body.length] : body.length < 256 ? [0x81, body.length] : [0x82, body.length >> 8, body.length & 0xff];
  return Uint8Array.from([tag, ...len, ...body]);
}
const seq = (...p: Uint8Array[]) => tlv(0x30, ...p);
function oid(dotted: string): Uint8Array {
  const [a, b, ...rest] = dotted.split('.').map(Number);
  const out = [a! * 40 + b!];
  for (const n of rest) {
    const bytes = [n & 0x7f];
    for (let v = n >> 7; v > 0; v >>= 7) bytes.unshift((v & 0x7f) | 0x80);
    out.push(...bytes);
  }
  return tlv(0x06, Uint8Array.from(out));
}
const int = (n: number) => tlv(0x02, Uint8Array.from([n]));
const bool = (v: boolean) => tlv(0x01, Uint8Array.from([v ? 0xff : 0]));
const octets = (b: Uint8Array) => tlv(0x04, b);
const name = (cn: string) => seq(tlv(0x31, seq(oid('2.5.4.3'), tlv(0x0c, new TextEncoder().encode(cn)))));
const time = (s: string) => tlv(0x17, new TextEncoder().encode(s));

interface Ext { readonly oid: string; readonly critical: boolean; readonly value: Uint8Array }
const basicCA = (pathLen?: number): Ext => ({ oid: '2.5.29.19', critical: true, value: seq(bool(true), ...(pathLen === undefined ? [] : [int(pathLen)])) });
// keyUsage bits: 0x86 = digitalSignature|keyCertSign|cRLSign; 0x80 = digitalSignature only.
const keyUsage = (byte: number): Ext => ({ oid: '2.5.29.15', critical: true, value: tlv(0x03, Uint8Array.from([1, byte])) });

function cert(subject: string, issuer: string, pub: Uint8Array, signKey: Uint8Array, exts: readonly Ext[]): Uint8Array {
  const spki = seq(seq(oid('1.2.840.10045.2.1'), oid('1.2.840.10045.3.1.7')), tlv(0x03, Uint8Array.from([0, ...pub])));
  const alg = seq(oid('1.2.840.10045.4.3.2'));
  const extBlock = exts.length === 0 ? [] : [tlv(0xa3, seq(...exts.map((e) => seq(oid(e.oid), ...(e.critical ? [bool(true)] : []), octets(e.value)))))];
  const tbs = seq(tlv(0xa0, int(2)), int(1), alg, name(issuer), seq(time('250101000000Z'), time('350101000000Z')), name(subject), spki, ...extBlock);
  const sig = p256.sign(sha256(tbs), signKey, { prehash: false, format: 'der' });
  return seq(tbs, alg, tlv(0x03, Uint8Array.from([0, ...sig])));
}

const keys = [1, 2, 3, 4].map((n) => {
  const secret = sha256(Uint8Array.from([n]));
  return { secret, pub: p256.getPublicKey(secret, false) };
});
const [root, mid1, mid2, leaf] = keys as [typeof keys[0], typeof keys[0], typeof keys[0], typeof keys[0]];
const rootCert = cert('root', 'root', root.pub, root.secret, [basicCA()]);

function chain(opts: { rootExts?: readonly Ext[]; mid2Exts?: readonly Ext[]; leafExts?: readonly Ext[] } = {}): Uint8Array[] {
  const r = opts.rootExts === undefined ? rootCert : cert('root', 'root', root.pub, root.secret, opts.rootExts);
  const m1 = cert('mid1', 'root', mid1.pub, root.secret, [basicCA()]);
  const m2 = cert('mid2', 'mid1', mid2.pub, mid1.secret, opts.mid2Exts ?? [basicCA()]);
  const l = cert('leaf', 'mid2', leaf.pub, mid2.secret, opts.leafExts ?? []);
  return [l, m2, m1, r];
}
const verify = (c: Uint8Array[]) => verifyCertChain(c, { roots: [c[c.length - 1]!], at: null });

describe('verifyCertChain constraints', () => {
  it('accepts a well-formed chain', () => {
    expect(verify(chain()).ok).toBe(true);
  });

  it('rejects an issuer whose keyUsage does not allow certificate signing', () => {
    expect(verify(chain({ mid2Exts: [basicCA(), keyUsage(0x80)] }))).toEqual({ ok: false, error: 'certificate 1: key usage does not allow signing certificates' });
    expect(verify(chain({ mid2Exts: [basicCA(), keyUsage(0x86)] })).ok).toBe(true);
  });

  it('rejects a chain longer than an issuer pathLenConstraint allows', () => {
    // root pathLen 0: no CA may sit between root and leaf, but mid1 and mid2 do.
    const tooShort = chain({ rootExts: [basicCA(0)] });
    expect(verify(tooShort)).toEqual({ ok: false, error: 'certificate 3: path length exceeded' });
    expect(verify(chain({ rootExts: [basicCA(2)] })).ok).toBe(true);
  });

  it('rejects an unhandled critical extension anywhere in the chain', () => {
    const odd: Ext = { oid: '1.2.3.4', critical: true, value: tlv(0x05, new Uint8Array()) };
    expect(verify(chain({ leafExts: [odd] }))).toEqual({ ok: false, error: 'certificate 0: unhandled critical extension' });
    expect(verify(chain({ leafExts: [{ ...odd, critical: false }] })).ok).toBe(true);
  });

  it('does not count a self-issued key-rollover CA against pathLen', () => {
    // root (pathLen 1) → self-issued rollover "root" (new key) → mid2 → leaf: one counted CA.
    const r = cert('root', 'root', root.pub, root.secret, [basicCA(1)]);
    const rollover = cert('root', 'root', mid1.pub, root.secret, [basicCA()]);
    const m2 = cert('mid2', 'root', mid2.pub, mid1.secret, [basicCA()]);
    const l = cert('leaf', 'mid2', leaf.pub, mid2.secret, []);
    expect(verify([l, m2, rollover, r]).ok).toBe(true);
  });

  it('rejects a keyUsage whose unused padding bits are set', () => {
    // 0x87 with 1 unused bit: the padding bit is set.
    expect(() => verify(chain({ mid2Exts: [basicCA(), keyUsage(0x87)] }))).not.toThrow();
    expect(verify(chain({ mid2Exts: [basicCA(), keyUsage(0x87)] })).ok).toBe(false);
  });
});

