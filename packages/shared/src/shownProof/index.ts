/**
 * Proofs shown in person (handoff 2026-12 §14, docs/ref/19 B): the holder's
 * phone shows one code that says "human", "over 18", a nationality, a sex or a
 * name — only what the holder picked — and another phone reads it.
 *
 *   holder   signs the statement with the device key attested for their
 *            account and shows `https://creds.id/verify#show=<statement>.<signature>`.
 *            The code is good for a minute and is replaced before that.
 *   reader   needs the holder's device key record (the attestation, ~7 kB:
 *            too large for a still code) — the holder publishes it once as a
 *            nostr event; the reader fetches it the first time it meets that
 *            phone and keeps it, so later reads need no connection.
 *
 * Trust: the record is checked against Apple's / Google's roots and is bound
 * to the holder's account by its challenge, so where it came from does not
 * matter. `verified` is true only for that AND a chip that passed passive
 * authentication. A code without a signature, or whose record cannot be had,
 * shows nothing. A copy of a code works for the rest of its minute.
 */
import { z } from 'zod';

import { base64Encode, base64UrlDecode, base64UrlEncode, bytesToUtf8, utf8ToBytes } from '../crypto/base64';
import type { deviceProofSchema} from '../deviceproof/witness';
import { verifyDeviceProof, type DeviceProof, type DeviceProofTrust } from '../deviceproof/witness';
import { CREDS_NAME_RE } from '../handles/credsPath';
import { err, ok, type Result } from '../types/result';

export const SHOWN_PROOF_URL = 'https://creds.id/verify';
export const SHOWN_PROOF_TYP = 'creds.show.v1';
/** A code is good this long after it was signed. */
export const SHOWN_PROOF_TTL_SECONDS = 60;
/** The two phones' clocks may differ by this much. */
const SKEW_SECONDS = 20;
/** The holder's device key record: an addressable event signed by the account. */
export const DEVICE_KEY_RECORD_KIND = 30_078;
export const DEVICE_KEY_RECORD_D = 'creds.devicekey';

const HEX64 = /^[0-9a-f]{64}$/u;
const BASE64URL = /^[A-Za-z0-9_-]+$/u;

export const SHOWN_PROOF_KINDS = ['human', 'over18', 'nationality', 'sex', 'name'] as const;
export type ShownProofKind = (typeof SHOWN_PROOF_KINDS)[number];

const claimsSchema = z
  .object({
    human: z.literal(true).optional(),
    over18: z.boolean().optional(),
    nationality: z.string().regex(/^[A-Z]{3}$/u).optional(),
    sex: z.enum(['F', 'M', 'X']).optional(),
    name: z.string().max(80).refine((s) => s.trim().length > 0).optional(),
  })
  .strict()
  .refine((c) => Object.keys(c).length > 0);
export type ShownClaims = z.infer<typeof claimsSchema>;

const statementSchema = z
  .object({
    v: z.literal(1),
    typ: z.literal(SHOWN_PROOF_TYP),
    holder: z.string().regex(HEX64),
    /** The holder's creds.id name, as the holder says: a reader confirms it with creds.id before showing it. */
    page: z.string().regex(CREDS_NAME_RE).optional(),
    claims: claimsSchema,
    chip: z.enum(['passiveAuth', 'simulated', 'unverified']),
    signedAt: z.number().int().positive(),
  })
  .strict();
type ShownStatement = z.infer<typeof statementSchema>;

/** The statement's exact bytes; the device signs this string. */
export function buildShownProof(args: {
  readonly holderHex: string;
  /** The holder's creds.id name, if they have one. Left out when it is not a valid name. */
  readonly page?: string | null;
  /** What this phone holds from the chip. `human` needs nothing but a saved passport. */
  readonly known: Omit<ShownClaims, 'human'>;
  /** What the holder picked on the Present screen. */
  readonly chosen: readonly ShownProofKind[];
  readonly chip: ShownStatement['chip'];
  readonly signedAt: number;
}): Result<string, 'nothingChosen' | 'claimUnavailable' | 'invalid'> {
  if (args.chosen.length === 0) return err('nothingChosen');
  const claims: Record<string, unknown> = {};
  // Fixed order, so the same picks always give the same statement shape.
  for (const kind of SHOWN_PROOF_KINDS) {
    if (!args.chosen.includes(kind)) continue;
    const value = kind === 'human' ? true : args.known[kind];
    if (value === undefined) return err('claimUnavailable');
    claims[kind] = value;
  }
  const page = typeof args.page === 'string' && CREDS_NAME_RE.test(args.page) ? { page: args.page } : {};
  const statement = { v: 1, typ: SHOWN_PROOF_TYP, holder: args.holderHex.toLowerCase(), ...page, claims, chip: args.chip, signedAt: args.signedAt };
  return statementSchema.safeParse(statement).success ? ok(JSON.stringify(statement)) : err('invalid');
}

