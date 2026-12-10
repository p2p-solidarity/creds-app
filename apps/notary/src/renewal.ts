/**
 * Keeping a queued Page's license current (#28). A license lasts at most 7
 * days and the notary rechecks every 30, so when an entry falls due with an
 * expired license the notary asks creds-api to renew it from the store
 * purchase bound to that did — the App does not have to be opened.
 */
export const RENEW_MESSAGE_PREFIX = 'creds.pro.renew/v1';
/** A store or creds-api outage longer than this drops the entry; the App re-queues it. */
export const GIVE_UP_SECONDS = 3 * 86_400;

export type RenewOutcome =
  | { readonly kind: 'license'; readonly jws: string }
  | { readonly kind: 'ended' }
  | { readonly kind: 'retry' };

export interface Renewable {
  readonly did: string;
  readonly licenseExp: number;
  readonly dueAt: number;
}

export type Prepared<T extends Renewable> =
  | { readonly kind: 'check'; readonly entry: T }
  | { readonly kind: 'drop' }
  | { readonly kind: 'later' };

/** The text creds-api checks the notary's signature over (its sha256). */
export function renewMessage(did: string, iat: number): string {
  return `${RENEW_MESSAGE_PREFIX}\n${did}\n${String(iat)}`;
}

/**
 * Decide what a due entry needs before its check: nothing while the license
 * holds; else a renewal. `licenseExpOf` returns the renewed license's `exp`
 * after verifying it for that did, or null if it does not verify.
 */
export async function prepareDueEntry<T extends Renewable>(
  entry: T,
  now: number,
  renew: (did: string) => Promise<RenewOutcome>,
  licenseExpOf: (jws: string, did: string) => number | null,
): Promise<Prepared<T>> {
  if (entry.licenseExp > now) return { kind: 'check', entry };
  const outcome = await renew(entry.did);
  if (outcome.kind === 'ended') return { kind: 'drop' };
  const exp = outcome.kind === 'license' ? licenseExpOf(outcome.jws, entry.did) : null;
  if (exp !== null && exp > now) return { kind: 'check', entry: { ...entry, licenseExp: exp } };
  return now - entry.dueAt > GIVE_UP_SECONDS ? { kind: 'drop' } : { kind: 'later' };
}
