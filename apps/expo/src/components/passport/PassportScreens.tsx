/**
 * The full-screen states of the passport flow (handoff §12): read the chip,
 * read failed, expired, no NFC and done. One action each.
 */
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, useColorScheme, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { MarkerText } from '@/components/common/MarkerText';
import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { ThemedButton, ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { useThemeColors } from '@/constants/useThemeColors';
import { useTranslation } from '@/i18n';

import { PassportNfcArt } from './PassportNfcArt';

export interface PassportAction {
  readonly label: string;
  readonly onPress: () => void;
  readonly loading?: boolean;
}

export function PassportHeader({ title, onClose }: { readonly title?: string; readonly onClose: () => void }): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        {title === undefined ? null : (
          <ThemedText variant="headlineMedium" accessibilityRole="header">
            {title}
          </ThemedText>
        )}
      </View>
      <PressableScale
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={t('common.close')}
        style={styles.close}>
        <SfIcon name="xmark" size={20} color={c.text1} />
      </PressableScale>
    </View>
  );
}

function Actions({ primary, secondary }: { readonly primary: PassportAction; readonly secondary?: PassportAction | undefined }) {
  return (
    <View style={{ gap: 10 }}>
      <ThemedButton
        label={primary.label}
        size="lg"
        fullWidth
        loading={primary.loading ?? false}
        disabled={primary.loading ?? false}
        onPress={primary.onPress}
      />
      {secondary === undefined ? null : (
        <ThemedButton label={secondary.label} variant="secondary" size="lg" fullWidth onPress={secondary.onPress} />
      )}
    </View>
  );
}

/** A marked title in the middle of an empty screen: expired, no NFC, done. */
export function PassportMessageScreen({
  title,
  body,
  primary,
  secondary,
  onClose,
}: {
  readonly title: string;
  readonly body?: string | undefined;
  readonly primary: PassportAction;
  readonly secondary?: PassportAction | undefined;
  readonly onClose: () => void;
}): ReactNode {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-pageBg" style={{ paddingTop: insets.top, paddingBottom: insets.bottom + 10 }}>
      <PassportHeader onClose={onClose} />
      <ScrollView contentContainerStyle={styles.centre}>
        <PassportMarked>{title}</PassportMarked>
        {body === undefined ? null : (
          <ThemedText variant="bodyMedium" tone="secondary" style={{ textAlign: 'center' }}>
            {body}
          </ThemedText>
        )}
      </ScrollView>
      <View style={styles.footer}>
        <Actions primary={primary} secondary={secondary} />
      </View>
    </View>
  );
}

export function PassportNfcScreen({
  failed,
  primary,
  secondary,
  note,
  onClose,
}: {
  readonly failed: boolean;
  readonly primary: PassportAction;
  readonly secondary?: PassportAction | undefined;
  /** Developer-mode simulation marker. */
  readonly note?: string | undefined;
  readonly onClose: () => void;
}): ReactNode {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  // The mock's glow is a light-mode ground; dark has none drawn, so it stays flat.
  const glow = useColorScheme() !== 'dark';
  // Short phones shrink the picture rather than push the button off screen.
  const artWidth = Math.min(width - 60, 330, height * 0.34);
  return (
    <View className="flex-1 bg-pageBg" style={{ paddingTop: insets.top, paddingBottom: insets.bottom + 10 }}>
      {glow ? <PassportGlow /> : null}
      <PassportHeader onClose={onClose} />
      <ScrollView contentContainerStyle={styles.centre}>
        <PassportNfcArt width={artWidth} />
        {failed ? (
          <PassportMarked>{t('passportNfc.failed')}</PassportMarked>
        ) : (
          <ThemedText variant="headlineMedium" accessibilityRole="header" style={{ textAlign: 'center' }}>
            {t('passportNfc.hold')}
          </ThemedText>
        )}
        {note === undefined ? null : (
          <ThemedText variant="caption" tone="secondary">
            {note}
          </ThemedText>
        )}
      </ScrollView>
      <View style={styles.footer}>
        {failed ? (
          <View style={styles.tips}>
            {(['passportNfc.removeCase', 'passportNfc.lastPage', 'passportNfc.holdStill'] as const).map((key) => (
              <ThemedText key={key} variant="bodyMedium" style={{ fontWeight: '500' }}>
                {t(key)}
              </ThemedText>
            ))}
          </View>
        ) : null}
        <Actions primary={primary} secondary={secondary} />
      </View>
    </View>
  );
}

export function PassportMarked({ children }: { readonly children: string }) {
  return (
    <View style={{ alignSelf: 'center' }}>
      <MarkerText marker={Colors.markerPink} variant="headlineMedium" numberOfLines={2} header>
        {children}
      </MarkerText>
    </View>
  );
}

/** The passport flow's warm ground; fills its parent. */
export function PassportGlow() {
  return (
    // The View spans the padding box; a percentage-sized Svg alone stops short of it.
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" accessible={false}>
        <Defs>
          <RadialGradient id="passportGlow" cx="50%" cy="44%" rx="78%" ry="62%">
            <Stop offset="0" stopColor={Colors.artGlowCore} />
            <Stop offset="0.48" stopColor={Colors.artGlowMid} />
            <Stop offset="1" stopColor={Colors.artGlowEdge} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#passportGlow)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 24, paddingRight: 10, minHeight: 48 },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  centre: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 20, paddingHorizontal: 24 },
  footer: { paddingHorizontal: 20 },
  tips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, marginBottom: 24 },
});
