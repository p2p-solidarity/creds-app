/**
 * Self-checked Page claims (creds-web #23): claims in a Page's root-signed
 * `alsoKnownAs` that anyone's browser or phone can check against the
 * account's own public data — no witness, no creds server vouching.
 *
 *   dns:<domain>             `_did.<domain>` TXT or `https://<domain>/.well-known/did`
 *                            pointing at the Page's did (the DNS handle grammar)
 *   github:@<user>           a public gist of <user> whose description holds the token
 *   mastodon:@<user>@<host>  the token in the account's bio or a profile field
 *
 * The token is `creds-verification=<did>`. Fetches are injected (the App's
 * guarded fetch, the website's browser fetch). Results are never cached here:
 * every view checks again, so a removed proof stops showing as verified.
 */
import { DnsHandleResolver, isValidDnsHandle, normalizeDnsHandle } from '../handles/dns';
import type { ResolverIO } from '../handles/types';
import { PROOF_PLATFORMS } from '../socialProof/platforms';
import type { PageFetch } from '../socialProof/pageCheck';

export type SelfCheckTarget =
  | { readonly kind: 'dns'; readonly domain: string }
  | { readonly kind: 'github'; readonly user: string }
  | { readonly kind: 'mastodon'; readonly user: string; readonly host: string };

/** `mismatch`: the domain points at another did. `unreachable`: could not check now — never shown as verified. */
export type SelfCheckStatus = 'verified' | 'notFound' | 'mismatch' | 'unreachable';

export interface SelfCheckDeps {
  readonly fetch: PageFetch;
  readonly resolverIo: ResolverIO;
}

const MASTODON_USER = /^[A-Za-z0-9_]{1,30}$/u;
const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/u;

export function selfCheckToken(did: string): string {
  return `creds-verification=${did}`;
}

/** The claim a wizard adds to the Page for a target. */
export function selfCheckClaim(target: SelfCheckTarget): string {
  switch (target.kind) {
    case 'dns':
      return `dns:${target.domain}`;
    case 'github':
      return `github:@${target.user}`;
    case 'mastodon':
      return `mastodon:@${target.user}@${target.host}`;
  }
}

export function selfCheckTargetForClaim(claim: string): SelfCheckTarget | null {
  if (claim.startsWith('dns:')) {
    const domain = normalizeDnsHandle(claim);
    return isValidDnsHandle(domain) && !IPV4.test(domain) ? { kind: 'dns', domain } : null;
  }
  if (claim.startsWith('github:@')) {
    const user = claim.slice('github:@'.length);
    return PROOF_PLATFORMS.github.handlePattern.test(user) ? { kind: 'github', user } : null;
  }
  const m = /^mastodon:@([^@]+)@(.+)$/u.exec(claim);
  if (m === null) return null;
  const user = m[1] ?? '';
  const host = (m[2] ?? '').toLowerCase();
  return MASTODON_USER.test(user) && isValidDnsHandle(host) && !IPV4.test(host) ? { kind: 'mastodon', user, host } : null;
}

/** The token as a whole word: a longer did that merely starts with this one does not count. */
function holdsToken(text: string, did: string): boolean {
  const token = selfCheckToken(did);
  let from = 0;
  for (;;) {
    const at = text.indexOf(token, from);
    if (at < 0) return false;
    const next = text.charAt(at + token.length);
    if (!/[A-Za-z0-9._:%-]/u.test(next)) return true;
    from = at + 1;
  }
}

