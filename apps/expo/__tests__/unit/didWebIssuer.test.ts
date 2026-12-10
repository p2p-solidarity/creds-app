/**
 * #31: wallet credentials issued by `did:web`. Failure modes: a forged
 * signature, a document for another DID, a key not listed for assertions,
 * two candidate keys with no `kid`, a private-network host, and did:key
 * issuers that must keep working unchanged.
 */
import { describe, expect, it } from 'bun:test';

import {
  didKeyFromPublicKey,
  publicKeyFromPrivate,
  publicKeyToJwk,
  signJwtEs256,
  type PageFetch,
} from '@solidarity/shared';

import { didWebDocumentUrl } from '../../src/oidc/didWeb';
import { verifyVcJwt } from '../../src/oidc/proofVerifier';
import { createPublicPageFetch } from '../../src/profile/httpsOwnership';

const ISSUER = 'did:web:issuer.example.com';
const KEY = new Uint8Array(32).map((_, i) => (i * 5 + 11) & 0xff);
const OTHER_KEY = new Uint8Array(32).map((_, i) => (i * 3 + 1) & 0xff);
const JWK = publicKeyToJwk(publicKeyFromPrivate(KEY));
const OTHER_JWK = publicKeyToJwk(publicKeyFromPrivate(OTHER_KEY));
const HOLDER = didKeyFromPublicKey(publicKeyFromPrivate(OTHER_KEY));
const NOW = Math.floor(Date.now() / 1000);

function vc(signer: Uint8Array, kid = `${ISSUER}#key-1`, iss = ISSUER): string {
  return signJwtEs256({ alg: 'ES256', kid }, { iss, sub: HOLDER, iat: NOW, exp: NOW + 3600 }, signer);
}

function doc(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    id: ISSUER,
    verificationMethod: [{ id: '#key-1', type: 'JsonWebKey2020', controller: ISSUER, publicKeyJwk: JWK }],
    assertionMethod: ['#key-1'],
    ...overrides,
  });
}

const serve = (body: string, seen: string[] = []): PageFetch => async (url) => {
  seen.push(url);
  return { ok: true, value: { status: 200, body } };
};

describe('did:web issuers', () => {
  it('maps the DID to its document URL', () => {
    expect(didWebDocumentUrl('did:web:issuer.example.com')).toBe('https://issuer.example.com/.well-known/did.json');
    expect(didWebDocumentUrl('did:web:example.com%3A8443:users:alice')).toBe('https://example.com:8443/users/alice/did.json');
    expect(didWebDocumentUrl('did:web:example.com:..:x')).toBeNull();
  });

  it('verifies a credential signed by the key the document lists for assertions', async () => {
    const seen: string[] = [];
    const verified = await verifyVcJwt(vc(KEY), { fetchPage: serve(doc(), seen) });
    expect(verified.issuerDid).toBe(ISSUER);
    expect(seen).toEqual(['https://issuer.example.com/.well-known/did.json']);
  });

  it('rejects an invalid issuer signature', async () => {
    await expect(verifyVcJwt(vc(OTHER_KEY), { fetchPage: serve(doc()) })).rejects.toThrow();
  });

  it('rejects a document for another DID, or a key not listed for assertions', async () => {
    await expect(verifyVcJwt(vc(KEY), { fetchPage: serve(doc({ id: 'did:web:evil.example' })) })).rejects.toThrow('another DID');
    await expect(verifyVcJwt(vc(KEY), { fetchPage: serve(doc({ assertionMethod: [] })) })).rejects.toThrow('not listed');
  });

  it('needs a kid when the document lists two assertion keys', async () => {
    const two = doc({
      verificationMethod: [
        { id: '#key-1', controller: ISSUER, publicKeyJwk: JWK },
        { id: '#key-2', controller: ISSUER, publicKeyJwk: OTHER_JWK },
      ],
      assertionMethod: ['#key-1', '#key-2'],
    });
    const noKid = signJwtEs256({ alg: 'ES256' }, { iss: ISSUER, sub: HOLDER, iat: NOW, exp: NOW + 3600 }, KEY);
    await expect(verifyVcJwt(noKid, { fetchPage: serve(two) })).rejects.toThrow('ambiguous');
    expect((await verifyVcJwt(vc(OTHER_KEY, `${ISSUER}#key-2`), { fetchPage: serve(two) })).issuerDid).toBe(ISSUER);
  });

  it('never fetches a private-network host', async () => {
    let fetched = false;
    const guarded = createPublicPageFetch(async () => {
      fetched = true;
      return new Response(doc());
    });
    const local = 'did:web:192.168.1.10';
    await expect(verifyVcJwt(vc(KEY, `${local}#key-1`, local), { fetchPage: guarded })).rejects.toThrow('unreachable');
    expect(fetched).toBe(false);
  });

  it('still verifies did:key issuers without any fetch', async () => {
    const issuerDid = didKeyFromPublicKey(publicKeyFromPrivate(KEY));
    const jwt = signJwtEs256({ alg: 'ES256', kid: `${issuerDid}#0` }, { iss: issuerDid, sub: HOLDER, iat: NOW, exp: NOW + 3600 }, KEY);
    const verified = await verifyVcJwt(jwt, { fetchPage: () => Promise.reject(new Error('no fetch expected')) });
    expect(verified.issuerDid).toBe(issuerDid);
  });
});
