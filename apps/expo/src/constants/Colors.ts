/**
 * Solidarity brand palette — single source of truth for hex literals.
 * Token names are historical (some predate the creds.id palette).
 *
 * Dark-mode awareness lives at this layer so every consumer of
 * `Colors.text1`, `Colors.pageBg`, etc. *automatically* picks up the dark
 * variant when the user is in dark mode — without each call site having
 * to wire `useThemeColors()`. The `Colors` export is a Proxy: reading
 * `Colors.text1` consults the current `Appearance.getColorScheme()` and
 * returns `RAW.text1Dark` when the scheme is dark and that override
 * exists; otherwise it falls back to the light token.
 *
 * Why a Proxy (and not just a getter object)?
 *   - Static `const` objects freeze a single value at module-load, so
 *     `style={{ color: Colors.text1 }}` would burn in the boot-time
 *     scheme and never flip.
 *   - A Proxy re-evaluates on every read. NativeWind's StyleSheet
 *     re-compilation already triggers a re-render of every styled
 *     component when `Appearance.setColorScheme(...)` fires, so inline
 *     reads land on the new value the next paint.
 *
 * For React-aware reads (when you need a `useMemo` dep that changes on
 * scheme flips), prefer `useThemeColors()` — it subscribes via
 * `useColorScheme()` and returns a frozen snapshot for the current pass.
 */
import { Appearance } from 'react-native';

