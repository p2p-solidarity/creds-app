/**
 * Self-checked Page claims (creds-web #23): a visitor's own browser (or phone)
 * checks the claim against the account's public data. Failure modes, listed
 * before the code:
 *  claim     malformed handles / hosts are not checkable (null target), and
 *            `mastodon:` hosts must be real hostnames (no IPs, ports, paths).
 *  dns       a TXT / well-known pointer to ANOTHER did is a mismatch, never verified;
 *            no record is notFound; a DNS failure is unreachable.
 *  github    the token for another did, in a gist of another user, or a
 *            prefix of a longer did does not count; 404 = notFound; 403/429/5xx
 *            and network errors = unreachable; malformed JSON = unreachable.
 *  mastodon  the account the host returns must be the one claimed; the token
 *            may sit in the bio or a profile field, HTML-escaped or not; 404 = notFound.
 */
import { describe, expect, it } from 'bun:test';

import {
  checkSelfClaim,
  selfCheckTargetForClaim,
  selfCheckToken,
  type PageFetch,
  type ResolverIO,
} from '../src';

const DID = 'did:key:zDnaeTestOwner';
const OTHER = 'did:key:zDnaeTestOther';
const token = selfCheckToken(DID);

function fetchOf(routes: Record<string, { status: number; body: string } | 'network'>): PageFetch & { calls: string[] } {
  const calls: string[] = [];
  const f = (async (url: string) => {
    calls.push(url);
    const r = routes[url];
    if (r === undefined) return { ok: true, value: { status: 404, body: '' } };
    if (r === 'network') return { ok: false, error: 'network' };
    return { ok: true, value: r };
  }) as PageFetch & { calls: string[] };
  f.calls = calls;
  return f;
}

const io = (txt: Record<string, readonly string[] | 'unreachable'>, wellKnown: Record<string, string> = {}): ResolverIO => ({
  dnsTxt: async (name) => {
    const r = txt[name];
    if (r === 'unreachable') return { ok: false, error: 'unreachable' };
    return r === undefined ? { ok: false, error: 'notFound' } : { ok: true, value: r };
  },
  fetchText: async (url) => ({ ok: true, value: wellKnown[url] ?? null }),
});

const deps = (over: { fetch?: PageFetch; io?: ResolverIO } = {}) => ({ fetch: over.fetch ?? fetchOf({}), resolverIo: over.io ?? io({}) });

describe('selfCheckTargetForClaim', () => {
  it('reads dns, github and mastodon claims and nothing else', () => {
    expect(selfCheckTargetForClaim('dns:Example.COM')).toEqual({ kind: 'dns', domain: 'example.com' });
    expect(selfCheckTargetForClaim('github:@octo-cat')).toEqual({ kind: 'github', user: 'octo-cat' });
    expect(selfCheckTargetForClaim('mastodon:@alice@mastodon.social')).toEqual({ kind: 'mastodon', user: 'alice', host: 'mastodon.social' });
    for (const bad of ['dns:localhost', 'dns:1.2.3.4', 'github:@-x', 'mastodon:@a@127.0.0.1', 'mastodon:@a@host:8443', 'mastodon:@a@h.com/x', 'mastodon:@a b@h.com', 'x:@alice', 'website:example.com']) {
      expect(selfCheckTargetForClaim(bad)).toBeNull();
    }
  });
});

describe('dns', () => {
  it('verifies a _did TXT pointer to this did, and only this did', async () => {
    expect(await checkSelfClaim('dns:example.com', DID, deps({ io: io({ '_did.example.com': [`did=${DID}`] }) }))).toBe('verified');
    expect(await checkSelfClaim('dns:example.com', DID, deps({ io: io({ '_did.example.com': [`did=${OTHER}`] }) }))).toBe('mismatch');
  });
  it('falls back to /.well-known/did; nothing anywhere is notFound; DNS down is unreachable', async () => {
    expect(await checkSelfClaim('dns:example.com', DID, deps({ io: io({}, { 'https://example.com/.well-known/did': DID }) }))).toBe('verified');
    expect(await checkSelfClaim('dns:example.com', DID, deps())).toBe('notFound');
    expect(await checkSelfClaim('dns:example.com', DID, deps({ io: io({ '_did.example.com': 'unreachable' }) }))).toBe('unreachable');
    // A browser that cannot read the well-known file (no CORS) after DNS said "none" (E2E 2026-12-10 N3).
    const noCors: ResolverIO = { dnsTxt: async () => ({ ok: false, error: 'notFound' }), fetchText: async () => ({ ok: false, error: 'unreachable' }) };
    expect(await checkSelfClaim('dns:example.com', DID, deps({ io: noCors }))).toBe('notFound');
  });
});

