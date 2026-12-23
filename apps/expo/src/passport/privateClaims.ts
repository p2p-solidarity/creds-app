/**
 * What a private passport presentation can disclose (docs/ref/16 §11.4), kept
 * on this phone only — read from the chip at scan time, never published. One
 * record, for the current passport; forgotten with it.
 */
import type { PassportChipState } from '@solidarity/shared';

import { create } from 'zustand';

import { getMmkv } from '@/storage/mmkv';

import { readStoredStatement } from './statementStore';

import {
  derivePassportName,
  mrzDate,
  sanitizeMRZ,
  derivePassportPublicSignals,
  type PassportChipSnapshot,
  type PassportMRZDraft,
} from './pipeline';

const STORE_KEY = 'passport:private:v1';

/** Counts writes, so a screen showing the record redraws when a scan saves or a removal forgets it. */
export const usePrivateClaimsRevision = create<{ readonly revision: number }>(() => ({ revision: 0 }));
const touched = (): void => { usePrivateClaimsRevision.setState((now) => ({ revision: now.revision + 1 })); };

export interface PassportPrivateClaims {
  readonly credentialId: string;
  /** From DG1; absent when the chip gave none (the simulated chip). */
  readonly name?: string;
  readonly nationality?: string;
  readonly chip: PassportChipState;
  /** When the chip was read (unix s). */
  readonly readAt: number;
  /** End of the passport's expiry day (unix s). Absent on records saved before 2.0.3. */
  readonly expiresAt?: number;
  /** When the holder turns 18 (unix s, UTC midnight); not the birth date itself. Absent before 2.0.4. */
  readonly adultFrom?: number;
  /** DG1 sex field. Absent before 2.0.4 or when the chip says `<` (unspecified). */
  readonly sex?: 'F' | 'M' | 'X';
}

export function readPassportPrivateClaims(): PassportPrivateClaims | null {
  try {
    const raw = getMmkv().getString(STORE_KEY);
    return raw === undefined ? null : (JSON.parse(raw) as PassportPrivateClaims);
  } catch {
    return null;
  }
}

export function writePassportPrivateClaims(claims: PassportPrivateClaims): void {
  try {
    getMmkv().set(STORE_KEY, JSON.stringify(claims));
    touched();
  } catch {
    // Not persisted: private presentation stays unavailable until a rescan.
  }
}

/** With a `credentialId`, only that passport's record is dropped. */
export function forgetPassportPrivateClaims(credentialId?: string): void {
  const stored = readPassportPrivateClaims();
  if (stored === null) return;
  if (credentialId !== undefined && stored.credentialId !== credentialId) return;
  try {
    getMmkv().remove(STORE_KEY);
    touched();
  } catch {
    // MMKV not ready: nothing was readable either.
  }
}

/** At passport save: what the chip says, for later private presentation. */
export function recordPassportPrivateClaims(args: {
  readonly credentialId: string;
  readonly chip: PassportChipSnapshot;
  readonly draft: PassportMRZDraft;
  readonly chipVerified: boolean;
  /** The MRZ expiry date (start of that day), or null when the MRZ had none. */
  readonly expiry: Date | null;
  readonly now: Date;
}): void {
  const { chip } = args;
  const signals = derivePassportPublicSignals({
    dg1MRZData: chip.dg1MRZData,
    fallbackNationality: args.draft.nationalityCode,
    currentDateYyMmDd: args.now.toISOString().slice(2, 10).replaceAll('-', ''),
  });
  const name = derivePassportName(chip.dg1MRZData);
  const dg1 = dg1Fields(chip.dg1MRZData);
  // The chip's date wins; a DG1 without one (the simulated chip's filler) falls back to the MRZ the user scanned.
  const birth = (dg1 === null ? null : mrzDate(dg1.birth, 'birth', args.now)) ?? mrzDate(args.draft.dateOfBirth, 'birth', args.now);
  writePassportPrivateClaims({
    credentialId: args.credentialId,
    ...(name === null ? {} : { name }),
    ...(/^[A-Z]{3}$/u.test(signals.nationality) ? { nationality: signals.nationality } : {}),
    chip: args.chipVerified ? 'passiveAuth' : chip.isSimulated ? 'simulated' : 'unverified',
    readAt: Math.floor(chip.readAt.getTime() / 1000),
    ...(args.expiry === null ? {} : { expiresAt: Math.floor((args.expiry.getTime() + DAY_MS) / 1000) }),
    ...(birth === null ? {} : { adultFrom: Math.floor(Date.UTC(birth.getUTCFullYear() + 18, birth.getUTCMonth(), birth.getUTCDate()) / 1000) }),
    ...(dg1?.sex === undefined ? {} : { sex: dg1.sex }),
  });
}

/** TD3 line 2: birth date at 13–18, sex at 20 (0-based in the 88-char MRZ: 57–62, 64). */
function dg1Fields(raw: string): { readonly birth: string; readonly sex?: 'F' | 'M' | 'X' } | null {
  const mrz = sanitizeMRZ(raw);
  if (mrz.length < 88) return null;
  const sex = mrz.charAt(64);
  return { birth: mrz.slice(57, 63), ...(sex === 'F' || sex === 'M' || sex === 'X' ? { sex } : {}) };
}

/** Over 18 at `nowSeconds`, or null when this record predates 2.0.4 (rescan to answer). */
export function isAdultAt(claims: PassportPrivateClaims, nowSeconds: number): boolean | null {
  return claims.adultFrom === undefined ? null : nowSeconds >= claims.adultFrom;
}

const DAY_MS = 86_400_000;

/**
 * When this passport stops being valid (unix s), or null when unknown. Older
 * records carry no expiry; the public statement for the same passport kept one.
 */
export function privateClaimsExpiry(claims: PassportPrivateClaims): number | null {
  if (claims.expiresAt !== undefined) return claims.expiresAt;
  const statement = readStoredStatement();
  if (statement === null || statement.passportExpiresAt === null) return null;
  if (statement.credentialId !== undefined && statement.credentialId !== claims.credentialId) return null;
  return Math.floor((statement.passportExpiresAt + DAY_MS) / 1000);
}
