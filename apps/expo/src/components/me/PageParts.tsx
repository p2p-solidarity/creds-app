/**
 * The pieces a Page is drawn from (HANDOFF 2026-12 §2): cover, header, main
 * button, account rows, proofs. The owner's view, the editor and a saved
 * person's Page all use them, so the three cannot drift apart.
 *
 * Colours come from the Page's own palette, never the reader's app theme —
 * `PageThemeProvider` resolves them once per Page.
 */
import { Image } from 'expo-image';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { CredsMark } from '@/components/brand/CredsMark';
import { VerifiedArcs } from '@/components/brand/VerifiedArcs';
import { MarkerText } from '@/components/common/MarkerText';
import { PressableScale } from '@/components/common/PressableScale';
import { BrandIcon } from '@/components/icons/BrandIcon';
import { ThemedText } from '@/components/themed';
import { BrandColors, Colors } from '@/constants/Colors';
import { Radius } from '@/constants/radius';
import { translate, useTranslation } from '@/i18n';
import type { BrandIconName } from '@/components/icons/brandGlyphs';
import type { PageAppearance } from '@/page/pageDesign';
import { faceHasWeights } from '@/page/pageFonts';
import { brandIconForHost, hostnameOf, linkDisplay } from '@/profile/linkPresentation';
import { linkPresetForHostname } from '@/profile/linkUrl';
import { isRenderableLinkUrl, resolvePageFace, type PageCoverArt, type ProfileLink } from '@solidarity/shared';

import { paletteFor, usePageFont } from './pagePreviewTheme';

/** Built-in covers (creds-design uiux-2026-12 L03, X03, X18, L06) and where each is anchored. */
export const COVER_ART: Readonly<Record<PageCoverArt, { readonly source: number; readonly position: { readonly left: string; readonly top: string }; readonly dark?: true }>> = {
  platform: { source: require('../../../assets/covers/platform.jpg') as number, position: { left: '100%', top: '100%' } },
  ridge: { source: require('../../../assets/covers/ridge.jpg') as number, position: { left: '100%', top: '60%' } },
  garden: { source: require('../../../assets/covers/garden.jpg') as number, position: { left: '100%', top: '60%' } },
  island: { source: require('../../../assets/covers/island.jpg') as number, position: { left: '50%', top: '100%' }, dark: true },
};

export const PAGE_GUTTER = 20;
/** iPad: the Page is a column, its ground runs to the edges. */
export const PAGE_COLUMN = 600;
export const COVER_HEIGHT = 236;
const AVATAR = 92;
/** Where the avatar's top edge sits on a Page with the default cover. */
export const PAGE_AVATAR_TOP = COVER_HEIGHT - AVATAR / 2;

interface PageTheme {
  readonly ground: string;
  readonly ink: string;
  readonly subtle: string;
  readonly line: string;
  readonly marker: string;
  readonly onDark: boolean;
  /** `undefined` keeps each text variant's own family. */
  readonly fontFamily: string | undefined;
  /** Huninn, Iansui and Cactus have one weight: never fake bold on them. */
  readonly boldable: boolean;
  readonly button: string;
  readonly buttonText: string;
  readonly appearance: PageAppearance;
}

const PageThemeContext = createContext<PageTheme | null>(null);

/** `fontFamily` comes from `usePageFont`; without it the Page shows the system font. */
export function pageThemeOf(appearance: PageAppearance, fontFamily?: string): PageTheme {
  const palette = paletteFor(appearance);
  return {
    ground: palette.stops.length > 1 ? 'transparent' : palette.stops[0] ?? palette.cardBg,
    ink: palette.text,
    subtle: palette.subtle,
    line: palette.cardBorder,
    marker: palette.marker,
    onDark: palette.onDark,
    fontFamily,
    boldable: fontFamily === undefined || faceHasWeights(resolvePageFace(appearance.font)),
    button: palette.button,
    buttonText: palette.buttonText,
    appearance,
  };
}

export function PageThemeProvider({
  appearance,
  children,
}: {
  readonly appearance: PageAppearance;
  readonly children: ReactNode;
}): ReactNode {
  const fontFamily = usePageFont(appearance);
  const theme = useMemo(() => pageThemeOf(appearance, fontFamily), [appearance, fontFamily]);
  return <PageThemeContext.Provider value={theme}>{children}</PageThemeContext.Provider>;
}

/** The Page's chosen face for an item name; empty while the system font is in use. Single-weight faces are never drawn bold. */
export function pageFontStyle(theme: Pick<PageTheme, 'fontFamily' | 'boldable'>): { readonly fontFamily?: string; readonly fontWeight?: 'normal' } {
  if (theme.fontFamily === undefined) return {};
  return { fontFamily: theme.fontFamily, ...(theme.boldable ? {} : { fontWeight: 'normal' }) };
}

export function usePageTheme(): PageTheme {
  const theme = useContext(PageThemeContext);
  if (theme === null) throw new Error('usePageTheme outside PageThemeProvider');
  return theme;
}

