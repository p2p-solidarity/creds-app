/**
 * Dates as the user chose to read them (Settings › Date Format). `system`
 * follows the app language's own convention; the others are fixed numeric
 * orders, the same in every language.
 */
import { type DateFormat, usePreferences } from '@/settings/preferences';

export const DATE_FORMATS: readonly { readonly value: DateFormat; readonly label: string }[] = [
  { value: 'ymd', label: 'YYYY-MM-DD' },
  { value: 'dmy', label: 'DD/MM/YYYY' },
  { value: 'mdy', label: 'MM/DD/YYYY' },
];

const pad = (value: number): string => String(value).padStart(2, '0');

function numeric(format: Exclude<DateFormat, 'system'>, y: number, m: number, d: number): string {
  if (format === 'ymd') return `${y}-${pad(m)}-${pad(d)}`;
  return format === 'dmy' ? `${pad(d)}/${pad(m)}/${y}` : `${pad(m)}/${pad(d)}/${y}`;
}

/** A calendar day in the phone's time zone. */
export function formatDate(date: Date, language?: string): string {
  const format = usePreferences.getState().dateFormat;
  if (format === 'system') return date.toLocaleDateString(language);
  return numeric(format, date.getFullYear(), date.getMonth() + 1, date.getDate());
}

/** A calendar day read in UTC, for dates that carry no time zone (a passport's expiry). */
export function formatDateUtc(date: Date, language?: string): string {
  const format = usePreferences.getState().dateFormat;
  if (format === 'system') return date.toLocaleDateString(language, { timeZone: 'UTC' });
  return numeric(format, date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

/** Day and 24-hour time, in the phone's time zone. */
export function formatDateTime(date: Date, language?: string): string {
  if (usePreferences.getState().dateFormat === 'system') {
    return date.toLocaleString(language, { dateStyle: 'medium', timeStyle: 'short' });
  }
  return `${formatDate(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
