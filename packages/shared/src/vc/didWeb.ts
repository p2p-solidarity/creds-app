/**
 * `did:web` issuer keys (#31). The DID names a host the credential's issuer
 * controls; the key is read from that host's DID document over the same
 * fetch the caller injects (the App: its https-only / no-private-IP guard;
 * the website: a credential-less browser fetch). Only a P-256 key the document lists for
 * `assertionMethod` can sign a credential.
 */
import type { PageFetch } from '../socialProof/pageCheck';
import { publicKeyJwkSchema, type PublicKeyJWK } from '../types/jwk';

/** `did:web:example.com:users:alice` → `https://example.com/users/alice/did.json` (W3C did:web §3.2). */
export function didWebDocumentUrl(did: string): string | null {
  if (!did.startsWith('did:web:')) return null;
  const parts = did.slice('did:web:'.length).split(':');
  if (parts.some((p) => p === '' || p.includes('/'))) return null;
  let host: string;
  let path: string[];
  try {
    host = decodeURIComponent(parts[0]!);
    path = parts.slice(1).map(decodeURIComponent);
  } catch {
    return null;
  }
  if (host.includes('/') || host.includes('@') || path.some((p) => p === '.' || p === '..' || p.includes('/'))) return null;
  return path.length === 0 ? `https://${host}/.well-known/did.json` : `https://${host}/${path.join('/')}/did.json`;
}

interface VerificationMethod {
  readonly id?: unknown;
  readonly controller?: unknown;
  readonly publicKeyJwk?: unknown;
}

function absolute(did: string, id: string): string {
  return id.startsWith('#') ? `${did}${id}` : id;
}

/** The did:web host didn't answer (network, 5xx, 429): try again later, it says nothing about the credential. */
export class DidWebUnreachableError extends Error {
  constructor() {
    super('did:web document unreachable');
    this.name = 'DidWebUnreachableError';
  }
}

/**
 * The issuer key for `did` (and `kid` from the JWT header, when present).
 * Throws on anything doubtful: wrong document id, a key not listed for
 * assertions, more than one candidate without a `kid`, or a non-P-256 key.
 */
export async function resolveDidWebJwk(did: string, kid: string | undefined, fetchPage: PageFetch): Promise<PublicKeyJWK> {
  const url = didWebDocumentUrl(did);
  if (url === null) throw new Error('invalid did:web');
  const res = await fetchPage(url);
  if (!res.ok || res.value.status >= 500 || res.value.status === 429) throw new DidWebUnreachableError();
  if (res.value.status !== 200) throw new Error('did:web document not found');
  let doc: { id?: unknown; verificationMethod?: unknown; assertionMethod?: unknown };
  try {
    doc = JSON.parse(res.value.body) as typeof doc;
  } catch {
    throw new Error('did:web document is not JSON');
  }
  if (doc.id !== did) throw new Error('did:web document is for another DID');

  const methods = (Array.isArray(doc.verificationMethod) ? doc.verificationMethod : []) as VerificationMethod[];
  const embedded = (Array.isArray(doc.assertionMethod) ? doc.assertionMethod : []).filter(
    (m): m is VerificationMethod => typeof m === 'object' && m !== null,
  );
  const assertionIds = new Set(
    (Array.isArray(doc.assertionMethod) ? doc.assertionMethod : [])
      .map((m: unknown) => (typeof m === 'string' ? m : typeof m === 'object' && m !== null ? (m as VerificationMethod).id : null))
      .filter((id): id is string => typeof id === 'string')
      .map((id) => absolute(did, id)),
  );
  const candidates = [...methods, ...embedded].filter(
    (m) => typeof m.id === 'string' && assertionIds.has(absolute(did, m.id)) && (m.controller === undefined || m.controller === did),
  );
  const wanted = kid === undefined ? undefined : absolute(did, kid.startsWith('#') ? kid : kid.includes('#') ? kid : `#${kid}`);
  const matching = wanted === undefined ? candidates : candidates.filter((m) => absolute(did, m.id as string) === wanted);
  const unique = new Set(matching.map((m) => absolute(did, m.id as string)));
  if (unique.size !== 1) throw new Error(wanted === undefined ? 'did:web issuer key is ambiguous' : 'did:web key not listed for assertions');

  const raw = matching[0]!.publicKeyJwk as Record<string, unknown> | undefined;
  const jwk = publicKeyJwkSchema.safeParse(raw === undefined ? undefined : { alg: 'ES256', ...raw });
  if (!jwk.success) throw new Error('did:web key is not P-256');
  return jwk.data;
}