/** `signature`: the device proof's `assertion` (iOS) or `signature` (Android), standard base64; null on a phone that cannot attest. */
export function shownProofUrl(statement: string, signature: string | null): string {
  const body = base64UrlEncode(utf8ToBytes(statement));
  const sig = signature === null ? '' : signature.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '');
  return `${SHOWN_PROOF_URL}#show=${body}.${sig}`;
}

export interface ShownProofCode {
  readonly statement: string;
  /** Standard base64, as the device proof carries it. */
  readonly signature: string | null;
  /** Whose device key record the reader needs. Unchecked until `verifyShownProof`. */
  readonly holderHex: string;
}

export function isShownProofUrl(url: string): boolean {
  return url.startsWith(`${SHOWN_PROOF_URL}#show=`);
}

export function parseShownProof(url: string): Result<ShownProofCode, 'malformed'> {
  if (!isShownProofUrl(url) || url.length > 4096) return err('malformed');
  const [body, sig, ...rest] = url.slice(SHOWN_PROOF_URL.length + '#show='.length).split('.');
  if (body === undefined || sig === undefined || rest.length > 0) return err('malformed');
  if (!BASE64URL.test(body) || (sig !== '' && !BASE64URL.test(sig))) return err('malformed');
  try {
    const statement = bytesToUtf8(base64UrlDecode(body));
    const parsed = statementSchema.safeParse(JSON.parse(statement));
    if (!parsed.success) return err('malformed');
    return ok({ statement, signature: sig === '' ? null : base64Encode(base64UrlDecode(sig)), holderHex: parsed.data.holder });
  } catch {
    return err('malformed');
  }
}

const recordSchema = z.union([
  z.object({ platform: z.literal('ios'), attestation: z.string().max(16_384), keyId: z.string().max(128) }).strict(),
  z.object({ platform: z.literal('android'), chain: z.array(z.string().max(8192)).min(2).max(8) }).strict(),
]);
/** A device proof without its signature: public, the same for every code this phone shows. */
export type DeviceKeyRecord = z.infer<typeof recordSchema>;

export function deviceKeyRecordOf(device: DeviceProof): DeviceKeyRecord | null {
  if (device.platform === 'ios') return { platform: 'ios', attestation: device.attestation, keyId: device.keyId };
  if (device.platform === 'android') return { platform: 'android', chain: [...device.chain] };
  return null;
}

export function parseDeviceKeyRecord(content: string): Result<DeviceKeyRecord, 'malformed'> {
  try {
    const parsed = recordSchema.safeParse(JSON.parse(content));
    return parsed.success ? ok(parsed.data) : err('malformed');
  } catch {
    return err('malformed');
  }
}

export type ShownProofRejection = 'malformed' | 'unsigned' | 'noDeviceKey' | 'expired' | 'notCurrent' | 'deviceRejected';

export interface VerifiedShownProof {
  readonly holderHex: string;
  /** The creds.id name the holder gave, unconfirmed: show it only after creds.id says it is this account's. */
  readonly claimedPage: string | null;
  readonly claims: ShownClaims;
  /** Signed by an attested creds app on a real phone, from a passport chip that passed passive authentication. */
  readonly verified: boolean;
  readonly signedAt: number;
}

type DeviceVerifier = (
  device: z.infer<typeof deviceProofSchema>,
  signedBytes: Uint8Array,
  witnessHex: string,
  at: number,
  trust: DeviceProofTrust,
) => Result<Uint8Array, string>;

/** Exposed for tests that need a device proof to verify; production uses `verifyShownProof`. */
export function verifyShownProofWith(verifyDevice: DeviceVerifier) {
  return (
    code: ShownProofCode,
    record: DeviceKeyRecord | null,
    nowSeconds: number,
    trust: DeviceProofTrust,
  ): Result<VerifiedShownProof, ShownProofRejection> => {
    let statement: ShownStatement;
    try {
      const parsed = statementSchema.safeParse(JSON.parse(code.statement));
      if (!parsed.success) return err('malformed');
      statement = parsed.data;
    } catch {
      return err('malformed');
    }
    if (nowSeconds > statement.signedAt + SHOWN_PROOF_TTL_SECONDS + SKEW_SECONDS) return err('expired');
    if (statement.signedAt > nowSeconds + SKEW_SECONDS) return err('notCurrent');
    if (code.signature === null) return err('unsigned');
    if (record === null) return err('noDeviceKey');
    const device: z.infer<typeof deviceProofSchema> =
      record.platform === 'ios'
        ? { platform: 'ios', attestation: record.attestation, keyId: record.keyId, assertion: code.signature }
        : { platform: 'android', chain: [...record.chain], signature: code.signature };
    // The key's challenge binds it to the holder named in the statement.
    const checked = verifyDevice(device, utf8ToBytes(code.statement), statement.holder, statement.signedAt * 1000, trust);
    if (!checked.ok) return err('deviceRejected');
    return ok({
      holderHex: statement.holder,
      claimedPage: statement.page ?? null,
      claims: statement.claims,
      verified: statement.chip === 'passiveAuth',
      signedAt: statement.signedAt,
    });
  };
}

export const verifyShownProof = verifyShownProofWith(verifyDeviceProof);
