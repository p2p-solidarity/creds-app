/** Call, message, mail: only the ones this person has a number or address for. */
import type { SFSymbol } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Linking, View } from 'react-native';

import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { ThemedText } from '@/components/themed';
import { Radius } from '@/constants/radius';
import { useThemeColors } from '@/constants/useThemeColors';
import { appAlert } from '@/feedback/appAlert';
import { useTranslation } from '@/i18n';

export function ContactActions({ phone, email }: { readonly phone: string | null; readonly email: string | null }): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  const actions: readonly { readonly icon: SFSymbol; readonly label: string; readonly url: string }[] = [
    ...(phone === null ? [] : [
      { icon: 'phone' as const, label: t('personDetail.call'), url: `tel:${phone}` },
      { icon: 'bubble.left' as const, label: t('personDetail.message'), url: `sms:${phone}` },
    ]),
    ...(email === null ? [] : [{ icon: 'envelope' as const, label: t('personDetail.mail'), url: `mailto:${email}` }]),
  ];
  if (actions.length === 0) return null;
  return (
    <View className="flex-row" style={{ gap: 10 }}>
      {actions.map((action) => (
        <PressableScale
          key={action.url}
          fill
          haptic="tap"
          onPress={() => {
            void Linking.openURL(action.url).catch(() => {
              appAlert({ title: t('mePage.linkErrorTitle'), message: t('mePage.linkErrorMessage') });
            });
          }}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          style={{ flex: 1, height: 64, gap: 5, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: Radius.button, borderColor: c.primaryBlue }}>
          <SfIcon name={action.icon} size={18} color={c.primaryBlue} />
          <ThemedText variant="label" style={{ color: c.primaryBlue }}>{action.label}</ThemedText>
        </PressableScale>
      ))}
    </View>
  );
}
