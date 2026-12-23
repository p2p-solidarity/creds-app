/**
 * The creds.id name of whoever showed a proof. The code carries the name the
 * holder gave; it is shown only once creds.id says that name belongs to that
 * account. A confirmed name is kept, so a later read without a connection
 * still shows it.
 */
import { CREDS_NAME_RE } from '@solidarity/shared';

import { NIP05_SERVICE_ORIGIN } from '@/nip05/client';
import { getMmkv } from '@/storage/mmkv';

const STORE_KEY = 'shownProof:pages:v1';
const KEEP = 200;
const TIMEOUT_MS = 4000;

type Stored = Readonly<Record<string, string>>;

function readStore(): Stored {
  try {
    const raw = getMmkv().getString(STORE_KEY);
    return raw === undefined ? {} : (JSON.parse(raw) as Stored);
  } catch {
    return {};
  }
}

/** What this phone already confirmed for this account and this name. */
export function keptHolderPage(holderHex: string, claimedPage: string | null): string | null {
  return claimedPage !== null && readStore()[holderHex] === claimedPage ? claimedPage : null;
}

/** Asks creds.id. `null`: not this account's name, or no answer. Never throws. */
export async function confirmHolderPage(holderHex: string, claimedPage: string | null): Promise<string | null> {
  if (claimedPage === null || !CREDS_NAME_RE.test(claimedPage)) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => { controller.abort(); }, TIMEOUT_MS);
  try {
    const res = await fetch(`${NIP05_SERVICE_ORIGIN}/.well-known/nostr.json?name=${claimedPage}`, { signal: controller.signal });
    if (!res.ok) return null;
    const body = (await res.json()) as { names?: Record<string, unknown> };
    if (body.names?.[claimedPage] !== holderHex) return null;
    const { [holderHex]: _old, ...rest } = readStore();
    getMmkv().set(STORE_KEY, JSON.stringify({ ...Object.fromEntries(Object.entries(rest).slice(-(KEEP - 1))), [holderHex]: claimedPage }));
    return claimedPage;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
