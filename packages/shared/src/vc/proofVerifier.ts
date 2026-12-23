/**
 * Proof verifier.
 *
 * Steps:
 *   1. Decode the VC JWT header → extract `kid` (DID URL fragment).
 *   2. Resolve the issuer to a JWK: did:key, or did:web through the guarded fetch.
 *   3. Verify signature with verifyJwtEs256.
 *   4. Sanity-check claims: `iss`, `nbf`, `exp`, `aud` if provided.
 *
 * Trust level inference moved here from Swift's enum so the UI can render
 * the badge (🟢/🔵/⚪) directly off the verify result.
 */
import { base64UrlEncode, utf8ToBytes } from '../crypto/base64';
import { sha256Bytes } from '../crypto/hash';
import { resolveDidKey } from '../identity/didKey';
import { decodeJwtUnsafe, verifyJwtEs256 } from '../identity/jwt';
import type { PageFetch } from '../socialProof/pageCheck';
import type { PublicKeyJWK } from '../types/jwk';
import { DidWebUnreachableError, resolveDidWebJwk } from './didWeb';
import { parseSdJwt, reconstructSdJwtClaims } from './selectiveDisclosure';

export type TrustLevel = 'L1' | 'L2' | 'L3' | 'L3+';

export interface VerifiedVc {
  readonly issuerDid: string;
  readonly holderDid: string | null;
  readonly trustLevel: TrustLevel;
  readonly claims: Record<string, unknown>;
}

export interface VerifyOptions {
  /** RFC 7519 `aud` value the caller expects to find. */
  readonly expectedAud?: string;
  /** Optional clock override (test-only). */
  readonly now?: number;
  /** did:web document fetch, injected by the platform. Without one a did:web issuer cannot be checked (`DidWebUnreachableError`). */
  readonly fetchPage?: PageFetch;
  /** The presentation this VC arrived in: a KB-JWT must carry this nonce and audience (RFC 9901 §7.3). */
  readonly keyBindingNonce?: string;
  readonly kbAud?: string;
}

interface VcClaims {
  readonly iss?: string;
  readonly sub?: string;
  readonly aud?: string | readonly string[];
  readonly iat?: number;
  readonly nbf?: number;
  readonly exp?: number;
  readonly vc?: { readonly credentialSubject?: { readonly id?: string } };
  readonly cnf?: { readonly jwk?: PublicKeyJWK };
}

interface KbClaims {
  readonly iat?: number;
  readonly aud?: string | readonly string[];
  readonly nonce?: string;
  readonly sd_hash?: string;
}

/** A KB-JWT signed more than this long ago (or in the future) is not current. */
const KB_MAX_AGE_SECONDS = 600;
const KB_SKEW_SECONDS = 300;

function sameKey(a: PublicKeyJWK, b: PublicKeyJWK): boolean {
  return a.kty === b.kty && a.crv === b.crv && a.x === b.x && a.y === b.y;
}

/**
 * RFC 9901 §4.3 key binding (audit 2026-12-10 C6). A KB-JWT that is present
 * must verify — signature by the holder key (`cnf.jwk`, else the holder
 * did:key), `typ: kb+jwt`, `sd_hash` over exactly the issuer JWT and the
 * disclosures sent, a current `iat`, and the caller's aud — or the whole
 * credential is rejected. Without one, holder binding rests on the outer VP
 * signature, which only covers `cnf.jwk` when it IS the holder's did:key.
 */
function checkKeyBinding(
  presented: { readonly combined: string | null; readonly keyBindingJwt: string | undefined },
  claims: VcClaims & { readonly _sd_alg?: unknown },
  holderDid: string | null,
  now: number,
  expected: { readonly aud?: string; readonly nonce?: string },
): void {
  const { combined, keyBindingJwt } = presented;
  const holderKey = holderDid?.startsWith('did:key:') ? resolveDidKey(holderDid) : null;
  const boundKey = claims.cnf?.jwk ?? holderKey;
  if (keyBindingJwt === undefined) {
    if (claims.cnf?.jwk !== undefined && (holderKey === null || !sameKey(claims.cnf.jwk, holderKey))) {
      throw new Error('SD-JWT binds a key other than the holder did and carries no key-binding JWT');
    }
    return;
  }
  if (combined === null) throw new Error('key-binding JWT on a credential that is not an SD-JWT');
  if (claims._sd_alg !== undefined && claims._sd_alg !== 'sha-256') throw new Error('SD-JWT uses an unsupported _sd_alg');
  if (boundKey === null) throw new Error('SD-JWT key-binding JWT has no holder key to verify against');
  const { header, payload } = verifyJwtEs256<KbClaims>(keyBindingJwt, boundKey);
  if ((header as { typ?: unknown }).typ !== 'kb+jwt') throw new Error('SD-JWT key-binding JWT has the wrong typ');
  const disclosed = combined.slice(0, combined.length - keyBindingJwt.length);
  if (payload.sd_hash !== base64UrlEncode(sha256Bytes(utf8ToBytes(disclosed)))) {
    throw new Error('SD-JWT key-binding JWT does not cover these disclosures');
  }
  if (typeof payload.iat !== 'number' || payload.iat > now + KB_SKEW_SECONDS || payload.iat < now - KB_MAX_AGE_SECONDS) {
    throw new Error('SD-JWT key-binding JWT is not current');
  }
  if (typeof payload.nonce !== 'string' || payload.nonce.length === 0) throw new Error('SD-JWT key-binding JWT has no nonce');
  if (expected.nonce !== undefined && payload.nonce !== expected.nonce) throw new Error('SD-JWT key-binding JWT is for another request (nonce)');
  if (expected.aud !== undefined && payload.aud !== expected.aud) throw new Error('SD-JWT key-binding JWT is for another verifier (aud)');
}

