/**
 * A phone number for display: the country calling code set apart, the rest in
 * short groups ("+1 415 555 0132"). Display only — dialling and storage keep
 * the number as entered. Numbers without a leading "+" are left as typed, since
 * the country is unknown.
 */

// ITU-T E.164 calling codes. One- and two-digit codes are listed; anything else is three digits.
const ONE_DIGIT = new Set(['1', '7']);
const TWO_DIGIT = new Set([
  '20', '27', '30', '31', '32', '33', '34', '36', '39', '40', '41', '43', '44', '45', '46', '47', '48', '49',
  '51', '52', '53', '54', '55', '56', '57', '58', '60', '61', '62', '63', '64', '65', '66',
  '81', '82', '84', '86', '90', '91', '92', '93', '94', '95', '98',
]);

function callingCodeLength(digits: string): number {
  if (ONE_DIGIT.has(digits.slice(0, 1))) return 1;
  return TWO_DIGIT.has(digits.slice(0, 2)) ? 2 : 3;
}

/** Eight digits as 4-4; otherwise threes, then a final group of four (or three when it divides evenly): readable without knowing each country's own plan. */
function grouped(national: string): string {
  if (national.length <= 4) return national;
  if (national.length === 8) return `${national.slice(0, 4)} ${national.slice(4)}`;
  const tail = national.length % 3 === 0 ? 3 : 4;
  const head = national.slice(0, national.length - tail);
  const parts = head.match(/\d{1,3}/gu) ?? [];
  // 7 or 10 digits split 3-4 / 3-3-4; an uneven head keeps its short group first.
  if (head.length % 3 !== 0) {
    const first = head.length % 3;
    return [head.slice(0, first), ...(head.slice(first).match(/\d{3}/gu) ?? []), national.slice(-tail)].join(' ');
  }
  return [...parts, national.slice(-tail)].join(' ');
}

export function formatPhone(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('+')) return trimmed;
  const digits = trimmed.slice(1).replace(/[\s().-]/gu, '');
  if (!/^\d{7,15}$/u.test(digits)) return trimmed;
  const split = callingCodeLength(digits);
  return `+${digits.slice(0, split)} ${grouped(digits.slice(split))}`;
}
