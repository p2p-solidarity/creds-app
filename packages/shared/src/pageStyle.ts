/**
 * Page style for the 2026-12 redesign: six palettes and six fonts, resolved the
 * same way by the App and creds.id from both old and new signed Pages.
 *
 * New appearance keys are written only when they say something the old keys
 * cannot, so a Page that never uses a new option signs byte-identical to one
 * made before 3.6.0 and older Apps (whose schema is strict) still read it.
 * Plan: airmeishi `docs/ref/18-plan-page-format-2026-12.md`.
 */
import type { PublicPageAppearance } from './profile';

export const PAGE_PALETTES = ['pink', 'blue', 'butter', 'sky', 'night', 'white'] as const;
export type PagePalette = (typeof PAGE_PALETTES)[number];

export const PAGE_TEMPLATES = ['cream', 'ink', 'journal', 'gradient', 'night', 'mint', 'sun', 'minimal'] as const;
export type PageTemplate = (typeof PAGE_TEMPLATES)[number];

export const PAGE_BACKGROUNDS = ['cream', 'white', 'mint', 'rose', 'ink'] as const;
export type PageBackground = (typeof PAGE_BACKGROUNDS)[number];

/** Signed `font` values: the five pre-3.6.0 ones stay valid forever. */
export const PAGE_FONT_VALUES = ['sans', 'serif', 'rounded', 'mincho', 'mono', 'kai', 'heavy', 'classic'] as const;
export type PageFontValue = (typeof PAGE_FONT_VALUES)[number];

/** The six fonts a Page can show. */
export const PAGE_FACES = ['sans', 'serif', 'rounded', 'kai', 'heavy', 'classic'] as const;
export type PageFace = (typeof PAGE_FACES)[number];
export const PRO_PAGE_FACES: readonly PageFace[] = ['heavy', 'classic'];

/** Built-in cover illustrations (creds-design L03, X03, X18, L06). */
export const PAGE_COVER_ART = ['platform', 'ridge', 'garden', 'island'] as const;
export type PageCoverArt = (typeof PAGE_COVER_ART)[number];

export const MAX_PAGE_BUTTON_TITLE_LENGTH = 40;

/** Old template → palette (Kidney, 2026-12-23). */
export const TEMPLATE_PALETTE: Readonly<Record<PageTemplate, PagePalette>> = {
  cream: 'butter',
  journal: 'butter',
  sun: 'butter',
  ink: 'night',
  night: 'night',
  gradient: 'sky',
  mint: 'blue',
  minimal: 'white',
};

/** The background each template already stands on; anything else was an override. */
export const TEMPLATE_NATIVE_BACKGROUND: Readonly<Record<PageTemplate, PageBackground>> = {
  cream: 'cream',
  ink: 'ink',
  journal: 'cream',
  gradient: 'cream',
  night: 'ink',
  mint: 'mint',
  sun: 'cream',
  minimal: 'white',
};

const BACKGROUND_PALETTE: Readonly<Record<PageBackground, PagePalette>> = {
  cream: 'butter',
  white: 'white',
  mint: 'blue',
  rose: 'pink',
  ink: 'night',
};

/** What a palette writes into the old keys, so `palette` is needed only where they fall short. */
const PALETTE_TEMPLATE: Readonly<Record<PagePalette, PageTemplate>> = {
  pink: 'cream',
  blue: 'mint',
  butter: 'cream',
  sky: 'gradient',
  night: 'night',
  white: 'minimal',
};

/** One representative colour per palette, for mapping an old custom background. */
const PALETTE_SAMPLE: Readonly<Record<PagePalette, readonly [number, number, number]>> = {
  pink: [0xf4, 0xcc, 0xe2],
  blue: [0xcc, 0xd3, 0xf4],
  butter: [0xf2, 0xe1, 0xa6],
  sky: [0xff, 0xea, 0xdb],
  night: [0x13, 0x12, 0x22],
  white: [0xff, 0xff, 0xff],
};

const FONT_FACE: Readonly<Record<PageFontValue, PageFace>> = {
  sans: 'sans',
  mono: 'sans',
  serif: 'serif',
  mincho: 'serif',
  rounded: 'rounded',
  kai: 'kai',
  heavy: 'heavy',
  classic: 'classic',
};

type StyleKeys = Pick<PublicPageAppearance, 'template' | 'background' | 'customBackground' | 'palette'>;

export function nearestPalette(hex: string): PagePalette {
  const value = hex.replace('#', '');
  const rgb = [0, 2, 4].map((i) => Number.parseInt(value.slice(i, i + 2), 16));
  let best: PagePalette = 'butter';
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const palette of PAGE_PALETTES) {
    const sample = PALETTE_SAMPLE[palette];
    const distance = rgb.reduce((sum, channel, i) => sum + (channel - (sample[i] ?? 0)) ** 2, 0);
    if (distance < bestDistance) {
      best = palette;
      bestDistance = distance;
    }
  }
  return best;
}

function paletteFromOldKeys(appearance: Omit<StyleKeys, 'palette'>): PagePalette {
  if (appearance.customBackground) return nearestPalette(appearance.customBackground);
  if (appearance.background !== TEMPLATE_NATIVE_BACKGROUND[appearance.template]) {
    return BACKGROUND_PALETTE[appearance.background];
  }
  return TEMPLATE_PALETTE[appearance.template];
}

export function resolvePagePalette(appearance: StyleKeys): PagePalette {
  return appearance.palette ?? paletteFromOldKeys(appearance);
}

export function resolvePageFace(font: PageFontValue): PageFace {
  return FONT_FACE[font];
}

/**
 * Pick a palette: the old keys move to the palette's own template so older
 * readers get something close, and `palette` is kept only when they cannot
 * say it (Pink).
 */
export function withPagePalette<A extends StyleKeys>(appearance: A, palette: PagePalette): A {
  if (resolvePagePalette(appearance) === palette) return appearance;
  const template = PALETTE_TEMPLATE[palette];
  const oldKeys = { template, background: TEMPLATE_NATIVE_BACKGROUND[template], customBackground: null };
  const { palette: _dropped, ...rest } = appearance;
  const next = { ...rest, ...oldKeys } as A;
  return paletteFromOldKeys(oldKeys) === palette ? next : { ...next, palette };
}

/** Pick a font: an old value that already shows this face is kept, so nothing changes on the wire. */
export function withPageFace<A extends Pick<PublicPageAppearance, 'font'>>(appearance: A, face: PageFace): A {
  return resolvePageFace(appearance.font) === face ? appearance : { ...appearance, font: face };
}
