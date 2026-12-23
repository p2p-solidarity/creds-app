/**
 * The mark for one kind of proof, drawn in the same set as the block icons
 * (`icons/BlockIcon.tsx`): a 24-unit grid, one rounded line weight, one solid
 * mark. The Page itself is shown by its avatar, not by a mark.
 */
import type { ReactNode } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import type { ShownProofKind } from '@solidarity/shared';

const LINE = 1.75;

export function ProofGlyph({ kind, size, color }: { readonly kind: ShownProofKind; readonly size: number; readonly color: string }): ReactNode {
  const line = { stroke: color, strokeWidth: LINE, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no">
      {kind === 'human' ? (
        <>
          <Circle cx={12} cy={8.2} r={3.3} fill={color} />
          <Path d="M5.2 19.4c.9-3.4 3.5-5.1 6.8-5.1s5.9 1.7 6.8 5.1" {...line} />
        </>
      ) : null}
      {kind === 'over18' ? (
        <>
          <Path d="M4.6 9.3l2.6-1.9v9.6" {...line} />
          <Circle cx={13.6} cy={9.7} r={2.3} {...line} />
          <Circle cx={13.6} cy={14.6} r={2.6} {...line} />
          <Circle cx={19.6} cy={8} r={1.4} fill={color} />
        </>
      ) : null}
      {kind === 'nationality' ? (
        <>
          <Circle cx={12} cy={12} r={8.2} {...line} />
          <Path d="M3.8 12h16.4M12 3.8c-2.6 2.3-3.9 5-3.9 8.2s1.3 5.9 3.9 8.2c2.6-2.3 3.9-5 3.9-8.2S14.6 6.1 12 3.8z" {...line} />
          <Circle cx={12} cy={12} r={1.4} fill={color} />
        </>
      ) : null}
      {kind === 'sex' ? (
        <>
          <Circle cx={10.4} cy={12.4} r={4.3} {...line} />
          <Path d="M13.5 9.3l5-5M14.6 4.3h3.9v3.9M10.4 16.7v4M8.4 19h4" {...line} />
          <Circle cx={10.4} cy={12.4} r={1.4} fill={color} />
        </>
      ) : null}
      {kind === 'name' ? (
        <>
          <Path d="M3.8 18l4.3-11.4h.8L13.2 18M5.5 14h6" {...line} />
          <Circle cx={17.3} cy={15.2} r={2.5} fill={color} />
          <Path d="M20.2 12.4V18" {...line} />
        </>
      ) : null}
    </Svg>
  );
}
