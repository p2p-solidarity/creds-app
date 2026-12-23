/**
 * Passport → npub binding, device-attested (docs/ref/11 §6.1). This phone's
 * attested device key signs a passport statement for the user's npub; it goes
 * to public relays only while the user counts as a real person (docs/ref/17,
 * rules in `statementLifecycle.ts`). Viewers' apps and creds.id check it with
 * the same shared rules as witnesses — no circuit anywhere.
 *
 * The nullifier is what counting needs: the issuing state, or anyone who read
 * the chip, can compute it and find this npub.
 */
import {
  CREDS_DEVICE_TRUST,
  PASSPORT_STATEMENT_D_TAG,
  WITNESS_EVENT_KIND,
  buildPassportEvent,
  countPassportWitnesses,
  err,
  ok,
  passportNullifier,
  verifyPassportStatement,
  type PassportStatement,
  type Result,
  type VerifiedPassportStatement,
} from '@solidarity/shared';

import { publishEvent, type NostrEvent } from '@/nostr/nostrAdapter';
import { publishToRelays } from '@/nostr/publish';
import { getNostrPubkey, signNostrEvent } from '@/nostr/userKey';
import { dropDeviceKey, preloadDeviceKey, signWithDeviceKey } from '@/witness/deviceKey';
import { fetchEvents, fetchEventsWithEose } from '@/witness/witness';
import { viewerDeviceTrust } from '@/witness/deviceTrust';

import {
  flushWithdrawal,
  recordStatement,
  renewStatement,
  setCounting,
  withdrawUnchosenOnce,
  type PassportStatementFailure,
  type StatementDeps,
} from './statementLifecycle';

export type { PassportStatementFailure } from './statementLifecycle';

const RENEWAL_THROTTLE_MS = 60 * 60_000;
const READ_TIMEOUT_MS = 6000;

async function signStatement(statement: PassportStatement, npubHex: string): Promise<Result<NostrEvent, PassportStatementFailure>> {
  const text = JSON.stringify(statement);
  const device = await signWithDeviceKey(npubHex, text);
  if (!device.ok) return device;
  const signed = await signNostrEvent(buildPassportEvent(statement, device.value));
  if (!signed.ok) return err('noNostrKey');
  const verified = verifyPassportStatement(signed.value, CREDS_DEVICE_TRUST, statement.signedAt);
  return verified.ok ? ok(signed.value) : err('deviceRejected');
}

/**
 * This key's statement, and whether every relay delivered its whole answer: 2.0.x
 * published without requiring a majority, so one relay may be the only holder.
 */
async function fetchOwnStatement(npubHex: string, relays: readonly string[]): ReturnType<StatementDeps['fetchOwn']> {
  const read = await fetchEventsWithEose(
    relays,
    { kinds: [WITNESS_EVENT_KIND], authors: [npubHex], '#d': [PASSPORT_STATEMENT_D_TAG] },
    READ_TIMEOUT_MS,
  );
  return { events: read.events, confirmed: read.eose === relays.length };
}

function productionDeps(relays: readonly string[]): StatementDeps {
  return {
    pubkey: async () => {
      const key = await getNostrPubkey();
      return key.ok ? key.value : null;
    },
    sign: async (statement, npubHex) => {
      const first = await signStatement(statement, npubHex);
      if (first.ok || first.error !== 'deviceRejected') return first;
      // The cached attestation no longer verifies (short-lived chain): attest a fresh key once.
      dropDeviceKey();
      return signStatement(statement, npubHex);
    },
    signPlain: async (unsigned) => {
      const signed = await signNostrEvent(unsigned);
      return signed.ok ? signed.value : null;
    },
    publish: async (event) => (await publishToRelays(event, relays, publishEvent)).success,
    fetchOwn: (npubHex) => fetchOwnStatement(npubHex, relays),
    now: Date.now,
  };
}

/** Attest the device key while the user is still on the save step. */
export async function preloadPassportStatement(): Promise<void> {
  const npubHex = await getNostrPubkey();
  if (npubHex.ok) preloadDeviceKey(npubHex.value);
}

