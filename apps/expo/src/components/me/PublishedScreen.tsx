/** Full screen after a publish: the lit lighthouse, where the Page now lives, and
 *  Share. A partly accepted publish says so instead of claiming all relays. */
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { Modal, Platform, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MarkerText } from '@/components/common/MarkerText';
import { ThemedButton, ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { haptic } from '@/feedback/haptics';
import { useTranslation } from '@/i18n';

export interface PublishedResult {
  readonly handle: string | null;
  readonly partial: boolean;
}

export function PublishedScreen({
  result,
  url,
  onDone,
}: {
  readonly result: PublishedResult | null;
  readonly url: string | null;
  readonly onDone: () => void;
}): ReactNode {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  // Keep the words through the fade out.
  const [kept, setKept] = useState(result);
  if (result !== null && result !== kept) setKept(result);

  return (
    <Modal visible={result !== null} animationType="fade" statusBarTranslucent onRequestClose={onDone}>
      <LinearGradient colors={[Colors.publishedSkyTop, Colors.publishedSkyMid, Colors.publishedSkyEnd]} style={{ flex: 1, paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 20) + 8, paddingHorizontal: 24 }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <Image
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            source={require('../../../assets/illustrations/lighthouse.png') as number}
            style={{ flexShrink: 1, height: 380, width: 136, marginBottom: 18 }}
            contentFit="contain"
            accessible={false}
          />
          <View style={{ alignSelf: 'center' }}>
            <MarkerText marker={Colors.markerPink} variant="headlineLarge" header>{t('pageState.published')}</MarkerText>
          </View>
          {kept !== null && kept.handle !== null ? (
            <ThemedText variant="bodyLarge" numberOfLines={1} ellipsizeMode="middle" style={{ fontSize: 16, color: Colors.markerInk }}>{kept.handle}</ThemedText>
          ) : null}
          {kept?.partial === true ? (
            <ThemedText variant="bodySmall" style={{ color: Colors.markerInk, textAlign: 'center' }}>{t('pageDesign.publishedPartially')}</ThemedText>
          ) : null}
        </View>
        <View style={{ width: '100%', maxWidth: 480, alignSelf: 'center', gap: 10 }}>
          {url !== null ? (
            <ThemedButton
              label={t('mePage.share')}
              size="lg"
              arrow
              fullWidth
              scheme="light"
              onPress={() => {
                void Share.share(Platform.OS === 'ios' ? { url } : { message: url }).catch(() => { haptic('error'); });
              }}
            />
          ) : null}
          <ThemedButton label={t('common.done')} variant="secondary" size="lg" fullWidth scheme="light" onPress={onDone} />
        </View>
      </LinearGradient>
    </Modal>
  );
}
