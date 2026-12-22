/** Shared layout of a person without a creds Page: a contact the user typed or
 *  imported, or an unsigned link page. */
import { useIsEmbeddedDetail } from '@/components/people/peopleSplit';
import { Children, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { PressableScale } from '@/components/common/PressableScale';
import { BrandIcon } from '@/components/icons/BrandIcon';
import { SfIcon } from '@/components/icons/SfIcon';
import { useOpenLink } from '@/components/me/LinkSheet';
import { linkRowText } from '@/components/me/PageParts';
import { ThemedText } from '@/components/themed';
import { ContentWidth } from '@/constants/layout';
import { useThemeColors } from '@/constants/useThemeColors';
import { fadeUpIn } from '@/feedback/motion';
import { useTranslation } from '@/i18n';
import { safeBack } from '@/navigation/safeBack';
import { brandIconForHost } from '@/profile/linkPresentation';
import type { ProfileLink } from '@solidarity/shared';

export function PersonTopBar({ onMore }: { readonly onMore: (() => void) | null }): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  const box = { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' } as const;
  const embedded = useIsEmbeddedDetail();
  return (
    <View className="flex-row items-center justify-between" style={{ height: 56, paddingHorizontal: 8 }}>
      {embedded ? <View style={box} /> : <PressableScale haptic="tap" onPress={() => { safeBack(); }} accessibilityRole="button" accessibilityLabel={t('personDetail.back')} style={box}>
        <SfIcon name="chevron.left" size={21} color={c.primaryBlue} />
      </PressableScale>}
      {onMore ? (
        <PressableScale haptic="tap" onPress={onMore} accessibilityRole="button" accessibilityLabel={t('personDetail.more')} style={box}>
          <SfIcon name="ellipsis" size={20} color={c.primaryBlue} />
        </PressableScale>
      ) : null}
    </View>
  );
}

/** The 20pt column everything on the screen sits in. */
/** Each part of the person settles in after the one above it. */
export function PersonHeader({ children }: { readonly children: ReactNode }): ReactNode {
  const reduceMotion = useReducedMotion();
  return (
    <View style={{ width: '100%', maxWidth: ContentWidth.form, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 8, gap: 16 }}>
      {Children.toArray(children).map((child, index) => (
        <Animated.View key={index} entering={fadeUpIn(index, reduceMotion)}>{child}</Animated.View>
      ))}
    </View>
  );
}

export function PersonIdentity({ avatar, name, lines }: { readonly avatar: ReactNode; readonly name: string; readonly lines: readonly string[] }): ReactNode {
  return (
    <View className="flex-row items-center" style={{ gap: 18 }}>
      {avatar}
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText variant="headlineLarge" accessibilityRole="header" numberOfLines={2} style={{ fontSize: 28 }}>{name}</ThemedText>
        {lines.map((line) => <ThemedText key={line} variant="bodyMedium" tone="secondary" numberOfLines={1}>{line}</ThemedText>)}
      </View>
    </View>
  );
}

export function PersonSection({ title, children }: { readonly title: string; readonly children: ReactNode }): ReactNode {
  return (
    <View style={{ gap: 10, paddingTop: 10 }}>
      <ThemedText variant="titleLarge" accessibilityRole="header">{title}</ThemedText>
      <View>{children}</View>
    </View>
  );
}

export function PersonLinkRows({ links }: { readonly links: readonly ProfileLink[] }): ReactNode {
  const c = useThemeColors();
  const openLink = useOpenLink();
  return links.map((link, index) => {
    const row = linkRowText(link);
    return (
      <PressableScale
        key={`${String(index)}-${link.url}`}
        haptic="tap"
        onPress={() => { openLink(link); }}
        accessibilityRole="link"
        accessibilityLabel={[row.title, row.value].filter(Boolean).join(', ')}
        className="flex-row items-center"
        style={{ minHeight: 58, gap: 16, borderTopWidth: 1, borderTopColor: c.divider }}>
        <View style={{ width: 20, alignItems: 'center' }}><BrandIcon name={brandIconForHost(link.url)} size={18} color={c.text1} /></View>
        <ThemedText variant="bodyMedium" numberOfLines={1} style={{ flexShrink: 1, fontSize: 16, fontWeight: '500' }}>{row.title}</ThemedText>
        <ThemedText variant="bodySmall" tone="secondary" numberOfLines={1} ellipsizeMode="middle" style={{ flex: 1, textAlign: 'right', fontSize: 14 }}>
          {row.value ?? ''}
        </ThemedText>
      </PressableScale>
    );
  });
}
