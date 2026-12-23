/**
 * The editor's Cover sheet (HANDOFF 2026-12 §3): a built-in illustration or the
 * plain marker colour. Uploading a photo waits for image hosting
 * (docs/ref/18), so it is not offered.
 */
import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { BottomSheet } from '@/components/common/BottomSheet';
import { PressableScale } from '@/components/common/PressableScale';
import { ThemedText } from '@/components/themed';
import { Radius } from '@/constants/radius';
import { useThemeColors } from '@/constants/useThemeColors';
import { useTranslation } from '@/i18n';
import { usePageDesignStore } from '@/page/pageDesignStore';
import { useMarker } from '@/page/marker';
import { PAGE_COVER_ART, type PageCoverArt } from '@solidarity/shared';

import { COVER_ART } from './PageParts';

export function PageCoverSheet({ visible, onClose }: { readonly visible: boolean; readonly onClose: () => void }): ReactNode {
  const { t } = useTranslation();
  const cover = usePageDesignStore((state) => state.design.appearance.cover);
  const replaceAppearance = usePageDesignStore((state) => state.replaceAppearance);
  const marker = useMarker();
  const pick = (art: PageCoverArt | null) => {
    const { cover: _dropped, ...rest } = usePageDesignStore.getState().design.appearance;
    replaceAppearance(art === null ? rest : { ...rest, cover: { art } });
  };
  return (
    <BottomSheet visible={visible} title={t('pageCover.title')} onClose={onClose} maxHeight={0.7}>
      <ThemedText variant="bodySmall" tone="secondary" style={{ fontSize: 14 }}>{t('pageCover.builtIn')}</ThemedText>
      <View className="flex-row flex-wrap justify-between" style={{ rowGap: 12 }}>
        {PAGE_COVER_ART.map((art) => (
          <CoverOption key={art} label={t(`pageCover.art.${art}`)} selected={cover?.art === art} onPress={() => { pick(art); }}>
            <Image source={COVER_ART[art].source} contentFit="cover" contentPosition={COVER_ART[art].position} style={{ flex: 1 }} accessibilityIgnoresInvertColors />
          </CoverOption>
        ))}
        <CoverOption label={t('pageCover.colorOnly')} selected={cover === undefined} onPress={() => { pick(null); }}>
          <View style={{ flex: 1, backgroundColor: marker }} />
        </CoverOption>
      </View>
    </BottomSheet>
  );
}

function CoverOption({
  label,
  selected,
  onPress,
  children,
}: {
  readonly label: string;
  readonly selected: boolean;
  readonly onPress: () => void;
  readonly children: ReactNode;
}): ReactNode {
  const c = useThemeColors();
  return (
    <PressableScale
      haptic="selection"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      containerStyle={{ width: '48%' }}
      style={{ width: '100%', aspectRatio: 16 / 9, padding: selected ? 2 : 0, borderRadius: Radius.xs, borderWidth: selected ? 2 : 1, borderColor: selected ? c.primaryBlue : c.divider, overflow: 'hidden' }}>
      {children}
    </PressableScale>
  );
}