const RAW = {
  /** creds.id `--shadow-*` (airmeishi-web theme.css) as RN `boxShadow` strings — read through
   *  `shadow()` in `radius.ts`, never inline. Avatar well, lifted card, sheet. */
  shadowAvatar: '0 2px 12px rgba(38, 34, 28, 0.12)',
  shadowAvatarDark: '0 2px 12px rgba(0, 0, 0, 0.5)',
  shadowLift: '0 10px 24px -16px rgba(38, 34, 28, 0.35)',
  shadowLiftDark: '0 10px 24px -16px rgba(0, 0, 0, 0.6)',
  shadowSheet: '0 30px 70px -30px rgba(38, 34, 28, 0.5)',
  shadowSheetDark: '0 30px 70px -35px rgba(0, 0, 0, 0.75)',
  /** Launch splash ground — the native splash's colour (app.json), cream by day, night by dark. */
  splashBg: '#FCF8F0',
  splashBgDark: '#131222',
  /** The creds.id logo's two inks (airmeishi-web Logo.tsx): letters + first ring, and the
   *  second ring + the two dots. */
  logoInk: '#2F2F30',
  logoInkDark: '#FCF8F0',
  logoAccent: '#83537D',
  logoAccentDark: '#BF80A7',

  /** Page background. The dark text token is one step off this cream on purpose:
   *  `resolveThemeColor` maps by value, so two roles must never share a hex. */
  pageBg: '#FCF8F0',
  pageBgDark: '#131222',

  /** Input and raised surface. */
  cardBg: '#FFFFFF',
  cardBgDark: '#1E1C31',

  /** Search field and quiet fill. */
  searchBg: '#F1EADB',
  searchBgDark: '#24223A',

  /** 1-pt divider line. */
  divider: '#E3DCCB',
  dividerDark: '#34324A',

  /** Primary text. */
  text1: '#2F2F30',
  text1Dark: '#FCF8F1',
  /** Secondary text. */
  text2: '#6B6967',
  text2Dark: '#B4B0C2',
  /** Same ink as `text2`: the 2026-12 look has one quiet text colour. */
  text3: '#6B6967',
  text3Dark: '#B4B0C2',

  /** Pill / chip background. */
  pillBg: '#F1EADB',
  pillBgDark: '#24223A',
  /** Pill / chip border. */
  pillBorder: '#E3DCCB',
  pillBorderDark: '#34324A',

  /** Featured / hero card surface — #f3ebdd / #83537d. */
  featuredCardBg: '#F3EBDD',
  featuredCardBgDark: '#83537D',

  /** Warm cream for avatar circles / chip surface backings — Figma. */
  warmCream: '#F3EBDD',

  /** Chip surface. */
  chipSurface: '#F1EADB',
  chipSurfaceDark: '#24223A',

  /** Muted row container. */
  mutedSurface: '#F1EADB',
  mutedSurfaceDark: '#24223A',

  /** Capsule surface. */
  pillSurface: '#F1EADB',
  pillSurfaceDark: '#24223A',

  /** Outgoing chat bubble — #BF80A7 / #83537D. */
  bubbleOutgoing: '#BF80A7',
  bubbleOutgoingDark: '#83537D',

  /** Incoming chat bubble — #F3EBDD / #7A6F5C. */
  bubbleIncoming: '#F3EBDD',
  bubbleIncomingDark: '#7A6F5C',
  /** Text on the incoming chat bubble — ink in light, white in dark. */
  bubbleIncomingText: '#2F2F30',
  bubbleIncomingTextDark: '#FFFFFF',

  /** Hero card gradient stops (Figma 766:5241 — 17.3°, mauve→peach). */
  heroGradientStart: '#E9E3ED',
  heroGradientStartDark: 'rgba(233,227,237,0.30)',
  heroGradientEnd: '#F3DFDD',
  heroGradientEndDark: 'rgba(243,223,221,0.30)',

  /** Avatar circle background (lavender cream in both modes). */
  gradientCream: '#F0EDF4',
  gradientCreamDark: '#141112',

  /** creds.id `--color-inverted` / `--color-on-inverted`: the `.btn` fill and
   *  label — ink on cream by day, cream with near-black type by night. */
  invertedButtonBg: '#2F2F30',
  invertedButtonBgDark: '#FCF8F1',
  invertedButtonText: '#FCF8F0',
  invertedButtonTextDark: '#131222',

  /** Accent rose — primary brand colour (Palette.purple #83537D mauve in dark). */
  accentRose: '#BF80A7',
  /**
   * Edges and text buttons: plum by day, cream by night (HANDOFF 2026-12
   * "Edge"). The name is historical; the brand has no blue.
   */
  primaryBlue: '#54043E',
  primaryBlueDark: '#FCF8F2',
  /** Brand mauve — secondary accent. */
  primaryMauve: '#83537D',
  /** Destructive red — Palette.red. */
  destructive: '#A83048',
  destructiveDark: '#F09AAA',
  /** Terminal green — success / verified. */
  terminalGreen: '#4CAF51',
  /** 16% green tint for "this is included / verified" fills. Same formula the
   *  creds-design mock uses for `--terminalGreenBg`; pair it with
   *  `terminalGreenText`, which is the contrast-safe foreground. */
  terminalGreenBg: 'rgba(76,175,81,0.16)',
  /** 40% green ring around the tinted seal (creds.id `.seal-ok`). */
  terminalGreenBorder: 'rgba(76,175,81,0.40)',
  /** Feature accent purple. */
  featureAccent: '#5856D6',

  /** Per-animal card gradient accents. */
  cardDog: '#FFD54F',
  cardHorse: '#5C6BC0',
  cardPig: '#F06292',
  cardSheep: '#66BB6A',
  cardDove: '#26C6DA',

  /** Decorative — dusty mauve overlay. Mirrors Swift Color.Theme.dustyMauve #A6678D. */
  dustyMauve: '#A6678D',
  /** Decorative — peach centre for blobs / radial gradients. */
  blobCenter: '#FFE4D6',
  blobCenterDark: '#2A1F26',

  /** Radar pulse rings. */
  radarRing: 'rgba(191,128,167,0.3)',
  radarGlow: 'rgba(191,128,167,0.15)',

  /** Warning amber — `Color.Theme.warning` (orange in Swift). */
  warning: '#FF9500',

  /** creds v3 derived accessibility layer — text/glyph foregrounds that must
   * hit WCAG 4.5:1 on the light surfaces (`pageBg` / `cardBg` / 16% tints).
   * Values from creds-design port spec §3.2 (+§10.5 M2 for dark destructive).
   * Fill/tint backgrounds keep the native tokens above; ONLY the foreground
   * text/icon uses these. */
  terminalGreenText: '#2F6B45',
  terminalGreenTextDark: '#4CAF51',
  warningText: '#8A5000',
  warningTextDark: '#FF9500',
  destructiveText: '#A83048',
  destructiveTextDark: '#F09AAA',
  accentRoseText: '#AA568A',
  accentRoseTextDark: '#BF80A7',
  /** Same as text3 since text3 itself took creds.id's accessible value. */
  text3Strong: '#6B6967',
  text3StrongDark: '#B4B0C2',

  /** Public Page template palette. These are separate from the app theme:
   * choosing a visitor-facing template must never replace the owner's app UI. */
  pageMint: '#E9F6EF',
  pageRose: '#F6EAEA',
  pageInk: '#26221C',
  pageNight: '#0F1420',
  pageLightText: '#F5F0E4',
  pageGradientStart: '#6E3D5F',
  pageGradientEnd: '#E7A17A',
  pageSunStart: '#FFE9C7',
  pageSunEnd: '#FFD3A0',
  pagePreviewGlass: 'rgba(255,255,255,0.42)',
  pagePreviewBorder: 'rgba(255,255,255,0.58)',

  /** Marker colours: only behind a name, the current tab or a selected option,
   *  one per screen, with `markerInk` on top in either theme. */
  markerPink: '#F4CCE2',
  /** Passport illustration and the light ground behind it (handoff §12). Fixed
   *  in both themes; each is one step off a themed hex on purpose. */
  artInk: '#54043D',
  artCover: '#83537E',
  artPage: '#FAF5EE',
  artFold: '#EFE4EE',
  artRule: '#D9C6D6',
  artWave: '#F2E1A7',
  artPhone: '#CCD3F5',
  artStroke: '#2F2F32',
  artGlowCore: '#FFEADB',
  artGlowMid: '#D4BDE7',
  artGlowEdge: '#FFF8E6',
  markerBlue: '#CCD3F4',
  markerButter: '#F2E1A6',
  markerGray: '#E0E0E0',
  markerInk: '#2F2F31',

  /** Floating tab bar where the system glass is missing: fill over a blur, a
   *  near-solid fill without one, and the hairline around it. */
  tabGlass: 'rgba(255,255,255,0.50)',
  tabGlassDark: 'rgba(52,48,82,0.66)',
  tabSolid: 'rgba(255,253,249,0.96)',
  tabSolidDark: 'rgba(36,34,58,0.97)',
  tabEdge: 'rgba(47,47,48,0.10)',
  tabEdgeDark: 'rgba(252,248,240,0.18)',
  shadowTab: '0 8px 24px rgba(47, 47, 48, 0.14)',
  shadowTabDark: '0 8px 24px rgba(0, 0, 0, 0.45)',

  /** Grounds that belong to a drawing, so they ignore dark mode: the empty Page's
   *  sky and the published screen's gradient. */
  sceneGround: '#FCF1E4',
  sceneGroundClear: 'rgba(252, 241, 228, 0)',
  publishedSkyTop: '#FCF1E4',
  publishedSkyMid: '#CDB9EE',
  publishedSkyEnd: '#FBF0DC',

  /** Overlay backdrop for popups — `Color.Theme.overlayBg`. */
  overlayBg: 'rgba(47,47,48,0.45)',
  overlayBgDark: 'rgba(0,0,0,0.65)',

  /** Popup surface — `Color.Theme.popupSurface`. */
  popupSurface: '#FCF8F0',
  popupSurfaceDark: '#1E1C31',

  /** Adaptive card surface — `Color.Theme.cardSurface(for:)`. */
  cardSurface: 'rgba(255,255,255,0.85)',
  cardSurfaceDark: 'rgba(255,255,255,0.05)',

  /** Adaptive card border — `Color.Theme.cardBorder(for:)`. */
  cardBorder: 'rgba(200,184,200,0.6)',
  cardBorderDark: 'rgba(255,255,255,0.10)',

  /** Dim mask painted around a camera-scan window. No dark variant — always over a dark feed. */
  scanDim: 'rgba(0,0,0,0.55)',
  /** Shutter-flash overlay for the screenshot-style capture animation. */
  scanFlash: 'rgba(255,255,255,0.55)',
} as const;

