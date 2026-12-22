/** One line of tags under the search field; the current one sits on the marker. */
import type { ReactNode } from 'react';
import { ScrollView } from 'react-native';

import { MarkerText } from '@/components/common/MarkerText';
import { PressableScale } from '@/components/common/PressableScale';
import { useThemeColors } from '@/constants/useThemeColors';
import { useTranslation } from '@/i18n';
import { useMarker } from '@/page/marker';

export function TagFilter({
  tags,
  value,
  onChange,
}: {
  readonly tags: readonly string[];
  /** `null`: everyone. */
  readonly value: string | null;
  readonly onChange: (next: string | null) => void;
}): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  const marker = useMarker();
  if (tags.length === 0) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: 15, gap: 12 }}>
      {[null, ...tags].map((tag) => {
        const selected = tag === value;
        const label = tag ?? t('peopleList.allTags');
        return (
          <PressableScale
            key={tag ?? ''}
            haptic="selection"
            onPress={() => { onChange(tag); }}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={label}
            style={{ minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' }}>
            <MarkerText
              marker={selected ? marker : null}
              variant="bodyMedium"
              style={selected ? { fontWeight: '600' } : { color: c.text2 }}>
              {label}
            </MarkerText>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}
