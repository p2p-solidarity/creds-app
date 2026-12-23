/** The tags on offer, the picked ones on the marker, and ＋ for a new one. */
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { MarkerText } from '@/components/common/MarkerText';
import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { ThemedText, ThemedTextInput } from '@/components/themed';
import { useThemeColors } from '@/constants/useThemeColors';
import { useTranslation } from '@/i18n';
import { useMarker } from '@/page/marker';
import { parseTags } from '@/people/tagPeople';

export interface TagDraft {
  readonly picked: readonly string[];
  readonly draft: string;
  readonly setDraft: (value: string) => void;
  readonly toggle: (tag: string) => void;
  /** Take in what is still typed and return the full list. */
  readonly commit: () => readonly string[];
}

export function useTagDraft(initial: readonly string[]): TagDraft {
  const [picked, setPicked] = useState<readonly string[]>(initial);
  const [draft, setDraft] = useState('');
  return {
    picked,
    draft,
    setDraft,
    toggle: (tag) => { setPicked(picked.includes(tag) ? picked.filter((value) => value !== tag) : [...picked, tag]); },
    commit: () => {
      const next = [...new Set([...picked, ...parseTags(draft)])];
      setPicked(next);
      setDraft('');
      return next;
    },
  };
}

export function TagEditor({
  tags,
  known,
  label,
}: {
  readonly tags: TagDraft;
  readonly known: readonly string[];
  /** A field heading, for a sheet whose title is not already 標籤. */
  readonly label?: string;
}): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  const marker = useMarker();
  const options = [...new Set([...known, ...tags.picked])];
  const [adding, setAdding] = useState(options.length === 0);
  return (
    <View style={{ gap: 8 }}>
      {label ? <ThemedText variant="label">{label}</ThemedText> : null}
      {options.length > 0 || !adding ? (
        <View className="flex-row flex-wrap items-center" style={{ columnGap: 12 }}>
          {options.map((tag) => {
            const selected = tags.picked.includes(tag);
            return (
              <PressableScale
                key={tag}
                haptic="selection"
                onPress={() => { tags.toggle(tag); }}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={tag}
                style={{ minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' }}>
                <MarkerText marker={selected ? marker : null} variant="bodyMedium">{tag}</MarkerText>
              </PressableScale>
            );
          })}
          {adding ? null : (
            <PressableScale
              haptic="tap"
              onPress={() => { setAdding(true); }}
              accessibilityRole="button"
              accessibilityLabel={t('peopleList.newTag')}
              style={{ minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' }}>
              <SfIcon name="plus" size={17} color={c.primaryBlue} />
            </PressableScale>
          )}
        </View>
      ) : null}
      {adding ? (
        <ThemedTextInput
          value={tags.draft}
          onChangeText={tags.setDraft}
          placeholder={t('peopleList.newTag')}
          autoFocus={options.length > 0}
          returnKeyType="done"
          onSubmitEditing={() => { tags.commit(); }}
        />
      ) : null}
    </View>
  );
}