/**
 * Fixed light palette for the visitor-facing Verified Page.
 *
 * A Page's colours are the TEMPLATE ITS OWNER CHOSE, not the reader's app
 * theme — so unlike every other surface these must NOT follow `Appearance`.
 * The creds-design mock resets exactly these tokens back to light inside
 * `#pubFrame` for the same reason ("app 的深淺是你的閱讀偏好，公開頁的深淺
 * 是你替訪客選的模板，兩件事不能混").
 */
export const PageTemplateColors = {
  cardBg: RAW.cardBg,
  divider: RAW.divider,
  searchBg: RAW.searchBg,
  text1: RAW.text1,
  text2: RAW.text2,
  primaryBlue: RAW.primaryBlue,
  warmCream: RAW.warmCream,
  invertedButtonBg: RAW.invertedButtonBg,
  invertedButtonText: RAW.invertedButtonText,
  heroGradientStart: RAW.heroGradientStart,
  heroGradientEnd: RAW.heroGradientEnd,
  pageMint: RAW.pageMint,
  pageRose: RAW.pageRose,
  pageInk: RAW.pageInk,
  pageNight: RAW.pageNight,
  pageLightText: RAW.pageLightText,
  pageGradientStart: RAW.pageGradientStart,
  pageGradientEnd: RAW.pageGradientEnd,
  pageSunStart: RAW.pageSunStart,
  pageSunEnd: RAW.pageSunEnd,
  pagePreviewGlass: RAW.pagePreviewGlass,
  pagePreviewBorder: RAW.pagePreviewBorder,
} as const;

