/** Passport country codes (ISO 3166 alpha-3 plus the ICAO extras) as names. Unknown codes stay as they are. */
import names from './countryNames.json';

const TABLE: Readonly<Record<string, readonly [string, string] | undefined>> = names as unknown as Record<string, [string, string]>;

export function countryName(code: string, language: string): string {
  const row = TABLE[code];
  if (row === undefined) return code;
  return language.startsWith('zh') ? row[1] : row[0];
}
