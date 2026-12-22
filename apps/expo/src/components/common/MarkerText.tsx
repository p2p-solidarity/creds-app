/** Words on a marker stroke: a name, a status, a selected option. The ink stays
 *  dark in either theme because the marker colours do. */
import type { ReactNode } from 'react';
import { View, type TextStyle } from 'react-native';

import { ThemedText, type TextVariant } from '@/components/themed';
import { Colors } from '@/constants/Colors';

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
  return (
    <View style={{ alignSelf: 'flex-start', maxWidth: '100%', paddingHorizontal: 5, backgroundColor: marker ?? 'transparent' }}>
      <ThemedText
        variant={variant}
        numberOfLines={numberOfLines}
        accessibilityRole={header ? 'header' : undefined}
        style={marker === null ? style : [{ color: Colors.markerInk }, style]}>
        {children}
      </ThemedText>
    </View>
  );
}
