/**
 * Open passport with the top of the phone against the last page (handoff §12).
 * Paths are the mock's own, in its 330×372 box.
 */
import type { ReactNode } from 'react';
import Svg, { G, Path, Rect } from 'react-native-svg';

import { Colors } from '@/constants/Colors';

export function PassportNfcArt({ width }: { readonly width: number }): ReactNode {
  return (
    <Svg
      width={width}
      height={(width * 372) / 330}
      viewBox="0 0 330 372"
      fill="none"
      stroke={Colors.artInk}
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessible={false}>
      <Path d="M165 22h134a12 12 0 0 1 12 12v176a12 12 0 0 1-12 12H165Z" fill={Colors.artCover} />
      <Path d="M165 22H31a12 12 0 0 0-12 12v176a12 12 0 0 0 12 12h134Z" fill={Colors.artCover} />
      <Path d="M165 29H36a8 8 0 0 0-8 8v170a8 8 0 0 0 8 8h129Z" fill={Colors.artPage} />
      <Path d="M165 29c-10 0-16 3-20 7v186c4-4 10-7 20-7Z" fill={Colors.artFold} />
      <Path d="M48 60h72M48 78h72M48 96h50M48 150h72M48 168h72M48 186h40" stroke={Colors.artRule} />
      <Path d="M165 22v200" />
      <G stroke={Colors.artWave}>
        <Path d="M216 122a22 22 0 0 1 44 0" />
        <Path d="M201 122a37 37 0 0 1 74 0" />
        <Path d="M186 122a52 52 0 0 1 104 0" />
      </G>
      <Rect transform="translate(184 126)" width={108} height={236} rx={19} fill={Colors.artPhone} />
      <Rect transform="translate(193 138)" width={90} height={212} rx={10} fill={Colors.artPage} />
      <Path d="M226 132h24" />
      <G transform="translate(206 214)">
        <Path d="M13.93 52.06A27 27 0 0 1 50.07 11.94" stroke={Colors.artStroke} strokeWidth={4} />
        <Path d="M54.38 16.90A27 27 0 0 1 19.32 55.84" stroke={Colors.artCover} strokeWidth={4} />
      </G>
    </Svg>
  );
}
