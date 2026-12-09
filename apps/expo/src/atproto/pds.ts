/**
 * Public/read and OAuth-authenticated/write transport for Solidarity's
 * `app.solidarity.profile/self` ATProto record.
 *
 * Writes use the session's persisted DPoP key and access token. A 401 is
 * allowed exactly one pass through the existing OAuth refresh path, then
 * fails closed. Reads resolve the repository DID document every time and
 * use that repository's advertised HTTPS PDS without authentication.
 * Errors are closed string variants so tokens, handles, DIDs, JWS payloads,
 * and server response bodies never escape through this boundary.
 */
import { err, hexToBytes, ok, type ResolverIoError, type Result } from '@solidarity/shared';

import { buildDpopProof, type DpopKeyPair } from './dpop';
import { extractPdsEndpoint, resolveDidDocument } from './discovery';
import { refreshAtprotoSession } from './oauth';
import {
  getAtprotoSessionStorage,
  toPublicSession,
  type AtprotoSession,
  type PersistedAtprotoSession,
} from './session';

const PROFILE_COLLECTION = 'app.solidarity.profile';
const PROFILE_RKEY = 'self';
const PUT_RECORD_METHOD = 'com.atproto.repo.putRecord';
const GET_RECORD_METHOD = 'com.atproto.repo.getRecord';
const DELETE_RECORD_METHOD = 'com.atproto.repo.deleteRecord';

export type PdsWriteError =
  | 'insecureEndpoint'
  | 'sessionUnavailable'
  | 'sessionMismatch'
  | 'networkError'
  | 'refreshFailed'
  | 'unauthorized'
  | 'httpError';

type RefreshSession = (fetchImpl: typeof fetch) => Promise<Result<AtprotoSession, string>>;

export interface PutProfileRecordOptions {
  readonly fetchImpl?: typeof fetch;
  /** Test seam; production always defaults to oauth.ts's refresh path. */
  readonly refreshSession?: RefreshSession;
}

export interface GetProfileRecordOptions {
  readonly fetchImpl?: typeof fetch;
}

function xrpcUrl(pdsUrl: string, method: string): Result<string, 'insecureEndpoint'> {
  try {
    const url = new URL(pdsUrl);
    if (url.protocol !== 'https:') return err('insecureEndpoint');
    url.pathname = `${url.pathname.replace(/\/+$/u, '')}/xrpc/${method}`;
    url.search = '';
    url.hash = '';
    return ok(url.toString());
  } catch {
    return err('insecureEndpoint');
  }
}

function dpopKeyPair(session: PersistedAtprotoSession): DpopKeyPair {
  return {
    privateKey: hexToBytes(session.dpopPrivateKeyHex),
    publicJwk: session.dpopPublicJwk,
  };
}

type RepoWriteAttempt = Result<void, 'networkError' | 'unauthorized' | 'httpError'>;

/** RFC 9449 §9: a resource server asks for a nonce with 401 + `WWW-Authenticate: DPoP error="use_dpop_nonce"`. */
function wantsDpopNonce(response: Response): boolean {
  return response.status === 401 && (response.headers.get('WWW-Authenticate') ?? '').includes('use_dpop_nonce');
}

async function sendRepoWrite(
  session: AtprotoSession,
  keyPair: DpopKeyPair,
  url: string,
  body: Record<string, unknown>,
  fetchImpl: typeof fetch
): Promise<RepoWriteAttempt> {
  let nonce: string | undefined;
  for (let attempt = 0; attempt < 2; attempt++) {
    let proof: string;
    try {
      proof = buildDpopProof(keyPair, { htm: 'POST', htu: url, nonce, accessToken: session.accessToken });
    } catch {
      return err('networkError');
    }

    let response: Response;
    try {
      response = await fetchImpl(url, {
        method: 'POST',
        headers: {
          authorization: `DPoP ${session.accessToken}`,
          'content-type': 'application/json',
          DPoP: proof,
        },
        body: JSON.stringify(body),
      });
    } catch {
      return err('networkError');
    }

    if (response.ok) return ok(undefined);
    const freshNonce = response.headers.get('DPoP-Nonce');
    if (attempt === 0 && freshNonce && wantsDpopNonce(response)) {
      nonce = freshNonce;
      continue;
    }
    return err(response.status === 401 ? 'unauthorized' : 'httpError');
  }
  return err('httpError');
}

function sessionMatches(requested: AtprotoSession, persisted: PersistedAtprotoSession): boolean {
  return requested.did === persisted.did && requested.pdsUrl === persisted.pdsUrl;
}

/**
 * Put the exact supplied compact JWS at the authenticated account's fixed
 * Solidarity collection/rkey. Never retries more than once, and only after
 * the existing OAuth refresh operation succeeds.
 */
