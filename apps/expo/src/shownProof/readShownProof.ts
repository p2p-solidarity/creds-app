/**
 * Reading a proof someone shows (handoff §14): check the code against the
 * holder's device key record. The record comes from this phone's own store, or
 * from relays the first time; it proves itself, so the relay is not trusted.
 */
import {
  DEVICE_KEY_RECORD_D,
  DEVICE_KEY_RECORD_KIND,
  err,
  parseDeviceKeyRecord,
  verifyShownProof,
  type DeviceKeyRecord,
  type Result,
  type ShownProofCode,
  type ShownProofRejection,
  type VerifiedShownProof,
} from '@solidarity/shared';

import { subscribeEvents } from '@/nostr/nostrAdapter';
import { DEFAULT_RELAYS, FIRST_ANSWER_GRACE_MS, fetchLatestEvent } from '@/nostr/publish';
import { getMmkv } from '@/storage/mmkv';
import { refreshAttestationStatus, viewerDeviceTrust } from '@/witness/deviceTrust';

const STORE_KEY = 'shownProof:deviceKeys:v1';
const KEEP = 200;
const FETCH_TIMEOUT_MS = 5000;

type Stored = Readonly<Record<string, DeviceKeyRecord>>;

function readStore(): Stored {
  try {
    const raw = getMmkv().getString(STORE_KEY);
    return raw === undefined ? {} : (JSON.parse(raw) as Stored);
  } catch {
    return {};
  }
}

function remember(holderHex: string, record: DeviceKeyRecord): void {
  try {
    const { [holderHex]: _old, ...rest } = readStore();
    const kept = Object.entries(rest).slice(-(KEEP - 1));
    getMmkv().set(STORE_KEY, JSON.stringify({ ...Object.fromEntries(kept), [holderHex]: record }));
  } catch {
    // Not kept: the next read of this phone needs a connection again.
  }
}

async function fetchRecord(holderHex: string): Promise<{ readonly record: DeviceKeyRecord | null; readonly reached: boolean }> {
  const found = await fetchLatestEvent(
    DEFAULT_RELAYS,
    { kinds: [DEVICE_KEY_RECORD_KIND], authors: [holderHex], '#d': [DEVICE_KEY_RECORD_D], limit: 1 },
    subscribeEvents,
    FETCH_TIMEOUT_MS,
    { graceMs: FIRST_ANSWER_GRACE_MS },
  );
  if (found.event === null) return { record: null, reached: found.confirmed };
  const parsed = parseDeviceKeyRecord(found.event.content);
  return { record: parsed.ok ? parsed.value : null, reached: true };
}

/** `unreachable`: no record on this phone and no relay answered. */
export type ShownProofReadFailure = ShownProofRejection | 'unreachable';

export async function readShownProof(code: ShownProofCode): Promise<Result<VerifiedShownProof, ShownProofReadFailure>> {
  const now = () => Math.floor(Date.now() / 1000);
  const kept = readStore()[code.holderHex] ?? null;
  const first = verifyShownProof(code, kept, now(), viewerDeviceTrust());
  if (first.ok) return first;
  // Only a missing or outdated record is worth a fetch; an old or unsigned code is not.
  if (first.error !== 'noDeviceKey' && first.error !== 'deviceRejected') return first;

  const [fetched] = await Promise.all([fetchRecord(code.holderHex), refreshAttestationStatus()]);
  if (fetched.record === null) return err(fetched.reached ? first.error : kept === null ? 'unreachable' : first.error);
  const checked = verifyShownProof(code, fetched.record, now(), viewerDeviceTrust());
  if (checked.ok) remember(code.holderHex, fetched.record);
  return checked;
}
