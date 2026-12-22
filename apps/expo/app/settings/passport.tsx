/**
 * Settings › Passport: what the saved passport gives, what stays on this phone,
 * and when it expires. "Verified" only for the app's own chip read that passed
 * passive authentication (L2 / L3) — see `usePassportSummary`.
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { CredsMark } from '@/components/brand/CredsMark';
import { PressableScale } from '@/components/common/PressableScale';
import { SETTINGS_GUTTER } from '@/components/settings/SettingsBlocks';
import { SettingsPage } from '@/components/settings/SettingsPage';
import { ThemedButton, ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { useThemeColors } from '@/constants/useThemeColors';
import { showError } from '@/feedback/appAlert';
import { confirmDialog } from '@/feedback/confirmDialog';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import { removeSavedPassport } from '@/passport/removeSavedPassport';
import { usePassportSummary } from '@/passport/usePassportSummary';

export default function PassportSettings() {
  const { t } = useTranslation();
  const c = useThemeColors();
  const passport = usePassportSummary();
  const [busy, setBusy] = useState(false);

  const remove = () => {
    void (async () => {
      const ok = await confirmDialog({
        title: t('passportHub.removeTitle'),
        message: t('passportHub.removeMessage'),
        confirmLabel: t('passportHub.remove'),
        destructive: true,
      });
      if (!ok) return;
      setBusy(true);
      try {
        await removeSavedPassport();
        pushToast(t('passportHub.removed'), 'success');
      } catch (error) {
        showError({ context: 'Settings › Passport › Remove', summary: t('advanced.resetAppData.failed'), error });
      } finally {
        setBusy(false);
      }
    })();
  };

  return (
    <SettingsPage title={t('settingsHub.passport')}>
      <View style={{ paddingHorizontal: SETTINGS_GUTTER, gap: 16 }}>
        {passport.kind === 'loading' ? <ActivityIndicator color={c.text2} /> : null}
        {passport.kind === 'none' ? (
          <ThemedButton label={t('passportHub.scan')} size="lg" fullWidth arrow onPress={() => { router.push('/passport'); }} />
        ) : null}
        {passport.kind === 'saved' ? (
          <>
            <View className="flex-row items-center" style={{ gap: 7 }}>
              {passport.verified ? <CredsMark size={17} /> : null}
              <ThemedText variant="bodyMedium" style={{ fontWeight: '500' }}>
                {t(passport.verified ? 'passportHub.verified' : 'passportHub.unverified')}
              </ThemedText>
            </View>
            <View className="border-b border-divider">
              <Fact
                label={t('passportHub.proofs')}
                value={passport.proofs.length === 0
                  ? t('passportHub.none')
                  : passport.proofs.map((kind) => t(`proofKind.${kind}`)).join(t('passportHub.joiner'))}
              />
              <Fact label={t('passportHub.onDevice')} value={t('passportHub.onDeviceValue')} />
              <Fact
                label={t('passportHub.expires')}
                value={passport.expiresAt === null ? t('passportHub.unknown') : formatDay(passport.expiresAt)}
              />
            </View>
            <View className="flex-row justify-between">
              <TextAction label={t('passportHub.rescan')} color={c.primaryBlue} onPress={() => { router.push('/passport'); }} />
              <TextAction label={t('passportHub.remove')} color={Colors.destructive} disabled={busy} onPress={remove} />
            </View>
          </>
        ) : null}
      </View>
    </SettingsPage>
  );
}

/** `expiresAt` is the END of the expiry day in UTC, so step back into it. */
function formatDay(expiresAt: number): string {
  return new Date((expiresAt - 1) * 1000).toISOString().slice(0, 10).replaceAll('-', '.');
}

function Fact({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <View className="flex-row items-center justify-between border-t border-divider" style={{ minHeight: 52, gap: 16 }}>
      <ThemedText variant="bodyMedium" tone="secondary">{label}</ThemedText>
      <ThemedText variant="bodyMedium" style={{ flex: 1, textAlign: 'right', fontWeight: '500' }}>{value}</ThemedText>
    </View>
  );
}

function TextAction({
  label,
  color,
  disabled = false,
  onPress,
}: {
  readonly label: string;
  readonly color: string;
  readonly disabled?: boolean;
  readonly onPress: () => void;
}) {
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{ minHeight: 44, justifyContent: 'center' }}>
      <ThemedText variant="bodyMedium" style={{ color, fontWeight: '600' }}>{label}</ThemedText>
    </PressableScale>
  );
}
