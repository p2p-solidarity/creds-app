/** The mark for one kind of proof: a symbol, or two or three letters. */
import type { ReactNode } from 'react';
import type { ShownProofKind } from '@solidarity/shared';

import { SfIcon } from '@/components/icons/SfIcon';
import { ThemedText } from '@/components/themed';

const LETTERS: Readonly<Partial<Record<ShownProofKind, string>>> = { over18: '18', sex: 'M/F', name: 'Aa' };

export function ProofGlyph({ kind, size, color }: { readonly kind: ShownProofKind; readonly size: number; readonly color: string }): ReactNode {
  const letters = LETTERS[kind];
  if (letters !== undefined) {
    return (
      <ThemedText variant="label" style={{ color, fontSize: Math.round(size * (letters.length > 2 ? 0.62 : 0.78)), lineHeight: size, fontWeight: '600' }}>
        {letters}
      </ThemedText>
    );
  }
  return <SfIcon name={kind === 'human' ? 'person' : 'globe'} size={size} color={color} fixedColor />;
}
