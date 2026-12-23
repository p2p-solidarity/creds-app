/**
 * Threads link proof (handoff 2026-12 §15), same rule as Telegram: the owner puts
 * creds.id/<name> in the Threads bio and a phone reads the public profile.
 * Failure modes, each must NOT pass:
 *   - the marker sits outside the bio field (page body, another meta tag)
 *   - the bio field belongs to another account (redirect, login wall, wrong page)
 *   - the marker names another creds.id name (lookalike)
 *   - a Threads URL that is not a profile (post, search, no @)
 * Fixture: real logged-out excerpt of threads.com/@mosseri (2026-12-23).
 */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { markerInPage, pageSocialClaim, socialTargetForClaim, socialTargetForLink } from '../src/socialProof';

const THREADS = readFileSync(join(import.meta.dir, 'fixtures/pages/threads-mosseri.html'), 'utf8');
const BIO = 'Father of three boys, married to an amazing woman, head of Instagram and supporter of Threads.';
const withBio = (bio: string) => THREADS.replaceAll(BIO, bio);

describe('Threads links', () => {
  test('profile URLs on threads.com and threads.net', () => {
    expect(socialTargetForLink('https://www.threads.com/@mosseri')).toEqual({ platform: 'threads', handle: 'mosseri' });
    expect(socialTargetForLink('https://threads.net/@some.one_2')).toEqual({ platform: 'threads', handle: 'some.one_2' });
  });
  test('anything that is not a profile is not a target', () => {
    expect(socialTargetForLink('https://www.threads.com/mosseri')).toBeNull();
    expect(socialTargetForLink('https://www.threads.com/@mosseri/post/C1abc')).toBeNull();
    expect(socialTargetForLink('https://www.threads.com/search?q=x')).toBeNull();
  });
  test('claim round-trip', () => {
    expect(pageSocialClaim('threads', 'mosseri')).toBe('threads:@mosseri');
    expect(socialTargetForClaim('threads:@mosseri')).toEqual({ platform: 'threads', handle: 'mosseri' });
  });
});

describe('Threads marker', () => {
  test('the real bio without a marker is missing', () => {
    expect(markerInPage('threads', 'mosseri', 'kidneyx', THREADS)).toBe('missing');
  });
  test('creds.id/name and creds.id/@name (escaped as &#064;) in the bio pass', () => {
    expect(markerInPage('threads', 'mosseri', 'kidneyx', withBio('creds.id/kidneyx'))).toBe('found');
    expect(markerInPage('threads', 'mosseri', 'kidneyx', withBio('me: creds.id/&#064;kidneyx'))).toBe('found');
    expect(markerInPage('threads', 'MOSSERI', 'kidneyx', withBio('creds.id/kidneyx'))).toBe('found');
  });
  test('a lookalike name does not pass', () => {
    expect(markerInPage('threads', 'mosseri', 'kidneyx', withBio('creds.id/kidneyxx'))).toBe('missing');
  });
  test('the marker outside the bio field does not pass', () => {
    expect(markerInPage('threads', 'mosseri', 'kidneyx', THREADS.replace('<div>…</div>', '<div>creds.id/kidneyx</div>'))).toBe('missing');
  });
  test("another account's bio does not pass", () => {
    const other = withBio('creds.id/kidneyx').replaceAll('&#064;mosseri', '&#064;someoneelse');
    expect(markerInPage('threads', 'mosseri', 'kidneyx', other)).toBe('missing');
  });
});
