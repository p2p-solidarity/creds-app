/** Words on a marker stroke: a name, a status, a selected option. The ink stays
 *  dark in either theme because the marker colours do. */
import type { ReactNode } from 'react';
import { View, type TextStyle } from 'react-native';

import { ThemedText, type TextVariant } from '@/components/themed';
import { Colors } from '@/constants/Colors';

/** Room around the words so the stroke never clips them at the ends. */
const MARKER_PAD_X = 8;
const MARKER_PAD_Y = 2;

export function MarkerText({
  marker,
  variant = 'label',
  style,
  numberOfLines = 1,
  header = false,
  children,
}: {
  /** `null` keeps the same box without the stroke (an unselected option). */
  readonly marker: string | null;
  readonly variant?: TextVariant;
  readonly style?: TextStyle;
  readonly numberOfLines?: number;
  readonly header?: boolean;
  readonly children: string;
}): ReactNode {
  // The outer row keeps the stroke as wide as its words in a column, and lets a
  // row parent centre it vertically (`alignSelf: 'flex-start'` pinned it to the top).
  return (
    <View style={{ flexDirection: 'row', maxWidth: '100%' }}>
      <View style={{ flexShrink: 1, paddingHorizontal: MARKER_PAD_X, paddingVertical: MARKER_PAD_Y, backgroundColor: marker ?? 'transparent' }}>
        <ThemedText
          variant={variant}
          numberOfLines={numberOfLines}
          accessibilityRole={header ? 'header' : undefined}
          style={marker === null ? style : [{ color: Colors.markerInk }, style]}>
          {children}
        </ThemedText>
      </View>
    </View>
  );
}
