/**
 * Name recovery client (creds-api `/id/recovery` + `/id/recover`, audit
 * 2026-12-10 V0). While the holder still has their Nostr key they ENROLL a
 * domain: their Page record names `dns:<domain>` and `_did.<domain>` TXT points
 * at the Page's did. After losing the key, a new identity RECOVERS the name by
 * pointing that TXT at its own did and sending its own Page record, which must
 * also name `dns:<domain>`.
 *
 * Every write is NIP-98 signed over the exact body string sent, so the body is
 * built once and never re-serialised.
 */
import { isValidDnsHandle, normalizeDnsHandle } from '../handles/dns';

import {
  buildNip98Authorization,
  normalizeNip05Input,
  NIP05_REQUEST_TIMEOUT_MS,
  type FetchInitLike,
  type FetchLike,
  type FetchResponseLike,
  type Nip05ClientOptions,
  type Nip05SignEvent,
} from './client';

export type RecoveryStatus =
  | { readonly status: 'enrolled'; readonly name: string; readonly domain: string }
  | { readonly status: 'notEnrolled'; readonly name: string }
  | { readonly status: 'notFound'; readonly name: string }
  | { readonly status: 'unreachable'; readonly name: string };

/** Server denial details (creds-api `RecoveryDenialDetail`) plus transport outcomes. */
export type RecoveryFailure =
  | 'not_enrolled'
  | 'jws_invalid'
  | 'pubkey_mismatch'
  | 'binding_not_claimed'
  | 'binding_not_transferred'
  | 'binding_unreachable'
  | 'not_holder'
  | 'name_not_found'
  | 'state_changed'
  | 'invalid_domain'
  | 'invalid_auth'
  | 'invalid_request'
  | 'rate_limited'
  | 'unreachable'
  | 'server_error';

export type RecoveryEnrollResult =
  | { readonly ok: true; readonly enrolled: boolean; readonly domain: string | null }
  | { readonly ok: false; readonly error: RecoveryFailure };

export type RecoverNameResult =
  | {
      readonly ok: true;
      readonly name: string;
      readonly identifier: string;
      readonly rebindGeneration: number;
      readonly releasedName: string | null;
    }
  | { readonly ok: false; readonly error: RecoveryFailure };

interface SignedOptions extends Nip05ClientOptions {
  readonly signEvent: Nip05SignEvent;
}

