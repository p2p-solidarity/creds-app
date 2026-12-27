/**
 * What Settings and Present say about the saved passport: whether one exists,
 * whether the app's own chip read still counts as verified (L2 / L3 — a retired
 * or unverified record never does), and which proofs it gave.
 */
import { useEffect, useMemo } from 'react';

import { credentialTrustDisplayLevelFor } from '@/credentials/trustDisplay';
import { useDisplayClaims, useIdentityData } from '@/identity';

import { countryName } from '@/i18n/countryName';

import { isAdultAt, privateClaimsExpiry, readPassportPrivateClaims, usePrivateClaimsRevision } from './privateClaims';

export const PASSPORT_PROOF_KINDS = ['human', 'age', 'nationality', 'name'] as const;
export type PassportProofKind = (typeof PASSPORT_PROOF_KINDS)[number];

export const KIND_BY_CLAIM: Readonly<Record<string, PassportProofKind>> = {
  is_human: 'human',
  age_over_18: 'age',
  nationality: 'nationality',
  field_name: 'name',
};

export type PassportSummary =
  | { readonly kind: 'loading' }
  | { readonly kind: 'none' }
  | {
      readonly kind: 'saved';
      readonly id: string;
      readonly verified: boolean;
      readonly proofs: readonly PassportProofKind[];
      /** Unix seconds, or null when the record never kept one. */
      readonly expiresAt: number | null;
      /** What the chip said, for the holder's own eyes; null when this passport has no private record. */
      readonly details: PassportDetails | null;
    };

export interface PassportDetails {
  readonly name?: string;
  /** ISO 3166-1 alpha-3, as the chip gives it. */
  readonly nationality?: string;
  /** null when the record predates 2.0.4 (rescan to answer). */
  readonly adult: boolean | null;
  readonly sex?: 'F' | 'M' | 'X';
}

/** What the holder reads next to each proof; undefined when there is nothing to add. */
export function ownProofValue(
  kind: PassportProofKind,
  details: PassportDetails | null,
  t: (key: string) => string,
  language: string,
): string | undefined {
  if (details === null) return undefined;
  if (kind === 'name') return details.name;
  if (kind === 'nationality') return details.nationality === undefined ? undefined : countryName(details.nationality, language);
  if (kind === 'age') return details.adult === null ? undefined : t(details.adult ? 'shownProof.result.over18' : 'shownProof.result.under18');
  return undefined;
}

export function usePassportSummary(): PassportSummary {
  const hydrated = useIdentityData((state) => state.hydrated);
  const hydrate = useIdentityData((state) => state.hydrate);
  const cards = useIdentityData((state) => state.identityCards);
  const claims = useDisplayClaims();
  // Read the private record again whenever it is written or forgotten.
  const revision = usePrivateClaimsRevision((state) => state.revision);
  useEffect(() => {
    if (!hydrated) void hydrate().catch(() => undefined);
  }, [hydrate, hydrated]);

  return useMemo(() => {
    if (!hydrated) return { kind: 'loading' };
    const stored = readPassportPrivateClaims();
    const passports = cards.filter((card) => card.type === 'passport');
    // An older record can still be saved beside the current one; the private record names the current one.
    const passport = passports.find((card) => card.id === stored?.credentialId) ?? passports[0];
    if (passport === undefined) return { kind: 'none' };
    const held = new Set(claims.map((claim) => KIND_BY_CLAIM[claim.claimType]));
    const privateClaims = stored?.credentialId === passport.id ? stored : null;
    return {
      kind: 'saved',
      id: passport.id,
      verified: credentialTrustDisplayLevelFor(passport) !== 'L1',
      proofs: PASSPORT_PROOF_KINDS.filter((kind) => held.has(kind)),
      expiresAt: privateClaims === null ? null : privateClaimsExpiry(privateClaims),
      details: privateClaims === null ? null : {
        ...(privateClaims.name === undefined ? {} : { name: privateClaims.name }),
        ...(privateClaims.nationality === undefined ? {} : { nationality: privateClaims.nationality }),
        adult: isAdultAt(privateClaims, Math.floor(Date.now() / 1000)),
        ...(privateClaims.sex === undefined ? {} : { sex: privateClaims.sex }),
      },
    };
    // `revision` stands for the MMKV record read above.
  }, [cards, claims, hydrated, revision]);
}
