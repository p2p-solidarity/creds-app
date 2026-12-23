/**
 * i18n bootstrap — i18next + expo-localization. Mirrors the Swift app's
 * Localizable.xcstrings (en + zh-Hant). Full strings JSON is generated
 * by `scripts/xcstrings_to_i18n.mjs`; this file ships the bootstrap
 * shell + a tiny placeholder catalogue so the rest of the app can
 * `useTranslation()` even before the converter runs.
 */
import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { Platform } from 'react-native';

import en from './locales/en.json';
import zhHant from './locales/zh-Hant.json';

/** The catalogues are written for iPhone; an Android phone has no Face ID. */
function forPlatform(catalogue: Readonly<Record<string, string>>, lock: string): Readonly<Record<string, string>> {
  if (Platform.OS !== 'android') return catalogue;
  const opening = lock.charAt(0).toUpperCase() + lock.slice(1);
  return Object.fromEntries(
    Object.entries(catalogue).map(([key, text]) => [
      key,
      text.replace(/(^|[.。] ?)Face ID/g, `$1${opening}`).replaceAll('Face ID', lock),
    ]),
  );
}

export async function installI18n(preferred?: string): Promise<void> {
  if (i18n.isInitialized) {
    // The boot timeout installed the device language before preferences were
    // read; the persisted choice still wins once boot gets there.
    if ((preferred === 'en' || preferred === 'zh-Hant') && i18n.language !== preferred) {
      await i18n.changeLanguage(preferred);
    }
    return;
  }
  // Resolve the launch language: an EXPLICIT persisted choice (preferred)
  // wins so the user's selection survives relaunch; otherwise fall back to
  // the device locale. Previously this only ever read the device locale, so
  // a user who picked zh-Hant on an English device reverted to English on
  // every cold start.
  const locale = getLocales()[0]?.languageTag ?? 'en';
  const deviceLng = locale.startsWith('zh') ? 'zh-Hant' : 'en';
  const isSupported = preferred === 'en' || preferred === 'zh-Hant';
  const lng = isSupported ? preferred : deviceLng;

  await i18n.use(initReactI18next).init({
    lng,
    fallbackLng: 'en',
    resources: {
      en: { translation: forPlatform(en, 'screen lock') },
      'zh-Hant': { translation: forPlatform(zhHant, '螢幕鎖定') },
    },
    interpolation: { escapeValue: false },
  });
}

/**
 * Non-hook translate, for modules that run outside React (keychain gates,
 * root-key ceremonies, background tasks). Falls back to the key itself if i18n
 * has not booted yet, which is what i18next does inside components too.
 */
export function translate(key: string, fallback?: string): string {
  // Defensive: low-level callers (keychain gates, root-key ceremonies) sit deep
  // in the import graph, where touching `i18n` can throw before this module is
  // fully evaluated — a real TDZ crash observed under bun's module mocks, and a
  // circular-import hazard in production too. A prompt string is never worth
  // taking down the signing or vault path, so fall back to English instead.
  try {
    if (!i18n.isInitialized) return fallback ?? key;
    return i18n.t(key, { defaultValue: fallback ?? key });
  } catch {
    return fallback ?? key;
  }
}

export { useTranslation } from 'react-i18next';