/**
 * Platform colours for the round brand badges in the add sheet (Linktree's
 * "Suggested" list). `bg` fills the circle, `fg` is the glyph on it; a brand
 * whose mark is a gradient carries its `stops` too. Brand colours are the
 * platforms' own, so like the Page palette they do NOT follow `Appearance`.
 */
export const BrandColors = {
  instagram: { bg: '#E1306C', fg: '#FFFFFF', stops: ['#FEDA75', '#FA7E1E', '#D62976', '#962FBF', '#4F5BD5'] },
  x: { bg: '#000000', fg: '#FFFFFF' },
  threads: { bg: '#000000', fg: '#FFFFFF' },
  tiktok: { bg: '#000000', fg: '#FFFFFF' },
  youtube: { bg: '#FF0033', fg: '#FFFFFF' },
  spotify: { bg: '#1ED760', fg: '#000000' },
  github: { bg: '#181717', fg: '#FFFFFF' },
  linkedin: { bg: '#0A66C2', fg: '#FFFFFF' },
  telegram: { bg: '#26A5E4', fg: '#FFFFFF' },
  facebook: { bg: '#1877F2', fg: '#FFFFFF' },
  bluesky: { bg: '#1185FE', fg: '#FFFFFF' },
  line: { bg: '#06C755', fg: '#FFFFFF' },
  discord: { bg: '#5865F2', fg: '#FFFFFF' },
  whatsapp: { bg: '#25D366', fg: '#FFFFFF' },
  substack: { bg: '#FF6719', fg: '#FFFFFF' },
  twitch: { bg: '#9146FF', fg: '#FFFFFF' },
  reddit: { bg: '#FF4500', fg: '#FFFFFF' },
  medium: { bg: '#000000', fg: '#FFFFFF' },
  pinterest: { bg: '#E60023', fg: '#FFFFFF' },
  mastodon: { bg: '#6364FF', fg: '#FFFFFF' },
  farcaster: { bg: '#855DCD', fg: '#FFFFFF' },
  linktree: { bg: '#43E55E', fg: '#000000' },
  /** A plain website / any link: the creds.id plum. */
  web: { bg: '#83537D', fg: '#FFFFFF' },
  maps: { bg: '#34A853', fg: '#FFFFFF' },
  form: { bg: '#7A5AF8', fg: '#FFFFFF' },
  /** A brand mark that is black on its own ground needs an edge on a dark sheet. */
  edgeOnDark: 'rgba(255,255,255,0.18)',
} as const;

/**
 * The visitor page's per-template surfaces — airmeishi-web
 * `src/page/pageAppearance.ts` `TEMPLATE_PALETTE` / `BACKGROUND_GROUND`,
 * transcribed 1:1 so the app preview paints what creds.id paints. Change both
 * together. Like `PageTemplateColors` these never follow `Appearance`.
 */