/** A built-in illustration, or the plain marker colour. */
export function PageCover({ height = COVER_HEIGHT, children }: { readonly height?: number; readonly children?: ReactNode }): ReactNode {
  const { marker, appearance } = usePageTheme();
  const art = appearance.cover === undefined ? null : COVER_ART[appearance.cover.art];
  return (
    <View style={{ height, backgroundColor: marker, overflow: 'hidden' }}>
      {art !== null ? (
        <Image source={art.source} contentFit="cover" contentPosition={art.position} style={StyleSheet.absoluteFill} accessibilityIgnoresInvertColors />
      ) : null}
      {children}
    </View>
  );
}

/** Status-bar ink over the top of the Page: every palette's marker is light, only a night cover is dark. */
export function pageStatusBarStyle(appearance: Pick<PageAppearance, 'cover'>): 'light' | 'dark' {
  return appearance.cover !== undefined && COVER_ART[appearance.cover.art].dark === true ? 'light' : 'dark';
}

/** The optional main button under the bio. */
export function PageMainButton({ onPress }: { readonly onPress?: () => void }): ReactNode {
  const theme = usePageTheme();
  const button = theme.appearance.button;
  if (button === undefined) return null;
  const open = onPress ?? (() => { if (isRenderableLinkUrl(button.url)) void Linking.openURL(button.url); });
  return (
    <PressableScale
      haptic="tap"
      onPress={open}
      accessibilityRole="link"
      accessibilityLabel={button.title}
      style={{ minHeight: 48, borderRadius: Radius.button, backgroundColor: theme.button, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 }}>
      <ThemedText
        variant="titleMedium"
        numberOfLines={1}
        style={{ color: theme.buttonText, ...(theme.fontFamily === undefined ? {} : { fontFamily: theme.fontFamily, fontWeight: theme.boldable ? '600' : 'normal' }) }}>
        {button.title}
      </ThemedText>
    </PressableScale>
  );
}

/** Avatar over the cover's edge, address and its actions, name on the marker, bio. */
export function PageIdentity({
  avatar,
  name,
  bio,
  address,
  addressActions,
  nameAction,
}: {
  /** A 92pt disc. */
  readonly avatar: ReactNode;
  readonly name: string;
  readonly bio: string;
  readonly address: string | null;
  readonly addressActions?: ReactNode;
  readonly nameAction?: ReactNode;
}): ReactNode {
  const { t } = useTranslation();
  const theme = usePageTheme();
  const font = theme.fontFamily === undefined ? {} : { fontFamily: theme.fontFamily, ...(theme.boldable ? {} : { fontWeight: 'normal' as const }) };
  const square = theme.appearance.avatarShape === 'square';
  return (
    <View style={{ marginTop: -AVATAR / 2, gap: 12 }}>
      <View className="flex-row items-end justify-between" style={{ gap: 12 }}>
        <View
          style={{
            marginLeft: -4,
            borderRadius: square ? Radius.button : Radius.pill,
            borderWidth: 4,
            borderColor: theme.ground,
          }}>
          {avatar}
        </View>
        <View className="flex-row items-center" style={{ flexShrink: 1, height: 44, marginRight: addressActions ? -12 : 0 }}>
          {address !== null ? (
            <ThemedText variant="bodySmall" numberOfLines={1} ellipsizeMode="middle" style={{ flexShrink: 1, fontSize: 14, color: theme.subtle }}>
              {address}
            </ThemedText>
          ) : null}
          {addressActions}
        </View>
      </View>
      <View className="flex-row items-center justify-between">
        <View style={{ flexShrink: 1 }}>
          <MarkerText marker={theme.marker} variant="headlineLarge" header numberOfLines={2} style={{ fontSize: 30, ...font }}>
            {name.trim().length > 0 ? name : t('mePage.unnamed')}
          </MarkerText>
        </View>
        {nameAction}
      </View>
      {bio.trim().length > 0 ? (
        <ThemedText variant="bodyLarge" style={{ fontSize: 16, lineHeight: 26, color: theme.ink, ...font }}>{bio}</ThemedText>
      ) : null}
    </View>
  );
}

export function PageSectionHeading({
  title,
  verified = 0,
  note,
}: {
  readonly title: string;
  readonly verified?: number;
  /** Quiet words on the right when there is no verified count. */
  readonly note?: string;
}): ReactNode {
  const { t } = useTranslation();
  const theme = usePageTheme();
  return (
    <View className="flex-row items-center justify-between" style={{ minHeight: 28 }}>
      <ThemedText
        variant="titleLarge"
        accessibilityRole="header"
        style={{ color: theme.ink, ...(theme.fontFamily === undefined ? {} : { fontFamily: theme.fontFamily, ...(theme.boldable ? {} : { fontWeight: 'normal' as const }) }) }}>
        {title}
      </ThemedText>
      {verified > 0 ? (
        <View className="flex-row items-center" style={{ gap: 7 }}>
          <CredsMark size={17} ink={theme.ink} accent={theme.onDark ? Colors.logoAccentDark : Colors.primaryMauve} />
          <ThemedText variant="bodySmall" style={{ fontSize: 14, color: theme.ink, fontWeight: '500' }}>
            {t('mePage.verifiedCount', { count: verified })}
          </ThemedText>
        </View>
      ) : note !== undefined ? (
        <ThemedText variant="bodySmall" style={{ fontSize: 14, color: theme.subtle }}>{note}</ThemedText>
      ) : null}
    </View>
  );
}

