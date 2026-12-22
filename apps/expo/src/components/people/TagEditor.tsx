/** New-tag field over the tags on offer; the picked ones sit on the marker. */
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { MarkerText } from '@/components/common/MarkerText';
import { PressableScale } from '@/components/common/PressableScale';
import { ThemedTextInput } from '@/components/themed';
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

export function TagEditor({ tags, known }: { readonly tags: TagDraft; readonly known: readonly string[] }): ReactNode {
  const { t } = useTranslation();
  const marker = useMarker();
  const options = [...new Set([...known, ...tags.picked])];
  return (
    <View style={{ gap: 6 }}>
      <ThemedTextInput
        value={tags.draft}
        onChangeText={tags.setDraft}
        label={t('peopleList.tags')}
        placeholder={t('peopleList.newTag')}
        returnKeyType="done"
        onSubmitEditing={() => { tags.commit(); }}
      />
      {options.length > 0 ? (
        <View className="flex-row flex-wrap" style={{ gap: 12 }}>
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
        </View>
      ) : null}
    </View>
  );
}
