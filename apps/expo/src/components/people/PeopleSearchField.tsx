/** Contacts search: 6pt field on the search fill, no border. */
import { TextInput } from 'react-native';

import { SfIcon } from '@/components/icons/SfIcon';
import { ThemedSurface } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { Radius } from '@/constants/radius';
import { useTranslation } from '@/i18n';

export function PeopleSearchField({
  value,
  onChangeText,
}: {
  value: string;
  onChangeText: (v: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <ThemedSurface
      variant="inset"
      className="flex-row items-center px-4"
      style={{
        minHeight: 46,
        gap: 12,
        borderWidth: 0,
        borderRadius: Radius.button,
        backgroundColor: Colors.searchBg,
      }}
    >
      <SfIcon name="magnifyingglass" size={17} color={Colors.text2} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        autoCapitalize="none"
        autoCorrect={false}
        placeholder={t('peopleList.search')}
        placeholderTextColor={Colors.text2}
        accessibilityLabel={t('peopleList.search')}
        className="text-text1 flex-1 text-[16px]"
        style={{ padding: 0 }}
      />
    </ThemedSurface>
  );
}
