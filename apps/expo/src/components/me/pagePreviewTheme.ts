/**
 * Verified Page preview theme — the `.pub` numbers from the creds-design mock
 * and the per-template colours of the creds.id web viewer, kept out of the
 * components so the editor sample and the visitor page can never drift apart.
 */
import { PagePalettes } from '@/constants/Colors';
import type { PageAppearance, PageBlock, PageBlockItem } from '@/page/pageDesign';
import { usePageFontFamily } from '@/page/pageFonts';
import {
  resolvePageFace,
  resolvePagePalette,
  type PagePalette as PagePaletteId,
  type ProfileRecord,
} from '@solidarity/shared';
import type { ViewStyle } from 'react-native';

export type PageLivePreviewVariant = 'editor' | 'public';

export type PreviewItem = Pick<PageBlockItem, 'id' | 'title' | 'url' | 'media' | 'price'>;

/** `.pub` metrics, and the same layout at embedded-editor density. */
export interface PreviewMetrics {
  readonly padTop: number;
  readonly padX: number;
  readonly padBottom: number;
  readonly avatar: number;
  readonly headerGap: number;
  readonly bioGap: number;
  readonly linkIcon: number;
  readonly cardPadV: number;
  readonly cardPadH: number;
  readonly cardGap: number;
  readonly sectionGap: number;
  readonly footerGap: number;
  readonly gridColumns: number;
}

export const PREVIEW_METRICS: Readonly<Record<PageLivePreviewVariant, PreviewMetrics>> = {
  public: {
    padTop: 52,
    padX: 24,
    padBottom: 40,
    avatar: 92,
    headerGap: 18,
    bioGap: 18,
    linkIcon: 44,
    cardPadV: 15,
    cardPadH: 16,
    cardGap: 12,
    sectionGap: 26,
    footerGap: 72,
    gridColumns: 3,
  },
  editor: {
    padTop: 24,
    padX: 16,
    padBottom: 18,
    avatar: 64,
    headerGap: 12,
    bioGap: 12,
    linkIcon: 36,
    cardPadV: 11,
    cardPadH: 12,
    cardGap: 9,
    sectionGap: 20,
    footerGap: 26,
    gridColumns: 3,
  },
};

/**
 * One appearance resolved to surfaces: the Page's palette (shared
 * `resolvePagePalette`, which maps old templates the same way creds.id does)
 * over `PagePalettes`. The legacy field names (`text`, `subtle`, `iconBg` …)
 * are kept for the row pieces.
 */
export interface PagePalette {
  /** Opaque ground stop(s); two or more draw a top-to-bottom gradient. */
  readonly stops: readonly string[];
  readonly locations: readonly number[];
  readonly text: string;
  readonly subtle: string;
  readonly subtleOpacity: number;
  /** The footer's quiet ink. */
  readonly quiet: string;
  readonly accent: string;
  readonly cardBg: string;
  readonly cardBorder: string;
  readonly cardRadius: number;
  readonly iconBg: string;
  readonly iconTint: string;
  readonly placeholder: string;
  readonly marker: string;
  readonly button: string;
  readonly buttonText: string;
  readonly onDark: boolean;
}

export function paletteOf(id: PagePaletteId): PagePalette {
  const base = PagePalettes[id];
  return {
    stops: base.stops,
    locations: base.locations,
    text: base.text1,
    subtle: base.text2,
    subtleOpacity: 1,
    quiet: base.text2,
    accent: base.accent,
    cardBg: base.card,
    cardBorder: base.line,
    cardRadius: base.cardRadius,
    iconBg: base.iconWell,
    iconTint: base.accent,
    placeholder: base.iconWell,
    marker: base.marker,
    button: base.button,
    buttonText: base.buttonText,
    onDark: base.onDark,
  };
}

export function paletteFor(appearance: PageAppearance): PagePalette {
  return paletteOf(resolvePagePalette(appearance));
}

/** The Page's font family once downloaded; the system font until then. */
export function usePageFont(appearance: Pick<PageAppearance, 'font'>): string | undefined {
  return usePageFontFamily(resolvePageFace(appearance.font));
}

/** `.link-card` / `.fe-card` / `.shop` share one bordered surface. */
export function previewCardStyle(palette: PagePalette, metrics: PreviewMetrics): ViewStyle {
  return {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: metrics.cardPadV,
    paddingHorizontal: metrics.cardPadH,
    borderWidth: 1,
    borderColor: palette.cardBorder,
    borderRadius: palette.cardRadius,
    backgroundColor: palette.cardBg,
  };
}

/** Items a block renders — `links` reads the record, every other block type
 *  carries its own signed items. */
export function blockItems(block: PageBlock, record: ProfileRecord): readonly PreviewItem[] {
  if (block.type !== 'links') return block.items;
  return record.links.map((link) => ({ id: link.url, title: link.label, url: link.url }));
}
