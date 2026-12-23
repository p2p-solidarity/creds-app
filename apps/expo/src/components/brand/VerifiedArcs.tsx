/**
 * The verified mark: two arcs around an icon or avatar — the Page pointing at
 * the account and the account pointing back. Only ever drawn around something
 * verified or signed, never as decoration (HANDOFF 2026-12).
 */
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Colors } from '@/constants/Colors';
import { useThemeColors } from '@/constants/useThemeColors';

const INK_ARC = 'M7.55 33.82A18.6 18.6 0 0 1 32.45 6.18';
const ACCENT_ARC = 'M35.42 9.60A18.6 18.6 0 0 1 11.27 36.42';

export function VerifiedArcs({
  size,
  ink,
  accent,
  stroke = 2.2,
  children,
}: {
  readonly size: number;
  /** For a surface that ignores the app theme (a Page's own ground). */
  readonly ink?: string;
  readonly accent?: string;
  /** In the 40-unit drawing; the default suits a row, a large ring needs less. */
  readonly stroke?: number;
  readonly children?: ReactNode;
}): ReactNode {
  const c = useThemeColors();
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 40 40" fill="none" style={{ position: 'absolute' }}>
        <Path d={INK_ARC} stroke={ink ?? c.text1} strokeWidth={stroke} />
        <Path d={ACCENT_ARC} stroke={accent ?? Colors.logoAccent} strokeWidth={stroke} />
      </Svg>
      {children}
    </View>
  );
}