export async function putProfileRecord(
  session: AtprotoSession,
  jws: string,
  options: PutProfileRecordOptions = {}
): Promise<Result<void, PdsWriteError>> {
  try {
    const fetchImpl = options.fetchImpl ?? fetch;
    const stored = await getAtprotoSessionStorage().getSession();
    if (!stored) return err('sessionUnavailable');
    if (!sessionMatches(session, stored)) return err('sessionMismatch');

    const urlResult = xrpcUrl(session.pdsUrl, PUT_RECORD_METHOD);
    if (!urlResult.ok) return urlResult;
    const keyPair = dpopKeyPair(stored);
    const currentSession = toPublicSession(stored);
    const body = { repo: session.did, collection: PROFILE_COLLECTION, rkey: PROFILE_RKEY, record: { jws } };
    const first = await sendRepoWrite(currentSession, keyPair, urlResult.value, body, fetchImpl);
    if (first.ok || first.error !== 'unauthorized') return first;

    const refresh =
      options.refreshSession ??
      ((impl: typeof fetch) => refreshAtprotoSession({ fetchImpl: impl }));
    const refreshed = await refresh(fetchImpl);
    if (!refreshed.ok) return err('refreshFailed');
    if (refreshed.value.did !== session.did || refreshed.value.pdsUrl !== session.pdsUrl) {
      return err('sessionMismatch');
    }

    return await sendRepoWrite(refreshed.value, keyPair, urlResult.value, body, fetchImpl);
  } catch {
    return err('sessionUnavailable');
  }
}

export type PdsDeleteError =
  | PdsWriteError
  /** The Authorization Server refused the refresh token: this phone can no longer act on the repo. */
  | 'sessionExpired';

/**
 * Delete this app's record from the signed-in account's repo (account
 * deletion). `nothing` = no atproto session on this phone. deleteRecord is
 * idempotent on the PDS, so a retry after success succeeds again.
 */
export async function deleteProfileRecord(
  options: PutProfileRecordOptions = {}
): Promise<Result<'deleted' | 'nothing', PdsDeleteError>> {
  try {
    const fetchImpl = options.fetchImpl ?? fetch;
    const stored = await getAtprotoSessionStorage().getSession();
    if (!stored) return ok('nothing');

    const urlResult = xrpcUrl(stored.pdsUrl, DELETE_RECORD_METHOD);
    if (!urlResult.ok) return urlResult;
    const keyPair = dpopKeyPair(stored);
    const body = { repo: stored.did, collection: PROFILE_COLLECTION, rkey: PROFILE_RKEY };
    const first = await sendRepoWrite(toPublicSession(stored), keyPair, urlResult.value, body, fetchImpl);
    if (first.ok) return ok('deleted');
    if (first.error !== 'unauthorized') return first;

    const refresh =
      options.refreshSession ??
      ((impl: typeof fetch) => refreshAtprotoSession({ fetchImpl: impl }));
    const refreshed = await refresh(fetchImpl);
    if (!refreshed.ok) return err(refreshed.error.includes('(invalid_grant)') ? 'sessionExpired' : 'refreshFailed');
    if (refreshed.value.did !== stored.did || refreshed.value.pdsUrl !== stored.pdsUrl) return err('sessionMismatch');

    const second = await sendRepoWrite(refreshed.value, keyPair, urlResult.value, body, fetchImpl);
    return second.ok ? ok('deleted') : second;
  } catch {
    return err('sessionUnavailable');
  }
}

function classifyDidResolutionError(error: string): ResolverIoError {
  if (
    error.startsWith('network error') ||
    error.startsWith('response from') ||
    (/^HTTP \d{3}\b/u.test(error) && !error.startsWith('HTTP 404 '))
  ) {
    return 'unreachable';
  }
  return 'notFound';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function classifyGetRecordFailure(response: Response): Promise<ResolverIoError> {
  if (response.status === 404) return 'notFound';
  if (response.status !== 400) return 'unreachable';
  try {
    const body: unknown = await response.json();
    return isRecord(body) && body['error'] === 'RecordNotFound' ? 'notFound' : 'unreachable';
  } catch {
    return 'unreachable';
  }
}

/**
 * Read the fixed public Solidarity record from the repository's own PDS.
 * The repository location is always resolved from its DID document; no
 * caller-supplied PDS or OAuth state influences this path.
 */
export async function getProfileRecord(
  repoDid: string,
  options: GetProfileRecordOptions = {}
): Promise<Result<unknown, ResolverIoError>> {
  try {
    const fetchImpl = options.fetchImpl ?? fetch;
    const document = await resolveDidDocument(repoDid, fetchImpl);
    if (!document.ok) {
      return err(classifyDidResolutionError(document.error));
    }

    const pds = extractPdsEndpoint(document.value);
    if (!pds.ok) {
      return err(pds.error.includes('must be https') ? 'insecureEndpoint' : 'notFound');
    }

    const urlResult = xrpcUrl(pds.value, GET_RECORD_METHOD);
    if (!urlResult.ok) return urlResult;
    const url = new URL(urlResult.value);
    url.searchParams.set('repo', repoDid);
    url.searchParams.set('collection', PROFILE_COLLECTION);
    url.searchParams.set('rkey', PROFILE_RKEY);

    let response: Response;
    try {
      response = await fetchImpl(url.toString());
    } catch {
      return err('unreachable');
    }
    if (!response.ok) {
      return err(await classifyGetRecordFailure(response));
    }
    try {
      return ok(await response.json());
    } catch {
      return err('unreachable');
    }
  } catch {
    return err('unreachable');
  }
}