/**
 * For a real chip that just passed passive auth: sign the statement on this
 * phone (that is what makes the record L3) and keep what counting needs.
 * Nothing is published.
 */
export async function recordPassportStatement(
  input: {
    readonly sod: ArrayBuffer;
    readonly ageOver18: boolean;
    readonly readAt: Date;
    readonly passportExpiresAt: Date | null;
    /** The passport credential being saved; deleting it withdraws the statement. */
    readonly credentialId: string;
  },
  relays: readonly string[],
): Promise<Result<void, PassportStatementFailure>> {
  const npubHex = await getNostrPubkey();
  if (!npubHex.ok) return err('noNostrKey');
  return recordStatement(productionDeps(relays), {
    npubHex: npubHex.value,
    ageOver18: input.ageOver18,
    nullifier: passportNullifier(new Uint8Array(input.sod)),
    readAt: input.readAt.getTime(),
    passportExpiresAt: input.passportExpiresAt?.getTime() ?? null,
    credentialId: input.credentialId,
  });
}

/** "Count me as a real person": publishes, or takes it back. */
export function setPassportCounting(on: boolean, relays: readonly string[]): Promise<Result<void, PassportStatementFailure>> {
  return setCounting(productionDeps(relays), on);
}

/** Send a queued withdrawal now (after the passport is removed). */
export function withdrawPassportStatement(relays: readonly string[]): Promise<boolean> {
  return flushWithdrawal(productionDeps(relays));
}

let lastRenewalRun = 0;

/**
 * On foreground: finish any withdrawal, then renew a chosen statement. True when
 * a statement the user never chose was just taken back and they should be told.
 */
export async function renewPassportStatement(relays: readonly string[], nowMs: number = Date.now()): Promise<boolean> {
  const deps = productionDeps(relays);
  // A queued withdrawal is retried on every foreground, not once an hour.
  const retried = await flushWithdrawal(deps);
  if (nowMs - lastRenewalRun < RENEWAL_THROTTLE_MS) return retried;
  lastRenewalRun = nowMs;
  const notify = (await withdrawUnchosenOnce(deps)) || retried;
  await renewStatement(deps);
  return notify;
}

function verifyAll(events: readonly NostrEvent[], nowSeconds: number): VerifiedPassportStatement[] {
  const out: VerifiedPassportStatement[] = [];
  for (const event of events) {
    const v = verifyPassportStatement(event, viewerDeviceTrust(), nowSeconds);
    if (v.ok) out.push(v.value);
  }
  return out;
}

/**
 * How many distinct passports stand behind `npubHexes` (a Page's witnesses).
 * Every other statement for the same passports is fetched too, so a passport
 * bound by two device keys is seen as contested and counts for no one.
 * Throws when no relay delivered a complete answer for those rivals.
 */
export async function countPassportHolders(npubHexes: readonly string[], relays: readonly string[]): Promise<number> {
  if (npubHexes.length === 0) return 0;
  const now = Math.floor(Date.now() / 1000);
  const own = verifyAll(
    await fetchEvents(relays, { kinds: [WITNESS_EVENT_KIND], authors: [...npubHexes], '#d': [PASSPORT_STATEMENT_D_TAG] }),
    now,
  );
  const nullifiers = [...new Set(own.flatMap((s) => (s.statement.nullifier === undefined ? [] : [s.statement.nullifier])))];
  if (nullifiers.length === 0) return 0;
  // A missed rival statement would leave a contested passport counted (audit
  // C15): with no relay that delivered its whole set, the count is unknown.
  const rivals = await fetchEventsWithEose(relays, { kinds: [WITNESS_EVENT_KIND], '#d': [PASSPORT_STATEMENT_D_TAG], '#n': nullifiers });
  if (rivals.eose === 0) throw new Error('passport statements: no relay delivered a complete answer');
  const all = verifyAll(rivals.events, now);
  return countPassportWitnesses([...own, ...all], new Set(npubHexes));
}
