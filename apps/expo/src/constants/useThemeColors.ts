/**
 * Theme-aware colour resolver. Pairs every `*Dark` variant in `Colors.ts`
 * with its light counterpart so consumers can write
 *
 *   const c = useThemeColors();
 *   <View style={{ backgroundColor: c.pageBg, borderColor: c.divider }} />
 *
 * and the values flip when the user toggles Light/Dark or the system
 * scheme changes. `useColorScheme()` already reacts to
 * `Appearance.setColorScheme(...)` writes (root layout forwards the user's
 * preference to RN), so a single subscription drives every consumer.
 *
 * Why a hook and not `Colors.text1` directly? `Colors` is a frozen object
 * of light hex literals — any `style={{ color: Colors.text1 }}` site stays
 * light in dark mode. Components that need to react to scheme must read
 * through this hook (or use NativeWind classes, which pull from CSS vars
 * compiled per scheme).
 */
import { useColorScheme } from 'react-native';

import { colorFor, type ThemeScheme } from './Colors';

type ThemeKey =
  | 'pageBg' | 'cardBg' | 'searchBg' | 'divider'
  | 'text1' | 'text2' | 'text3'
  | 'pillBg' | 'pillBorder' | 'pillSurface'
  | 'mutedSurface' | 'chipSurface' | 'featuredCardBg'
  | 'bubbleOutgoing' | 'bubbleIncoming' | 'bubbleIncomingText'
  | 'heroGradientStart' | 'heroGradientEnd'
  | 'gradientCream' | 'blobCenter'
  | 'overlayBg' | 'popupSurface'
  | 'cardSurface' | 'cardBorder'
  | 'terminalGreenText' | 'warningText';

export type ThemeColors = Readonly<Record<ThemeKey, string>> & {
  readonly invertedButtonBg: string;
  readonly invertedButtonText: string;
  readonly accentRose: string;
  readonly primaryBlue: string;
  readonly primaryMauve: string;
  readonly destructive: string;
  readonly terminalGreen: string;
  readonly warning: string;
  readonly featureAccent: string;
  readonly dustyMauve: string;
  readonly warmCream: string;
  readonly radarRing: string;
  readonly radarGlow: string;
  readonly scheme: 'light' | 'dark';
};

const KEYS: readonly ThemeKey[] = [
  'pageBg', 'cardBg', 'searchBg', 'divider',
  'text1', 'text2', 'text3',
  'pillBg', 'pillBorder', 'pillSurface',
  'mutedSurface', 'chipSurface', 'featuredCardBg',
  'bubbleOutgoing', 'bubbleIncoming', 'bubbleIncomingText',
  'heroGradientStart', 'heroGradientEnd',
  'gradientCream', 'blobCenter',
  'overlayBg', 'popupSurface',
  'cardSurface', 'cardBorder',
  'terminalGreenText', 'warningText',
];

export function useThemeColors(): ThemeColors {
  return themeColorsFor(useColorScheme() === 'dark' ? 'dark' : 'light');
}

/** The same set for a scheme given outright: chrome over a surface whose
 *  lightness is its own (a Page palette, a metal ground), not the app's. */
export function themeColorsFor(scheme: ThemeScheme): ThemeColors {
  const cached = CACHE[scheme];
  if (cached !== undefined) return cached;
  const out: Record<string, string> = {};
  for (const k of KEYS) out[k] = colorFor(k, scheme);
  for (const k of ACCENT_KEYS) out[k] = colorFor(k, scheme);
  out['scheme'] = scheme;
  const colors = Object.freeze(out) as unknown as ThemeColors;
  CACHE[scheme] = colors;
  return colors;
}

/** The palette is constant, so one frozen set per scheme. */
const CACHE: Partial<Record<ThemeScheme, ThemeColors>> = {};

const ACCENT_KEYS = [
  'invertedButtonBg', 'invertedButtonText',
  'accentRose', 'primaryBlue', 'primaryMauve', 'destructive', 'terminalGreen',
  'warning', 'featureAccent', 'dustyMauve', 'warmCream', 'radarRing', 'radarGlow',
] as const;
