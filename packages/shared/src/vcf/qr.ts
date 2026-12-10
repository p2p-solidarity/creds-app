/**
 * Contact QR codes from paper business cards (#38): vCard 2.1 / 3.0 / 4.0
 * and the shorter MECARD. Stricter than `parseVCard` (which reads .vcf files
 * we chose to import): a scanned code comes from anyone, so it is capped,
 * must be one well-formed card, and yields plain strings only. URLs are
 * returned as written; whoever opens one runs it through the https guard.
 */
import { err, ok, type Result } from '../types/result';

export const MAX_CONTACT_QR_LENGTH = 4096;
const MAX_VALUES = 5;
const MAX_FIELD_LENGTH = 512;

export interface ScannedContact {
  readonly fullName: string;
  readonly organization?: string;
  readonly title?: string;
  readonly phones: readonly string[];
  readonly emails: readonly string[];
  readonly urls: readonly string[];
  readonly note?: string;
}

export type ContactQrError = 'tooLarge' | 'malformed' | 'empty';

export function parseContactQr(text: string): Result<ScannedContact, ContactQrError> {
  if (text.length > MAX_CONTACT_QR_LENGTH) return err('tooLarge');
  const trimmed = text.trim();
  if (/^MECARD:/iu.test(trimmed)) return parseMecard(trimmed.slice('MECARD:'.length));
  return parseVCardQr(trimmed);
}

// ── vCard ────────────────────────────────────────────────────────────────

interface Property {
  readonly name: string;
  readonly params: readonly string[];
  readonly value: string;
}

function parseVCardQr(text: string): Result<ScannedContact, ContactQrError> {
  const lines = unfold(text).split(/\r?\n/u);
  const begin = lines.findIndex((l) => /^BEGIN:VCARD\s*$/iu.test(l));
  if (begin !== 0) return err('malformed');
  const end = lines.findIndex((l, i) => i > begin && /^END:VCARD\s*$/iu.test(l));
  if (end < 0) return err('malformed');

  const props: Property[] = [];
  for (const line of lines.slice(begin + 1, end)) {
    if (line.trim() === '') continue;
    const prop = parseProperty(line);
    if (prop !== null) props.push(prop);
  }
  const values = (name: string): string[] =>
    props.filter((p) => p.name === name).map((p) => p.value).filter((v) => v !== '');
  const first = (name: string): string | undefined => values(name)[0];

  const n = first('N');
  const [family, given] = n === undefined ? [] : splitUnescaped(n, ';').map(unescapeText);
  const org = first('ORG');
  const organization = org === undefined ? undefined : joinParts(splitUnescaped(org, ';').map(unescapeText));
  const fn = first('FN');
  return build({
    fullName: fn === undefined ? joinParts([given, family]) : unescapeText(fn),
    organization,
    title: optional(first('TITLE')),
    phones: values('TEL').map((v) => unescapeText(v).replace(/^tel:/iu, '')),
    emails: values('EMAIL').map(unescapeText),
    urls: values('URL').map(unescapeText),
    note: optional(first('NOTE')),
  });
}

/** RFC 6350 §3.2 folding, plus 2.1 quoted-printable soft line breaks. */
function unfold(text: string): string {
  return text.replace(/=\r?\n(?=[^\r\n])/gu, (m, offset: number) => (isQuotedPrintableLine(text, offset) ? '' : m)).replace(/\r?\n[ \t]/gu, '');
}

function isQuotedPrintableLine(text: string, offset: number): boolean {
  const start = text.lastIndexOf('\n', offset - 1) + 1;
  const head = text.slice(start, offset);
  return /ENCODING=QUOTED-PRINTABLE|;QUOTED-PRINTABLE/iu.test(head.slice(0, !head.includes(':') ? head.length : head.indexOf(':')));
}

