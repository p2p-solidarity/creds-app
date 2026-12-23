/** Present › More: copy the link, force the offline code, pick the background. */
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { BottomSheet } from '@/components/common/BottomSheet';
import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { COVER_ART } from '@/components/me/PageParts';
import { CARD_FINISHES, finishSwatch } from '@/components/present/cardFinish';
import { ThemedSwitch, ThemedText } from '@/components/themed';
import { Radius } from '@/constants/radius';
import { useThemeColors } from '@/constants/useThemeColors';
import { useTranslation } from '@/i18n';
import { useMarker } from '@/page/marker';
import { usePageDesignStore } from '@/page/pageDesignStore';
import type { PresentBackground } from '@/present/presentModel';
import { usePreferences } from '@/settings/preferences';

/** Cover only while the Page has an illustration (HANDOFF §13). */
function backgroundsFor(hasCover: boolean): readonly PresentBackground[] {
  return hasCover ? ['plain', 'cover', ...CARD_FINISHES] : ['plain', ...CARD_FINISHES];
}

export function PresentMoreSheet({
  visible,
  onClose,
  offline,
  offlineLocked,
  onOfflineChange,
  onCopyLink,
  canClaimName,
}: {
  readonly visible: boolean;
  readonly onClose: () => void;
  readonly offline: boolean;
  /** No online form right now (no network, or never published). */
  readonly offlineLocked: boolean;
  readonly onOfflineChange: (offline: boolean) => void;
  readonly onCopyLink: () => void;
  readonly canClaimName: boolean;
}): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  const marker = useMarker();
  const cover = usePageDesignStore((state) => state.design.appearance.cover);
  const chosen = usePreferences((state) => state.presentBackground ?? 'plain');
  const background = chosen === 'cover' && cover === undefined ? 'plain' : chosen;
  const setPreference = usePreferences((state) => state.set);

  return (
    <BottomSheet visible={visible} title={t('present.more')} onClose={onClose}>
      {(close) => (
        <>
          <View className="border-b border-divider">
            <PressableScale
              haptic="tap"
              onPress={() => { close(onCopyLink); }}
              accessibilityRole="button"
              accessibilityLabel={t('present.copyLink')}
              className="flex-row items-center border-t border-divider"
              style={{ minHeight: 56, gap: 12 }}>
              <SfIcon name="doc.on.doc" size={18} color={c.text1} />
              <ThemedText variant="bodyMedium" style={{ flex: 1, fontSize: 16 }}>{t('present.copyLink')}</ThemedText>
              <SfIcon name="chevron.right" size={13} color={c.text2} />
            </PressableScale>
            {canClaimName ? (
              <PressableScale
                haptic="tap"
                onPress={() => { close(() => { router.push('/settings/username'); }); }}
                accessibilityRole="button"
                accessibilityLabel={t('socialProof.claimName')}
                className="flex-row items-center border-t border-divider"
                style={{ minHeight: 56, gap: 12 }}>
                <SfIcon name="at" size={18} color={c.text1} />
                <ThemedText variant="bodyMedium" style={{ flex: 1, fontSize: 16 }}>{t('socialProof.claimName')}</ThemedText>
                <SfIcon name="chevron.right" size={13} color={c.text2} />
              </PressableScale>
            ) : null}
            <View className="flex-row items-center border-t border-divider" style={{ minHeight: 56, gap: 12 }}>
              <SfIcon name="qrcode" size={18} color={c.text1} />
              <ThemedText variant="bodyMedium" style={{ flex: 1, fontSize: 16 }}>{t('present.offlineQr')}</ThemedText>
              <ThemedSwitch
                value={offline}
                disabled={offlineLocked}
                onValueChange={onOfflineChange}
                accessibilityLabel={t('present.offlineQr')}
              />
            </View>
          </View>
          <View style={{ gap: 10 }}>
            <ThemedText variant="bodySmall" tone="secondary" style={{ fontSize: 14 }}>{t('present.background')}</ThemedText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" contentContainerStyle={{ gap: 8 }}>
              {backgroundsFor(cover !== undefined).map((option) => {
                const selected = option === background;
                const label = t(`present.background.${option}`);
                return (
                  <PressableScale
                    key={option}
                    haptic="selection"
                    onPress={() => { setPreference('presentBackground', option); }}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    accessibilityLabel={label}
                    style={{ width: 60, alignItems: 'center', gap: 6 }}>
                    <View
                      style={{
                        width: 58,
                        height: 78,
                        padding: 2,
                        borderRadius: Radius.button,
                        borderWidth: 2,
                        borderColor: selected ? c.primaryBlue : 'transparent',
                      }}>
                      {option === 'cover' && cover !== undefined ? (
                        <View style={{ flex: 1, borderRadius: Radius.button - 3, borderWidth: 1, borderColor: c.divider, overflow: 'hidden' }}>
                          <Image source={COVER_ART[cover.art].source} contentFit="cover" contentPosition={COVER_ART[cover.art].position} style={{ flex: 1 }} accessibilityIgnoresInvertColors />
                        </View>
                      ) : (
                        <LinearGradient
                          colors={option === 'plain' || option === 'cover' ? [marker, marker] : finishSwatch(option)}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={{ flex: 1, borderRadius: Radius.button - 3, borderWidth: 1, borderColor: c.divider }}
                        />
                      )}
                    </View>
                    <ThemedText variant="bodySmall" numberOfLines={1}>{label}</ThemedText>
                  </PressableScale>
                );
              })}
            </ScrollView>
          </View>
        </>
      )}
    </BottomSheet>
  );
}