export interface LinkRowText {
  readonly title: string;
  /** The handle or address; null when the title already says it. */
  readonly value: string | null;
}

/** The owner's label names the row; the address beside it always shows where it
 *  really goes, so a label can never pass for a platform it does not point at. */
export function linkRowText(link: ProfileLink): LinkRowText {
  const value = linkDisplay(link.label, link.url).text;
  const label = link.label.trim();
  // Named from the host, so it cannot claim a platform the link does not open.
  const preset = linkPresetForHostname(hostnameOf(link.url));
  if (preset !== null && label.length === 0) return { title: translate(`profileLink.preset.${preset}`), value };
  if (label.length === 0 || label === link.url.trim() || label === value) return { title: hostnameOf(link.url).replace(/^www\./u, ''), value: value === hostnameOf(link.url) ? null : value };
  return { title: label, value };
}

/** 40pt slot: the platform glyph, on a marker disc inside two arcs once verified. */
export function PageLinkMark({ link, verified, size = 40 }: { readonly link: ProfileLink; readonly verified: boolean; readonly size?: number }): ReactNode {
  const theme = usePageTheme();
  const name = brandIconForHost(link.url);
  const glyph = <BrandIcon name={name} size={size * 0.45} color={pageIconColor(name, theme, verified)} />;
  if (!verified) return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>{glyph}</View>;
  return (
    <VerifiedArcs size={size} ink={theme.ink} accent={theme.onDark ? Colors.logoAccentDark : Colors.primaryMauve}>
      <View
        style={{
          width: size * 0.75,
          height: size * 0.75,
          borderRadius: Radius.pill,
          backgroundColor: theme.marker,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {glyph}
      </View>
    </VerifiedArcs>
  );
}

const NEAR_BLACK: ReadonlySet<string> = new Set([BrandColors.x.bg, BrandColors.github.bg]);

/**
 * One setting for the whole Page (`icons`): brand colours by default, or the
 * Page's ink. A near-black mark keeps the ink where black would vanish.
 */
export function pageIconColor(name: BrandIconName, theme: Pick<PageTheme, 'ink' | 'onDark' | 'appearance'>, verified: boolean): string {
  const ink = verified ? Colors.markerInk : theme.ink;
  if (theme.appearance.icons === 'mono' || !(name in BrandColors)) return ink;
  const brand = BrandColors[name as keyof typeof BrandColors];
  if (typeof brand === 'string') return ink;
  return NEAR_BLACK.has(brand.bg) && theme.onDark && !verified ? ink : brand.bg;
}

export function PageLinkText({ row }: { readonly row: LinkRowText }): ReactNode {
  const theme = usePageTheme();
  return (
    <>
      <ThemedText variant="bodyMedium" numberOfLines={1} style={{ flexShrink: 1, fontSize: 16, color: theme.ink, fontWeight: '500', ...pageFontStyle(theme) }}>
        {row.title}
      </ThemedText>
      <ThemedText
        variant="bodySmall"
        numberOfLines={1}
        ellipsizeMode="middle"
        style={{ flex: 1, minWidth: 60, textAlign: 'right', fontSize: 14, color: theme.subtle }}>
        {row.value ?? ''}
      </ThemedText>
    </>
  );
}

/** One account line of a Page someone is looking at. */
export function PageLinkRow({
  link,
  verified,
  onPress,
}: {
  readonly link: ProfileLink;
  readonly verified: boolean;
  readonly onPress: () => void;
}): ReactNode {
  const { t } = useTranslation();
  const theme = usePageTheme();
  const row = linkRowText(link);
  return (
    <PressableScale
      haptic="tap"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[row.title, row.value, verified ? t('mePage.verified') : null].filter(Boolean).join(', ')}
      style={{ minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: theme.line }}>
      <PageLinkMark link={link} verified={verified} />
      <PageLinkText row={row} />
    </PressableScale>
  );
}

export function PageBrandFooter(): ReactNode {
  const theme = usePageTheme();
  return (
    <View className="flex-row items-center justify-center" style={{ gap: 6, paddingVertical: 12 }}>
      <CredsMark size={18} ink={theme.ink} accent={theme.onDark ? Colors.logoAccentDark : Colors.primaryMauve} />
      <ThemedText variant="titleMedium" style={{ color: theme.ink }}>creds.id</ThemedText>
    </View>
  );
}

/** Centres a Page's content on iPad and pads it to the 20pt gutter. */
export const pageColumn = StyleSheet.create({
  column: { width: '100%', maxWidth: PAGE_COLUMN, alignSelf: 'center', paddingHorizontal: PAGE_GUTTER, gap: 28 },
}).column;