describe('github (public gist)', () => {
  const url = 'https://api.github.com/users/octocat/gists?per_page=100';
  const gists = (items: object[]) => ({ status: 200, body: JSON.stringify(items) });
  it('verifies a gist of this user whose description carries the token', async () => {
    const f = fetchOf({ [url]: gists([{ description: `my creds ${token}`, owner: { login: 'OctoCat' }, public: true }]) });
    expect(await checkSelfClaim('github:@octocat', DID, deps({ fetch: f }))).toBe('verified');
    expect(f.calls).toEqual([url]);
  });
  it('another did, a longer did, another owner or a secret gist do not count', async () => {
    for (const item of [
      { description: selfCheckToken(OTHER), owner: { login: 'octocat' }, public: true },
      { description: `${token}X`, owner: { login: 'octocat' }, public: true },
      { description: token, owner: { login: 'mallory' }, public: true },
      { description: token, owner: { login: 'octocat' }, public: false },
    ]) {
      expect(await checkSelfClaim('github:@octocat', DID, deps({ fetch: fetchOf({ [url]: gists([item]) }) }))).toBe('notFound');
    }
  });
  it('404 is notFound; rate limit, 5xx, network and bad JSON are unreachable', async () => {
    expect(await checkSelfClaim('github:@octocat', DID, deps({ fetch: fetchOf({ [url]: { status: 404, body: '' } }) }))).toBe('notFound');
    for (const r of [{ status: 403, body: '' }, { status: 429, body: '' }, { status: 502, body: '' }, 'network' as const, { status: 200, body: '<html>' }]) {
      expect(await checkSelfClaim('github:@octocat', DID, deps({ fetch: fetchOf({ [url]: r }) }))).toBe('unreachable');
    }
  });
});

describe('mastodon', () => {
  const url = 'https://mastodon.social/api/v1/accounts/lookup?acct=alice';
  const account = (over: object) => ({ status: 200, body: JSON.stringify({ acct: 'alice', note: '', fields: [], ...over }) });
  it('verifies the token in the bio or a field, escaped or not', async () => {
    expect(await checkSelfClaim('mastodon:@alice@mastodon.social', DID, deps({ fetch: fetchOf({ [url]: account({ note: `<p>${token}</p>` }) }) }))).toBe('verified');
    const escaped = token.replace('=', '&#61;');
    expect(await checkSelfClaim('mastodon:@alice@mastodon.social', DID, deps({ fetch: fetchOf({ [url]: account({ fields: [{ name: 'creds', value: escaped }] }) }) }))).toBe('verified');
  });
  it('another account, another did or nothing is notFound; 5xx is unreachable', async () => {
    expect(await checkSelfClaim('mastodon:@alice@mastodon.social', DID, deps({ fetch: fetchOf({ [url]: account({ acct: 'mallory', note: token }) }) }))).toBe('notFound');
    expect(await checkSelfClaim('mastodon:@alice@mastodon.social', DID, deps({ fetch: fetchOf({ [url]: account({ note: selfCheckToken(OTHER) }) }) }))).toBe('notFound');
    expect(await checkSelfClaim('mastodon:@alice@mastodon.social', DID, deps())).toBe('notFound');
    expect(await checkSelfClaim('mastodon:@alice@mastodon.social', DID, deps({ fetch: fetchOf({ [url]: { status: 503, body: '' } }) }))).toBe('unreachable');
  });
});