const DENIAL_DETAILS: ReadonlySet<string> = new Set([
  'not_enrolled',
  'jws_invalid',
  'pubkey_mismatch',
  'binding_not_claimed',
  'binding_not_transferred',
  'binding_unreachable',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function send(options: Nip05ClientOptions, url: string, init: FetchInitLike): Promise<FetchResponseLike | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => { resolve(null); }, options.timeoutMs ?? NIP05_REQUEST_TIMEOUT_MS);
  });
  try {
    return await Promise.race([options.fetchImpl(url, init).catch(() => null), timeout]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

async function readJson(response: FetchResponseLike): Promise<unknown> {
  try {
    return JSON.parse(await response.text());
  } catch {
    return null;
  }
}

function failure(status: number, body: unknown): RecoveryFailure {
  const error = isRecord(body) && typeof body['error'] === 'string' ? body['error'] : '';
  const detail = isRecord(body) && typeof body['detail'] === 'string' ? body['detail'] : '';
  if (status === 403 && (error === 'enrollment_denied' || error === 'recovery_denied') && DENIAL_DETAILS.has(detail)) {
    return detail as RecoveryFailure;
  }
  if (status === 403 && error === 'not_holder') return 'not_holder';
  if (status === 404) return 'name_not_found';
  if (status === 409) return 'state_changed';
  if (status === 429) return 'rate_limited';
  if (status === 401) return 'invalid_auth';
  if (status === 400) return 'invalid_request';
  return 'server_error';
}

async function signedPost(
  options: SignedOptions,
  path: string,
  body: string,
): Promise<{ readonly response: FetchResponseLike; readonly json: unknown } | 'unreachable' | 'invalid_auth'> {
  const url = `${options.origin}${path}`;
  const authorization = await buildNip98Authorization(url, 'POST', body, options.signEvent);
  if (!authorization.ok) return 'invalid_auth';
  const response = await send(options, url, {
    method: 'POST',
    headers: { accept: 'application/json', authorization: authorization.value, 'content-type': 'application/json' },
    body,
  });
  if (response === null) return 'unreachable';
  return { response, json: await readJson(response) };
}

/** `dns:<domain>` as the Page claims it, or null when `raw` is not a usable domain. */
export function recoveryBinding(raw: string): string | null {
  const domain = normalizeDnsHandle(raw.trim());
  return isValidDnsHandle(domain) ? `dns:${domain}` : null;
}

export async function getRecoveryStatus(rawName: string, options: Nip05ClientOptions): Promise<RecoveryStatus> {
  const name = normalizeNip05Input(rawName);
  const response = await send(options, `${options.origin}/id/recovery?name=${encodeURIComponent(name)}`, {
    method: 'GET',
    headers: { accept: 'application/json' },
  });
  if (response === null) return { status: 'unreachable', name };
  const body = await readJson(response);
  if (response.status === 404 && isRecord(body) && body['error'] === 'name_not_found') return { status: 'notFound', name };
  if (!response.ok || !isRecord(body) || body['name'] !== name || typeof body['enrolled'] !== 'boolean') {
    return { status: 'unreachable', name };
  }
  if (!body['enrolled']) return { status: 'notEnrolled', name };
  const domain = typeof body['domain'] === 'string' ? recoveryBinding(body['domain']) : null;
  return domain === null ? { status: 'unreachable', name } : { status: 'enrolled', name, domain: domain.slice('dns:'.length) };
}

/** Enroll `domain` for `name`, held by the signer; `recordJws` is the signer's current Page record. */
export async function enrollNameRecovery(
  input: { readonly name: string; readonly domain: string; readonly recordJws: string },
  options: SignedOptions,
): Promise<RecoveryEnrollResult> {
  const name = normalizeNip05Input(input.name);
  const binding = recoveryBinding(input.domain);
  if (binding === null) return { ok: false, error: 'invalid_domain' };
  const body = JSON.stringify({ name, binding, recordJws: input.recordJws, consent: true });
  const sent = await signedPost(options, '/id/recovery', body);
  if (typeof sent === 'string') return { ok: false, error: sent };
  if (!sent.response.ok) return { ok: false, error: failure(sent.response.status, sent.json) };
  const json = sent.json;
  if (!isRecord(json) || json['name'] !== name || json['enrolled'] !== true || json['domain'] !== binding.slice('dns:'.length)) {
    return { ok: false, error: 'server_error' };
  }
  return { ok: true, enrolled: true, domain: binding.slice('dns:'.length) };
}

export async function revokeNameRecovery(rawName: string, options: SignedOptions): Promise<RecoveryEnrollResult> {
  const name = normalizeNip05Input(rawName);
  const body = JSON.stringify({ name, revoke: true, consent: true });
  const sent = await signedPost(options, '/id/recovery', body);
  if (typeof sent === 'string') return { ok: false, error: sent };
  if (!sent.response.ok) return { ok: false, error: failure(sent.response.status, sent.json) };
  const json = sent.json;
  if (!isRecord(json) || json['name'] !== name || json['enrolled'] !== false) return { ok: false, error: 'server_error' };
  return { ok: true, enrolled: false, domain: null };
}

/**
 * Move `name` to the signer's key. `releaseName` must be the signer's current
 * active name (or null): the server only releases the name the request names.
 * `expectedPubkey` (hex) is the signer's own key; an answer binding the name
 * to anything else is refused.
 */
export async function recoverNip05Name(
  input: {
    readonly name: string;
    readonly newRecordJws: string;
    readonly releaseName: string | null;
    readonly expectedPubkey: string;
  },
  options: SignedOptions,
): Promise<RecoverNameResult> {
  const name = normalizeNip05Input(input.name);
  const releaseName = input.releaseName === null ? null : normalizeNip05Input(input.releaseName);
  const body = JSON.stringify({ name, newRecordJws: input.newRecordJws, releaseName, consent: true });
  const sent = await signedPost(options, '/id/recover', body);
  if (typeof sent === 'string') return { ok: false, error: sent };
  if (!sent.response.ok) return { ok: false, error: failure(sent.response.status, sent.json) };
  const json = sent.json;
  if (
    !isRecord(json) ||
    json['name'] !== name ||
    typeof json['pubkey'] !== 'string' ||
    json['pubkey'].toLowerCase() !== input.expectedPubkey.toLowerCase() ||
    typeof json['identifier'] !== 'string' ||
    typeof json['rebindGeneration'] !== 'number' ||
    (json['releasedName'] !== null && typeof json['releasedName'] !== 'string')
  ) {
    return { ok: false, error: 'server_error' };
  }
  return {
    ok: true,
    name,
    identifier: json['identifier'],
    rebindGeneration: json['rebindGeneration'],
    releasedName: json['releasedName'],
  };
}
