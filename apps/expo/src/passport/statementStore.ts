/**
 * The device-attested passport statement as this phone knows it (never the chip
 * data), and any copy still to be taken back from relays. Separate from
 * `npubBinding.ts` so the credential store can forget it on delete without
 * importing nostr.
 */
import { getMmkv } from '@/storage/mmkv';

const STORE_KEY = 'passport:statement:v1';
// Not under `passport:` — removing the passport wipes that prefix, and these two
// must outlive it.
const WITHDRAW_KEY = 'creds:passport-withdraw:v1';
const CHECKED_KEY = 'creds:passport-public-check:v1';

export interface StoredStatement {
  readonly npubHex: string;
  readonly ageOver18: boolean;
  /** Kept on this phone; it leaves only while the user counts as a real person. */
  readonly nullifier?: string;
  readonly readAt: number;
  /** When this phone last signed (unix ms). */
  readonly signedAt: number;
  /** Passport expiry (unix ms); renewals stop after it. Null when the MRZ had none. */
  readonly passportExpiresAt: number | null;
  /** The saved passport credential this statement is for. Absent on statements saved before P2. */
  readonly credentialId?: string;
  /** Whether the user chose to publish it. Absent on records from 2.0.x, see `isPublished`. */
  readonly published?: boolean;
  /** `created_at` of the newest event sent to relays (unix s). */
  readonly lastEventAt?: number;
}

export interface PendingWithdrawal {
  readonly npubHex: string;
  /** The withdrawal must be newer than this (unix s). */
  readonly after: number;
  /** Tell the user once it is done: they did not ask for this one. */
  readonly notify: boolean;
}

/** 2.0.x published every statement, but with a nullifier only when the user opted in. */
export function isPublished(stored: StoredStatement): boolean {
  return stored.published ?? stored.nullifier !== undefined;
}

// Bumped on every forget, so a publish that started before the delete can see
// it lost the race and must not write the statement back.
let generation = 0;

export function statementGeneration(): number {
  return generation;
}

function read<T>(key: string): T | null {
  try {
    const raw = getMmkv().getString(key);
    return raw === undefined ? null : (JSON.parse(raw) as T);
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    getMmkv().set(key, JSON.stringify(value));
  } catch {
    // MMKV not ready: a published statement still lapses 90 days after its last signature.
  }
}

function remove(key: string): void {
  try {
    getMmkv().remove(key);
  } catch {
    // MMKV not ready: nothing was readable either.
  }
}

export function readStoredStatement(): StoredStatement | null {
  return read<StoredStatement>(STORE_KEY);
}

/** Writes unless a forget happened since `expectedGeneration`; false when skipped. */
export function writeStoredStatement(stored: StoredStatement, expectedGeneration: number): boolean {
  if (expectedGeneration !== generation) return false;
  write(STORE_KEY, stored);
  return true;
}

export function readWithdrawal(): PendingWithdrawal | null {
  return read<PendingWithdrawal>(WITHDRAW_KEY);
}

export function queueWithdrawal(next: PendingWithdrawal): void {
  const prior = readWithdrawal();
  const same = prior?.npubHex === next.npubHex ? prior : null;
  write(WITHDRAW_KEY, {
    npubHex: next.npubHex,
    after: Math.max(next.after, same?.after ?? 0),
    notify: next.notify || (same?.notify ?? false),
  });
}

export function clearWithdrawal(): void {
  remove(WITHDRAW_KEY);
}

export function hasCheckedPublished(): boolean {
  return read<boolean>(CHECKED_KEY) === true;
}

export function markCheckedPublished(): void {
  write(CHECKED_KEY, true);
}

/**
 * Drop the stored statement and queue taking back a published one. With a
 * `credentialId`, only the statement for that passport (or one saved before
 * statements recorded their credential) is dropped; without one, any is.
 */
export function forgetPassportStatement(credentialId?: string): void {
  const stored = readStoredStatement();
  if (stored === null) {
    generation += 1;
    return;
  }
  if (credentialId !== undefined && stored.credentialId !== undefined && stored.credentialId !== credentialId) return;
  generation += 1;
  if (isPublished(stored)) {
    queueWithdrawal({
      npubHex: stored.npubHex,
      after: stored.lastEventAt ?? Math.floor(stored.signedAt / 1000),
      notify: false,
    });
  }
  remove(STORE_KEY);
}
