/** A pick-one list in a bottom sheet: one row per option, the current one on the
 *  marker. Picking applies it and closes. */
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { BottomSheet } from '@/components/common/BottomSheet';
import { MarkerText } from '@/components/common/MarkerText';
import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { useThemeColors } from '@/constants/useThemeColors';
import { useMarker } from '@/page/marker';

export function ChoiceSheet<T extends string>({
  visible,
  title,
  options,
  value,
  onChange,
  onClose,
}: {
  readonly visible: boolean;
  readonly title: string;
  readonly options: readonly { readonly value: T; readonly label: string }[];
  readonly value: T;
  readonly onChange: (next: T) => void;
  readonly onClose: () => void;
}): ReactNode {
  const c = useThemeColors();
  const marker = useMarker();
  return (
    <BottomSheet visible={visible} title={title} onClose={onClose}>
      {(close) => (
        <View accessibilityRole="radiogroup" className="border-b border-divider">
          {options.map((option) => {
            const selected = option.value === value;
            return (
              <PressableScale
                key={option.value}
                haptic="selection"
                onPress={() => { close(() => { onChange(option.value); }); }}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={option.label}
                className="flex-row items-center justify-between border-t border-divider"
                style={{ minHeight: 56 }}>
                <MarkerText marker={selected ? marker : null} variant="bodyMedium" style={{ fontSize: 16, lineHeight: 24 }}>
                  {option.label}
                </MarkerText>
                {selected ? <SfIcon name="checkmark" size={15} color={c.text1} /> : null}
              </PressableScale>
            );
          })}
        </View>
      )}
    </BottomSheet>
  );
}
