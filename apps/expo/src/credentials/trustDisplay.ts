import type { TrustLevel } from './store';

export type TrustDisplayTone = 'green' | 'blue' | 'white';

export interface CredentialTrustSubject {
  readonly type?: string;
  readonly source?: string;
  readonly trustLevel: TrustLevel;
  readonly metadataTags?: readonly string[];
  readonly status?: string;
  readonly proofType?: string;
  readonly payload?: string;
}

export interface CredentialTrustDisplay {
  readonly level: TrustLevel;
  readonly tone: TrustDisplayTone;
  readonly label: string;
  readonly i18nKey:
    | 'credentialDetail.levelL1'
    | 'credentialDetail.levelL2'
    | 'credentialDetail.levelL3'
    | 'credentialDetail.levelL3Plus';
}

/**
 * Tags of passport records saved by the retired ZK path (docs/ref/11 P2).
 * Their proofs were never bound to an issuing state, so they no longer earn a
 * level: the user is asked to scan the passport again.
 */
const RETIRED_PASSPORT_PROOF_TAGS = ['passport-openac-v3', 'passport-noir', 'mopro-noir', 'sd-jwt-fallback'];

export function isRetiredPassportCredential(subject: CredentialTrustSubject): boolean {
  if (!isPassportSubject(subject)) return false;
  const tags = subject.metadataTags?.map((tag) => tag.toLowerCase()) ?? [];
  return tags.some((tag) => RETIRED_PASSPORT_PROOF_TAGS.includes(tag));
}

export function credentialTrustDisplayFor(
  subject: CredentialTrustSubject
): CredentialTrustDisplay {
  const level = credentialTrustDisplayLevelFor(subject);
  return {
    level,
    tone: credentialTrustToneForLevel(level),
    label: credentialTrustLabelForLevel(level),
    i18nKey: credentialTrustI18nKeyForLevel(level),
  };
}

export function credentialTrustDisplayLevelFor(
  subject: CredentialTrustSubject
): TrustLevel {
  // Only the app's own passport read earns more than L1. Wallet VCs and
  // imported files (even ones typed "passport") were stored with levels the
  // signature alone never justified; cap them here too so records saved
  // before 2026-12-10 stop showing L2/L3 (audit V1/V2).
  if (!isPassportSubject(subject) || isImported(subject)) {
    return 'L1';
  }
  if (isRetiredPassportCredential(subject) || hasPassportFallbackEvidence(subject)) {
    return 'L1';
  }
  return subject.trustLevel;
}

export function credentialTrustToneForLevel(level: TrustLevel): TrustDisplayTone {
  switch (level) {
    case 'L3+':
      return 'green';
    case 'L3':
    case 'L2':
      return 'blue';
    default:
      return 'white';
  }
}

export function credentialTrustLabelForLevel(level: TrustLevel): string {
  switch (level) {
    case 'L3+':
      return 'Level 3+ - Passport';
    case 'L3':
      return 'Level 3 - Device-attested passport';
    case 'L2':
      return 'Level 2 - Verified';
    default:
      return 'Level 1 - Unverified';
  }
}

export type CredentialTrustSimpleI18nKey =
  | 'credentialTrust.simpleL1'
  | 'credentialTrust.simpleL2'
  | 'credentialTrust.simpleL3'
  | 'credentialTrust.simpleL3Plus';

/**
 * Surface label for list rows: plain words only ("Verified", "Basic").
 * The technical tier strings (credentialTrustLabelForLevel /
 * credentialDetail.levelL*) stay on the credential DETAIL screen — the
 * tone colors below keep the tiers visually distinct on the surface, so a
 * fallback (white/L1) can never pass for a ZK tier (green/blue).
 */
export function credentialTrustSimpleI18nKeyForLevel(
  level: TrustLevel
): CredentialTrustSimpleI18nKey {
  switch (level) {
    case 'L3+':
      return 'credentialTrust.simpleL3Plus';
    case 'L3':
      return 'credentialTrust.simpleL3';
    case 'L2':
      return 'credentialTrust.simpleL2';
    default:
      return 'credentialTrust.simpleL1';
  }
}

export function credentialTrustI18nKeyForLevel(
  level: TrustLevel
): CredentialTrustDisplay['i18nKey'] {
  switch (level) {
    case 'L3+':
      return 'credentialDetail.levelL3Plus';
    case 'L3':
      return 'credentialDetail.levelL3';
    case 'L2':
      return 'credentialDetail.levelL2';
    default:
      return 'credentialDetail.levelL1';
  }
}

function isImported(subject: CredentialTrustSubject): boolean {
  return subject.metadataTags?.some((tag) => tag.toLowerCase() === 'imported') ?? false;
}

function isPassportSubject(subject: CredentialTrustSubject): boolean {
  const type = subject.type?.toLowerCase();
  const source = subject.source?.toLowerCase();
  return type === 'passport' || source === 'passport';
}

function hasPassportFallbackEvidence(subject: CredentialTrustSubject): boolean {
  const tags = subject.metadataTags?.map((tag) => tag.toLowerCase()) ?? [];
  if (tags.includes('fallback') || tags.includes('sd-jwt-fallback')) {
    return true;
  }
  const status = subject.status?.toLowerCase();
  if (status === 'fallback') return true;
  const proofType = subject.proofType?.toLowerCase();
  if (proofType === 'sd-jwt-fallback') return true;
  const payload = subject.payload?.toLowerCase();
  return payload?.includes('sd-jwt-fallback') ?? false;
}
