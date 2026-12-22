/** Quiet label on the left, the fact on the right, a rule above. */
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { PressableScale } from '@/components/common/PressableScale';
import { ThemedText } from '@/components/themed';
import { useThemeColors } from '@/constants/useThemeColors';

export function FactRow({
  label,
  value,
  last = false,
  onPress,
}: {
  readonly label: string;
  readonly value: string;
  readonly last?: boolean;
  readonly onPress?: () => void;
}): ReactNode {
  const c = useThemeColors();
  const row = (
    <View
      className="flex-row items-center"
      style={{ minHeight: 54, gap: 16, borderTopWidth: 1, borderBottomWidth: last ? 1 : 0, borderColor: c.divider }}>
      <ThemedText variant="bodyMedium" tone="secondary">{label}</ThemedText>
      <ThemedText variant="bodyMedium" selectable={onPress === undefined} numberOfLines={2} style={{ flex: 1, textAlign: 'right', fontWeight: '500' }}>
        {value}
      </ThemedText>
    </View>
  );
  if (onPress === undefined) return row;
  return (
    <PressableScale haptic="tap" onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label}, ${value}`}>
      {row}
    </PressableScale>
  );
}
