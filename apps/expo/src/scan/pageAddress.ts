/** How the address behind a scanned code or link reads on screen. */
import { publicPagePath } from '@/onboarding/publicPageUsername';

/** A bare name is a creds.id name; a handle from another network stays as it is. */
export function pageAddressOf(handle: string): string {
  const name = handle.replace(/^@/, '').replace(/@creds\.id$/, '');
  return /[.:@]/.test(name) ? name : publicPagePath(name);
}

export function shortNpub(npub: string): string {
  return `${npub.slice(0, 10)}…${npub.slice(-6)}`;
}