export const PagePalettes = {
  cream: {
    stops: ['#FBF9F2'], card: '#FFFFFF', iconWell: '#EEEEEE', border: '#D1D1D1',
    text1: '#2F2F30', text2: '#5F5E67', text3: '#6E6B7B', accent: '#83537D', cardRadius: 12, onDark: false,
  },
  ink: {
    stops: ['#26221C'], card: '#322D26', iconWell: '#3C362E', border: '#453F35',
    text1: '#F5F0E4', text2: '#A79F8F', text3: '#A79F8F', accent: '#BF80A7', cardRadius: 12, onDark: true,
  },
  journal: {
    stops: ['#F3EDDD'], card: '#FFFFFF', iconWell: '#EEEEEE', border: '#D1D1D1',
    text1: '#2F2F30', text2: '#5F5E67', text3: '#6B6877', accent: '#83537D', cardRadius: 12, onDark: false,
  },
  gradient: {
    stops: ['#6E3D5F', '#B4628F', '#E7A17A'],
    card: 'rgba(46,25,40,0.55)', iconWell: 'rgba(46,25,40,0.40)', border: 'rgba(255,255,255,0.24)',
    text1: '#FFFFFF', text2: 'rgba(255,255,255,0.78)', text3: '#43414B', accent: '#FFFFFF', cardRadius: 20, onDark: true,
  },
  night: {
    stops: ['#0F1420'], card: '#171D2E', iconWell: '#1E2740', border: '#252D42',
    text1: '#E8EAF2', text2: '#7B85A3', text3: '#7B85A3', accent: '#4C7BF0', cardRadius: 16, onDark: true,
  },
  mint: {
    stops: ['#E9F6EF'], card: '#FFFFFF', iconWell: '#E3F1E9', border: '#CBE7D8',
    text1: '#2F2F30', text2: '#5F5E67', text3: '#6E6B7B', accent: '#83537D', cardRadius: 22, onDark: false,
  },
  sun: {
    stops: ['#FFE9C7', '#FFD3A0'], card: '#FFFDF8', iconWell: '#FDEFD8', border: '#F0C48C',
    text1: '#2F2F30', text2: '#5F5E67', text3: '#605D6B', accent: '#83537D', cardRadius: 22, onDark: false,
  },
  minimal: {
    stops: ['#FFFFFF'], card: '#FFFFFF', iconWell: '#F2F2F2', border: '#E6E6E6',
    text1: '#2F2F30', text2: '#5F5E67', text3: '#6E6B7B', accent: '#83537D', cardRadius: 8, onDark: false,
  },
} as const;

/** `BACKGROUND_GROUND` — the signed `background` field as grounds. */
export const PageBackgroundGrounds = {
  cream: '#F3EBDD', white: '#FFFFFF', mint: '#E9F6EF', rose: '#F6EAEA', ink: '#26221C',
} as const;

/** `.pub-avatar` ground (`--color-warm-cream` → `--color-gradient-cream`) and
 *  the dark media plate behind a player facade. */
export const PageChromeColors = {
  avatarStops: ['#F3EBDD', '#F0EDF4'],
  playerPlate: '#14161A',
  playerInk: '#FFFFFF',
  playerScrim: 'rgba(0,0,0,0.35)',
} as const;

/**
 * The metal card's own palette — a 1:1 port of the creds-design mock's
 * `.metal` faces (`#s-show`). Brushed steel is brushed steel in either theme,
 * so like `PageTemplateColors` these deliberately do NOT follow `Appearance`.
 *
 * `frontStops`/`backStops` are the mock's CSS gradient stops in order, with
 * `frontLocations`/`backLocations` carrying their percentages.
 */
export const CardMetalColors = {
  frontStops: ['#3A3F46', '#6E757E', '#9AA2AB', '#5C636C', '#40454C', '#7C838C', '#A8AFB8', '#565C64', '#383D44'],
  frontLocations: [0, 0.16, 0.27, 0.38, 0.52, 0.66, 0.74, 0.86, 1],
  backStops: ['#33383F', '#5A616A', '#868D96', '#4A5058', '#2E333A'],
  backLocations: [0, 0.3, 0.5, 0.72, 1],
  /** `.etch` — engraved text on steel. */
  etch: '#EDEFF2',
  /** `.etch`'s lower text-shadow; RN supports a single shadow, so this is it. */
  etchShadow: 'rgba(0,0,0,0.55)',
  /** `.metal .face` hairline. */
  faceBorder: 'rgba(255,255,255,0.28)',
  /** `.m-qr` plate and the ink of the code printed on it. */
  qrPlate: 'rgba(236,238,241,0.94)',
  qrInk: '#14161A',
} as const;