interface TimedAudClaims {
  readonly aud?: string | readonly string[];
  readonly nbf?: number;
  readonly exp?: number;
}

/**
 * A verified signature says who issued a VC, not that the issuer is anyone to
 * trust; and a claim inside the VC can never raise its own level. Until an
 * issuer trust list exists every wallet VC is L1 (audit 2026-12-10 V2).
 */
function inferTrust(): TrustLevel {
  return 'L1';
}

function checkTime(claims: TimedAudClaims, now: number): void {
  if (claims.exp !== undefined && now >= claims.exp) {
    throw new Error(`VC expired at ${String(claims.exp)}`);
  }
  if (claims.nbf !== undefined && now < claims.nbf) {
    throw new Error(`VC not yet valid (nbf=${String(claims.nbf)})`);
  }
}

function checkAud(claims: TimedAudClaims, expectedAud?: string): void {
  if (!expectedAud) return;
  const aud = claims.aud;
  if (typeof aud === 'string' ? aud !== expectedAud : !aud?.includes(expectedAud)) {
    throw new Error(`VC aud mismatch (expected ${expectedAud})`);
  }
}

async function resolveIssuerJwk(iss: string, kid?: string, fetchPage?: PageFetch): Promise<PublicKeyJWK> {
  if (iss.startsWith('did:key:')) {
    return resolveDidKey(iss);
  }
  if (iss.startsWith('did:web:')) {
    if (fetchPage === undefined) throw new DidWebUnreachableError();
    return resolveDidWebJwk(iss, kid, fetchPage);
  }
  throw new Error(`unsupported issuer DID method: ${iss}`);
}

export async function verifyVcJwt(
  jwt: string,
  opts: VerifyOptions = {}
): Promise<VerifiedVc> {
  // An SD-JWT presents as `<issuer-jwt>~<disclosure>~...`. Verify the ISSUER
  // segment's signature (the disclosures are unsigned by design — their
  // digests are what the issuer signed), then reconstruct only the disclosed
  // claims. `reconstructSdJwtClaims` fails closed on any disclosure the issuer
  // never signed (an injected / altered disclosure), so a tampered
  // presentation is rejected rather than silently trusted.
  const isSdJwt = jwt.includes('~');
  let issuerSegment = jwt;
  let disclosures: readonly string[] = [];
  let keyBindingJwt: string | undefined;
  if (isSdJwt) {
    const parsed = parseSdJwt(jwt);
    if (!parsed.ok) throw new Error(parsed.error.message);
    issuerSegment = parsed.value.issuerJwt;
    disclosures = parsed.value.disclosures;
    keyBindingJwt = parsed.value.keyBindingJwt;
  }

  const { header, payload: issuerPayload } = decodeJwtUnsafe<VcClaims>(issuerSegment);
  const iss = issuerPayload.iss ?? header.kid?.split('#')[0];
  if (!iss) throw new Error('VC has no issuer (iss / kid)');

  const jwk = await resolveIssuerJwk(iss, header.kid, opts.fetchPage);
  verifyJwtEs256<VcClaims>(issuerSegment, jwk);

  let claims: VcClaims = issuerPayload;
  if (isSdJwt) {
    const reconstructed = reconstructSdJwtClaims(
      issuerPayload as unknown as Record<string, unknown>,
      disclosures,
    );
    if (!reconstructed.ok) throw new Error(reconstructed.error.message);
    claims = reconstructed.value;
  }

  const now = opts.now ?? Math.floor(Date.now() / 1000);
  checkTime(claims, now);
  checkAud(claims, opts.expectedAud);
  const holderDid = claims.sub ?? claims.vc?.credentialSubject?.id ?? null;
  // The cnf rule applies to plain JWT VCs too: their outer VP signature only
  // proves the holder did:key, never a different confirmation key.
  checkKeyBinding({ combined: isSdJwt ? jwt : null, keyBindingJwt }, claims, holderDid, now, {
    ...(opts.kbAud === undefined ? {} : { aud: opts.kbAud }),
    ...(opts.keyBindingNonce === undefined ? {} : { nonce: opts.keyBindingNonce }),
  });

  return {
    issuerDid: iss,
    holderDid,
    trustLevel: inferTrust(),
    claims: claims as unknown as Record<string, unknown>,
  };
}

