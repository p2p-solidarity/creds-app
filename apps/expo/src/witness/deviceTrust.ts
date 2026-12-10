/**
 * The device-proof trust a VIEWER uses: the shared pins plus Google's Android
 * key-attestation revocation list (audit 2026-12-10 V3). Leaked OEM
 * attestation keys mint chains that verify to Google's root; only the status
 * list tells them apart, so other people's Android witnesses and passport
 * statements must be checked against it.
 *
 * The list is fetched from Google itself (not creds.id), cached in MMKV and
 * used stale when offline. With no list on this phone yet, other people's
 * Android proofs don't count — the honest answer is "can't tell", not
 * "genuine". The owner's own fresh proofs keep using `CREDS_DEVICE_TRUST`:
 * failing them would make the app re-attest its own key in a loop.
 */
import { CREDS_DEVICE_TRUST, type DeviceProofTrust } from '@solidarity/shared';

import { getMmkv } from '@/storage/mmkv';

import { revokedSerialSet } from './revocationList';

const KEY = 'witness:attestationStatus:v1';
const SOURCE = 'https://android.googleapis.com/attestation/status';
const REFRESH_AFTER_MS = 24 * 60 * 60 * 1000;
const TIMEOUT_MS = 10_000;

interface StoredStatus {
  readonly fetchedAt: number;
  readonly revoked: readonly string[];
}

let memo: { readonly fetchedAt: number; readonly trust: DeviceProofTrust } | null = null;
let refreshing: Promise<void> | null = null;

function readStored(): StoredStatus | null {
  try {
    const raw = getMmkv().getString(KEY);
    if (raw === undefined) return null;
    const parsed = JSON.parse(raw) as Partial<StoredStatus>;
    return typeof parsed.fetchedAt === 'number' && Array.isArray(parsed.revoked)
      ? { fetchedAt: parsed.fetchedAt, revoked: parsed.revoked.filter((s): s is string => typeof s === 'string') }
      : null;
  } catch {
    return null;
  }
}

/** Trust for verifying someone else's device proofs. */
export function viewerDeviceTrust(): DeviceProofTrust {
  const stored = readStored();
  if (stored === null) {
    // No revocation list yet: no Android signing digest matches, so every
    // Android proof is refused; Apple and the notary are unaffected.
    return { ...CREDS_DEVICE_TRUST, androidSignatureDigests: [] };
  }
  if (memo?.fetchedAt !== stored.fetchedAt) {
    memo = { fetchedAt: stored.fetchedAt, trust: { ...CREDS_DEVICE_TRUST, revokedSerials: revokedSerialSet(stored.revoked) } };
  }
  return memo.trust;
}

/** Fetch Google's list when the cached one is older than a day. Never throws. */
export function refreshAttestationStatus(nowMs = Date.now()): Promise<void> {
  const stored = readStored();
  if (stored !== null && nowMs - stored.fetchedAt < REFRESH_AFTER_MS) return Promise.resolve();
  if (refreshing !== null) return refreshing;
  refreshing = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => { controller.abort(); }, TIMEOUT_MS);
    try {
      const res = await fetch(SOURCE, { headers: { accept: 'application/json' }, signal: controller.signal });
      if (!res.ok) return;
      const body = (await res.json()) as { entries?: unknown };
      if (typeof body.entries !== 'object' || body.entries === null) return;
      const revoked = Object.keys(body.entries);
      getMmkv().set(KEY, JSON.stringify({ fetchedAt: nowMs, revoked } satisfies StoredStatus));
    } catch {
      // Offline or Google down: keep using the cached list.
    } finally {
      clearTimeout(timer);
      refreshing = null;
    }
  })();
  return refreshing;
}