function decodeHtml(html: string): string {
  return html
    .replace(/<[^>]*>/gu, ' ')
    .replace(/&#(\d+);/gu, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/giu, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/gu, '"')
    .replace(/&apos;|&#39;/gu, "'")
    .replace(/&lt;/gu, '<')
    .replace(/&gt;/gu, '>')
    .replace(/&amp;/gu, '&');
}

async function getJson(fetch: PageFetch, url: string): Promise<{ readonly kind: 'json'; readonly value: unknown } | { readonly kind: SelfCheckStatus }> {
  const res = await fetch(url);
  if (!res.ok) return { kind: 'unreachable' };
  if (res.value.status === 404 || res.value.status === 410) return { kind: 'notFound' };
  if (res.value.status !== 200) return { kind: 'unreachable' };
  try {
    return { kind: 'json', value: JSON.parse(res.value.body) as unknown };
  } catch {
    return { kind: 'unreachable' };
  }
}

async function checkDns(domain: string, did: string, io: ResolverIO): Promise<SelfCheckStatus> {
  // Remember what DNS itself said: a browser usually cannot read /.well-known/did
  // (no CORS), and "DNS has no record + that file unreadable" is notFound, not
  // a transient failure the wizard should tell people to retry.
  let dnsSaidNone = false;
  const watched: ResolverIO = {
    ...io,
    dnsTxt: async (name) => {
      const r = await io.dnsTxt(name);
      dnsSaidNone = r.ok ? r.value.length === 0 : r.error === 'notFound';
      return r;
    },
  };
  const resolved = await new DnsHandleResolver().resolve(domain, watched);
  if (resolved.ok) return 'did' in resolved.value && resolved.value.did === did ? 'verified' : 'mismatch';
  if (resolved.error === 'notFound' || (resolved.error === 'unreachable' && dnsSaidNone)) return 'notFound';
  if (resolved.error === 'malformedDid' || resolved.error === 'conflictingRecords') return 'mismatch';
  return 'unreachable';
}

async function checkGithub(user: string, did: string, fetch: PageFetch): Promise<SelfCheckStatus> {
  const got = await getJson(fetch, `https://api.github.com/users/${user}/gists?per_page=100`);
  if (got.kind !== 'json') return got.kind;
  if (!Array.isArray(got.value)) return 'unreachable';
  const login = user.toLowerCase();
  const found = got.value.some((gist: unknown) => {
    const g = gist as { description?: unknown; public?: unknown; owner?: { login?: unknown } } | null;
    return (
      g !== null &&
      typeof g === 'object' &&
      g.public === true &&
      typeof g.owner?.login === 'string' &&
      g.owner.login.toLowerCase() === login &&
      typeof g.description === 'string' &&
      holdsToken(g.description, did)
    );
  });
  return found ? 'verified' : 'notFound';
}

async function checkMastodon(user: string, host: string, did: string, fetch: PageFetch): Promise<SelfCheckStatus> {
  const got = await getJson(fetch, `https://${host}/api/v1/accounts/lookup?acct=${user}`);
  if (got.kind !== 'json') return got.kind;
  const account = got.value as { acct?: unknown; note?: unknown; fields?: unknown } | null;
  if (account === null || typeof account !== 'object') return 'unreachable';
  // The host must hand back the local account claimed, not a remote or renamed one.
  if (typeof account.acct !== 'string' || account.acct.toLowerCase() !== user.toLowerCase()) return 'notFound';
  const texts = [account.note, ...(Array.isArray(account.fields) ? account.fields.map((f: unknown) => (f as { value?: unknown } | null)?.value) : [])];
  return texts.some((t) => typeof t === 'string' && holdsToken(decodeHtml(t), did)) ? 'verified' : 'notFound';
}

/** Check one claim for the Page's `did`. A claim that is not self-checkable reads `notFound`; callers filter with `selfCheckTargetForClaim` first. */
export async function checkSelfClaim(claim: string, did: string, deps: SelfCheckDeps): Promise<SelfCheckStatus> {
  const target = selfCheckTargetForClaim(claim);
  if (target === null) return 'notFound';
  try {
    switch (target.kind) {
      case 'dns':
        return await checkDns(target.domain, did, deps.resolverIo);
      case 'github':
        return await checkGithub(target.user, did, deps.fetch);
      case 'mastodon':
        return await checkMastodon(target.user, target.host, did, deps.fetch);
    }
  } catch {
    return 'unreachable';
  }
}