/**
 * Card finishes beyond steel (`CardMetalColors`): the other two metals and the
 * creds night sky, from the creds.id landing's blue-hour band (`.door-trust`:
 * `#2c2557 → #1c1741 → #13102e`, aurora fields, twinkling dots and sparks).
 * Like the steel card they ignore `Appearance`.
 */
export const CardFinishColors = {
  blackTitanium: {
    frontStops: ['#1B1D21', '#3B3E44', '#5A5E65', '#2C2F34', '#202226', '#44484E', '#62666D', '#2A2D31', '#17191C'],
    backStops: ['#1F2125', '#3A3D42', '#54585E', '#2E3135', '#18191C'],
    etch: '#DADDE2',
    etchShadow: 'rgba(0,0,0,0.7)',
    faceBorder: 'rgba(255,255,255,0.16)',
  },
  brass: {
    frontStops: ['#6B4F1D', '#A9853D', '#D9BC74', '#8E6C2C', '#73561F', '#B8954C', '#E6CD8A', '#94722F', '#5E4418'],
    backStops: ['#6A4E1C', '#9C7A35', '#C9AA62', '#82632A', '#563E15'],
    etch: '#FFF6DC',
    etchShadow: 'rgba(58,38,4,0.6)',
    faceBorder: 'rgba(255,240,200,0.32)',
  },
  creds: {
    sky: ['#2C2557', '#1C1741', '#13102E'],
    skyLocations: [0, 0.55, 1],
    /** `.door-aurora-a/b/c` in the dark theme, a little stronger on a small face. */
    auroraA: '#963C8C',
    auroraB: '#4048B0',
    auroraC: '#FAE2A0',
    star: '#FFFFFF',
    spark: '#FFF6D8',
    ink: '#FCF8F0',
    inkShadow: 'rgba(5,6,26,0.6)',
    faceBorder: 'rgba(255,255,255,0.18)',
  },
} as const;

type RawKey = keyof typeof RAW;

type ThemeScheme = 'light' | 'dark';

const ADAPTIVE_FOREGROUND_KEYS = [
  'text1',
  'text2',
  'text3',
  'pageBg',
  'cardBg',
  'invertedButtonBg',
  'invertedButtonText',
  'primaryBlue',
] as const satisfies readonly RawKey[];

/**
 * Re-resolve a colour that was read before an Appearance change.
 *
 * NativeWind updates its CSS variables without forcing every parent React
 * component to render again. An inline prop such as `color={Colors.text1}`
 * can therefore still hold the old theme's literal. Theme-aware primitives
 * use this helper to translate either side of an adaptive token pair into the
 * value for the current render. The list is deliberately limited to colours
 * used as interactive foregrounds: some surface and accent tokens share an
 * identical hex, so treating every palette value as interchangeable would
 * make the mapping ambiguous.
 */
export function resolveThemeColor(value: string, scheme: ThemeScheme): string {
  for (const key of ADAPTIVE_FOREGROUND_KEYS) {
    const darkKey = `${key}Dark` as RawKey;
    const lightValue = RAW[key];
    const darkValue = RAW[darkKey];
    if (value === lightValue || value === darkValue) {
      return scheme === 'dark' ? darkValue : lightValue;
    }
  }
  return value;
}

function pick(key: string): string | undefined {
  if (!(key in RAW)) return undefined;
  const scheme = Appearance.getColorScheme();
  if (scheme === 'dark') {
    const darkKey = `${key}Dark` as RawKey;
    if (darkKey in RAW) return RAW[darkKey];
  }
  return RAW[key as RawKey];
}

export const Colors = new Proxy(RAW, {
  get(_, key) {
    if (typeof key !== 'string') return undefined;
    return pick(key);
  },
});

export type ColorToken = RawKey;
