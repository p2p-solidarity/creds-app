/** The two arcs codes go inside, with everything around them dimmed. */
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { VerifiedArcs } from '@/components/brand/VerifiedArcs';
import { Colors } from '@/constants/Colors';

export function ScanFrame({
  width,
  height,
  size,
  centerY,
  scale,
}: {
  /** The screen the dimming covers. */
  readonly width: number;
  readonly height: number;
  readonly size: number;
  readonly centerY: number;
  /** Pulsed when a code is read. */
  readonly scale: SharedValue<number>;
}): ReactNode {
  const pulse = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  // The arcs sit on the dimmed ground, so they still show over a bright scene.
  const r = size * 0.44;
  const hole = `M${String(width / 2 - r)} ${String(centerY)}a${String(r)} ${String(r)} 0 1 0 ${String(2 * r)} 0a${String(r)} ${String(r)} 0 1 0 ${String(-2 * r)} 0Z`;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={width} height={height}>
        <Path d={`M0 0H${String(width)}V${String(height)}H0Z${hole}`} fill={Colors.scanDim} fillRule="evenodd" />
      </Svg>
      <Animated.View style={[{ position: 'absolute', left: (width - size) / 2, top: centerY - size / 2 }, pulse]}>
        <VerifiedArcs size={size} ink={Colors.logoInkDark} accent={Colors.logoAccentDark} stroke={1.1} />
      </Animated.View>
    </View>
  );
}
