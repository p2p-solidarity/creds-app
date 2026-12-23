/** How each shown result reads, on the holder's screen and on the reader's. */
import { SHOWN_PROOF_KINDS, type ShownClaims, type ShownProofKind } from '@solidarity/shared';

import { countryName } from '@/i18n/countryName';

type T = (key: string, options?: Record<string, string | number>) => string;

export interface ShownResultLabel {
  readonly kind: ShownProofKind;
  readonly label: string;
}

/** `language`: the app's, for the country's name. */
export function shownResultLabels(claims: ShownClaims, t: T, language: string): readonly ShownResultLabel[] {
  const out: ShownResultLabel[] = [];
  for (const kind of SHOWN_PROOF_KINDS) {
    if (kind === 'human' && claims.human === true) out.push({ kind, label: t('shownProof.result.human') });
    if (kind === 'over18' && claims.over18 !== undefined) out.push({ kind, label: t(claims.over18 ? 'shownProof.result.over18' : 'shownProof.result.under18') });
    if (kind === 'nationality' && claims.nationality !== undefined) out.push({ kind, label: countryName(claims.nationality, language) });
    if (kind === 'sex' && claims.sex !== undefined) out.push({ kind, label: t(`shownProof.result.sex.${claims.sex}`) });
    if (kind === 'name' && claims.name !== undefined) out.push({ kind, label: claims.name });
  }
  return out;
}
