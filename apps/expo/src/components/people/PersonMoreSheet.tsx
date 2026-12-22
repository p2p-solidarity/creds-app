/** ⋯ on a person: one row per action, delete apart at the end. A row closes the
 *  sheet first, so whatever it opens never stacks on it. */
import type { SFSymbol } from 'expo-symbols';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { BottomSheet } from '@/components/common/BottomSheet';
import { PressableScale } from '@/components/common/PressableScale';
import { SettingsBlockRow } from '@/components/settings/SettingsBlocks';
import { ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { useThemeColors } from '@/constants/useThemeColors';
import { useTranslation } from '@/i18n';

export interface PersonMoreAction {
  readonly icon: SFSymbol;
  readonly label: string;
  readonly onPress: () => void;
}

export function PersonMoreSheet({
  visible,
  actions,
  onDelete,
  onClose,
}: {
  readonly visible: boolean;
  readonly actions: readonly PersonMoreAction[];
  readonly onDelete: () => void;
  readonly onClose: () => void;
}): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  return (
    <BottomSheet visible={visible} title={t('personDetail.more')} actionLabel={t('common.close')} onClose={onClose}>
      {(close) => (
        <>
          <View style={{ borderBottomWidth: 1, borderBottomColor: c.divider }}>
            {actions.map((action) => (
              <SettingsBlockRow
                key={action.label}
                icon={action.icon}
                title={action.label}
                onPress={() => { close(action.onPress); }}
              />
            ))}
          </View>
          <PressableScale
            haptic="tap"
            onPress={() => { close(onDelete); }}
            accessibilityRole="button"
            style={{ minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start' }}>
            <ThemedText variant="bodyMedium" style={{ fontSize: 16, color: Colors.destructive }}>{t('personDetail.deleteContact')}</ThemedText>
          </PressableScale>
        </>
      )}
    </BottomSheet>
  );
}
