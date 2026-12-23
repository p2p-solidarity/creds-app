/**
 * The nine Page block icons as one set (handoff 2026-12 §4): a 24-unit grid,
 * one rounded line weight, and one solid mark in each. Drawn here because the
 * system symbols differ between iOS and Android and from the creds.id art.
 * First version, awaiting the owner's approval.
 */
import type { ReactNode } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

export type BlockIconName = 'text' | 'portfolio' | 'featured' | 'video' | 'music' | 'form' | 'shop' | 'booking' | 'leave-card';

const LINE = 1.75;

export function BlockIcon({ name, size, color }: { readonly name: BlockIconName; readonly size: number; readonly color: string }): ReactNode {
  const line = { stroke: color, strokeWidth: LINE, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no">
      {name === 'text' ? (
        <>
          <Path d="M5 7h14M5 12h14M5 17h7.5" {...line} />
          <Circle cx={17.6} cy={17} r={1.4} fill={color} />
        </>
      ) : null}
      {name === 'portfolio' ? (
        <>
          <Path d="M6.5 5h11a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-11a3 3 0 0 1 -3 -3v-8a3 3 0 0 1 3 -3z" {...line} />
          <Path d="M4 16.2l4.2-4.2 3.6 3.6 2.6-2.6 5.6 5.4" {...line} />
          <Circle cx={15.6} cy={9.4} r={1.4} fill={color} />
        </>
      ) : null}
      {name === 'featured' ? (
        <>
          <Path d="M12 3.9l2.5 5.1 5.6.8-4.05 3.95.95 5.6L12 16.7l-5 2.65.95-5.6L3.9 9.8l5.6-.8z" {...line} />
          <Circle cx={12} cy={11.9} r={1.4} fill={color} />
        </>
      ) : null}
      {name === 'video' ? (
        <>
          <Path d="M6.5 5.5h11a3 3 0 0 1 3 3v7a3 3 0 0 1 -3 3h-11a3 3 0 0 1 -3 -3v-7a3 3 0 0 1 3 -3z" {...line} />
          <Path d="M10.4 9.3v5.4l4.6-2.7z" fill={color} stroke={color} strokeWidth={1} strokeLinejoin="round" />
        </>
      ) : null}
      {name === 'music' ? (
        <>
          <Path d="M9.2 17.4V6.6l9.6-2v10.8" {...line} />
          <Circle cx={7} cy={17.4} r={2.2} fill={color} />
          <Circle cx={16.6} cy={15.4} r={2.2} fill={color} />
        </>
      ) : null}
      {name === 'form' ? (
        <>
          <Path d="M8 4.5h8a3 3 0 0 1 3 3v10a3 3 0 0 1 -3 3h-8a3 3 0 0 1 -3 -3v-10a3 3 0 0 1 3 -3z" {...line} />
          <Path d="M12.2 10h3.3M12.2 14.6h3.3" {...line} />
          <Circle cx={9} cy={10} r={1.3} fill={color} />
          <Circle cx={9} cy={14.6} r={1.3} fill={color} />
        </>
      ) : null}
      {name === 'shop' ? (
        <>
          <Path d="M4 11.9V5.6A1.6 1.6 0 0 1 5.6 4h6.3a1.6 1.6 0 0 1 1.13.47l6.9 6.9a1.6 1.6 0 0 1 0 2.26l-6.3 6.3a1.6 1.6 0 0 1-2.26 0l-6.9-6.9A1.6 1.6 0 0 1 4 11.9z" {...line} />
          <Circle cx={8.3} cy={8.3} r={1.4} fill={color} />
        </>
      ) : null}
      {name === 'booking' ? (
        <>
          <Path d="M7 5.5h10a3 3 0 0 1 3 3v8.5a3 3 0 0 1 -3 3h-10a3 3 0 0 1 -3 -3v-8.5a3 3 0 0 1 3 -3z" {...line} />
          <Path d="M4 10.2h16M8.5 3.6v3.6M15.5 3.6v3.6" {...line} />
          <Circle cx={15.4} cy={15} r={1.4} fill={color} />
        </>
      ) : null}
      {name === 'leave-card' ? (
        <>
          <Path d="M6 6h12a3 3 0 0 1 3 3v6a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-6a3 3 0 0 1 3 -3z" {...line} />
          <Circle cx={8.4} cy={10.8} r={1.5} fill={color} />
          <Path d="M5.9 15c.45-1.25 1.35-1.9 2.5-1.9s2.05.65 2.5 1.9M14 10.4h4M14 13.6h2.8" {...line} />
        </>
      ) : null}
    </Svg>
  );
}
