/** Pick one of two or three: a bordered bar, the current option on the marker. */
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { PressableScale } from '@/components/common/PressableScale';
import { ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { Radius } from '@/constants/radius';
import { useThemeColors } from '@/constants/useThemeColors';
import { useMarker } from '@/page/marker';

export function MarkerSegment<T extends string>({
  options,
  value,
  onChange,
}: {
  readonly options: readonly { readonly value: T; readonly label: string }[];
  /** `null`: none of the options is current. */
  readonly value: T | null;
  readonly onChange: (next: T) => void;
}): ReactNode {
  const c = useThemeColors();
  const marker = useMarker();
  return (
    <View
      accessibilityRole="radiogroup"
      className="flex-row"
      style={{ height: 48, borderWidth: 1, borderColor: c.divider, borderRadius: Radius.button, backgroundColor: c.cardBg, overflow: 'hidden' }}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <PressableScale
            key={option.value}
            fill
            haptic="selection"
            onPress={() => { onChange(option.value); }}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={option.label}
            style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? marker : 'transparent' }}>
            <ThemedText variant="bodyMedium" style={{ color: selected ? Colors.markerInk : c.text1, fontWeight: selected ? '600' : '400' }}>
              {option.label}
            </ThemedText>
          </PressableScale>
        );
      })}
    </View>
  );
}