interface VpClaims {
  readonly iss?: string;
  readonly aud?: string | readonly string[];
  readonly nonce?: string;
  readonly nbf?: number;
  readonly exp?: number;
  readonly vp?: { readonly verifiableCredential?: readonly string[] | string };
}

export interface VerifiedVp {
  readonly holderDid: string;
  readonly credentials: readonly VerifiedVc[];
  readonly nonce?: string;
}

/**
 * Verify a scanned `vp_token` (a holder-signed `vp+jwt`) — the verifier side
 * of OID4VP, mirroring Swift ProofVerifierService.verifyVpToken
 * (QRCodeScanService+Handlers.swift:230). Throws on ANY failure so the caller
 * never shows an unverified presentation as valid:
 *   1. verify the outer VP signature against the holder `did:key`,
 *   2. check the VP's own nbf/exp (+ aud if the caller supplies one),
 *   3. verify EVERY embedded verifiable credential via verifyVcJwt.
 * NOTE: replay/nonce binding to a specific verifier request is out of scope
 * here (a standalone QR scan has no originating request context); signature,
 * expiry, and issuer trust of the embedded VCs are enforced.
 */
export async function verifyVpToken(
  vpJwt: string,
  opts: VerifyOptions = {}
): Promise<VerifiedVp> {
  const { header, payload } = decodeJwtUnsafe<VpClaims>(vpJwt);
  const holder = payload.iss ?? header.kid?.split('#')[0];
  if (!holder) throw new Error('VP has no holder (iss / kid)');

  // The holder is a phone's own did:key; only issuers may be did:web.
  if (!holder.startsWith('did:key:')) throw new Error(`unsupported holder DID method: ${holder}`);
  const jwk = resolveDidKey(holder);
  verifyJwtEs256<VpClaims>(vpJwt, jwk);

  const now = opts.now ?? Math.floor(Date.now() / 1000);
  checkTime(payload, now);
  checkAud(payload, opts.expectedAud);

  const raw = payload.vp?.verifiableCredential;
  const vcJwts = raw === undefined ? [] : Array.isArray(raw) ? raw : [raw];
  if (vcJwts.length === 0) throw new Error('VP carries no verifiable credentials');

  const credentials: VerifiedVc[] = [];
  for (const vc of vcJwts) {
    // verifyVcJwt throws if a single embedded credential fails — the whole
    // presentation is then rejected (fail closed).
    const verified = await verifyVcJwt(vc, {
      now: opts.now,
      ...(opts.fetchPage === undefined ? {} : { fetchPage: opts.fetchPage }),
      // A KB-JWT inside must answer this presentation's challenge, not an earlier one.
      ...(opts.expectedAud === undefined ? {} : { kbAud: opts.expectedAud }),
      ...(payload.nonce === undefined ? {} : { keyBindingNonce: payload.nonce }),
    });
    // HOLDER BINDING: an embedded VC must be bound to the SAME holder that
    // signed the outer VP (`verified.holderDid`, from the VC's own
    // `sub`/`credentialSubject.id`, must equal `holder`, the VP's own
    // self-certifying `iss`/`kid`). Without this check, whoever controls
    // the VP-signing key could wrap ANY credential JWT they merely hold a
    // copy of — including one legitimately issued to and bound to a
    // DIFFERENT holder — and have it accepted as their own presentation.
    // That's the exact "presenting someone else's credential" attack
    // holder binding exists to prevent; it is self-contained (no
    // caller-supplied `expectedHolder` needed) so it protects every
    // caller of `verifyVpToken` — the QR-scan verify path
    // (`app/scan/index.tsx`) included — not just one call site. A VC with no holder claim at all
    // (`holderDid === null`) also fails this (never strictly equals a
    // real did string), which is correct: an unbound credential proves
    // nothing about who may present it.
    if (verified.holderDid !== holder) {
      throw new Error(
        `VP embeds a credential bound to a different holder (VP holder ${holder}, credential holder ${String(verified.holderDid)})`
      );
    }
    credentials.push(verified);
  }

  return { holderDid: holder, credentials, nonce: payload.nonce };
}