function parseProperty(line: string): Property | null {
  const colon = line.indexOf(':');
  if (colon <= 0) return null;
  const [rawName = '', ...params] = line.slice(0, colon).split(';');
  // `item1.URL` → `URL` (Apple's grouped properties).
  const name = rawName.slice(rawName.lastIndexOf('.') + 1).toUpperCase();
  let value = line.slice(colon + 1);
  if (params.some((p) => /^(ENCODING=)?QUOTED-PRINTABLE$/iu.test(p))) value = decodeQuotedPrintable(value);
  return { name, params, value: value.trim() };
}

function decodeQuotedPrintable(value: string): string {
  const bytes: number[] = [];
  for (let i = 0; i < value.length; i += 1) {
    const hex = value.slice(i + 1, i + 3);
    if (value[i] === '=' && /^[0-9A-Fa-f]{2}$/u.test(hex)) {
      bytes.push(parseInt(hex, 16));
      i += 2;
    } else {
      bytes.push(...new TextEncoder().encode(value[i]));
    }
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

/** Split on `sep` not preceded by a backslash escape. */
function splitUnescaped(value: string, sep: string): string[] {
  const parts: string[] = [];
  let current = '';
  for (let i = 0; i < value.length; i += 1) {
    const ch = value[i]!;
    if (ch === '\\' && i + 1 < value.length) {
      current += ch + value[i + 1]!;
      i += 1;
    } else if (ch === sep) {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  parts.push(current);
  return parts;
}

function unescapeText(value: string): string {
  return value.replace(/\\([nN,;:\\])/gu, (_m, c: string) => (c === 'n' || c === 'N' ? '\n' : c));
}

// ── MECARD ───────────────────────────────────────────────────────────────

function parseMecard(body: string): Result<ScannedContact, ContactQrError> {
  const fields = splitUnescaped(body, ';')
    .map((f) => {
      const colon = f.indexOf(':');
      return colon <= 0 ? null : { name: f.slice(0, colon).toUpperCase(), value: unescapeText(f.slice(colon + 1)).trim() };
    })
    .filter((f): f is { name: string; value: string } => f !== null && f.value !== '');
  const values = (name: string): string[] => fields.filter((f) => f.name === name).map((f) => f.value);
  const n = values('N')[0];
  const [family, given] = n === undefined ? [] : n.split(',');
  return build({
    fullName: joinParts([given, family]),
    organization: values('ORG')[0],
    title: values('TITLE')[0],
    phones: values('TEL'),
    emails: values('EMAIL'),
    urls: values('URL'),
    note: values('NOTE')[0],
  });
}

// ── shared ───────────────────────────────────────────────────────────────

function optional(value: string | undefined): string | undefined {
  return value === undefined ? undefined : unescapeText(value);
}

function joinParts(parts: readonly (string | undefined)[]): string {
  return parts.map((p) => p?.trim() ?? '').filter((p) => p !== '').join(' ');
}

function clip(value: string | undefined): string | undefined {
  const v = value?.trim();
  return v === undefined || v === '' ? undefined : v.slice(0, MAX_FIELD_LENGTH);
}

function clipAll(values: readonly string[]): string[] {
  return values.map(clip).filter((v): v is string => v !== undefined).slice(0, MAX_VALUES);
}

function build(raw: {
  readonly fullName: string;
  readonly organization: string | undefined;
  readonly title: string | undefined;
  readonly phones: readonly string[];
  readonly emails: readonly string[];
  readonly urls: readonly string[];
  readonly note: string | undefined;
}): Result<ScannedContact, ContactQrError> {
  const organization = clip(raw.organization);
  const fullName = clip(raw.fullName) ?? organization;
  if (fullName === undefined) return err('empty');
  const title = clip(raw.title);
  const note = clip(raw.note);
  return ok({
    fullName,
    ...(organization === undefined ? {} : { organization }),
    ...(title === undefined ? {} : { title }),
    phones: clipAll(raw.phones),
    emails: clipAll(raw.emails),
    urls: clipAll(raw.urls),
    ...(note === undefined ? {} : { note }),
  });
}
