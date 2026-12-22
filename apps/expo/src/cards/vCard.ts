/**
 * Minimal vCard 3.0 writer. Used
 * only for FILE sharing (`shareVCard` → OS share sheet / AirDrop as a
 * .vcf importable into iOS Contacts / Google Contacts) — it is never
 * rendered into a QR. Scanning someone else's vCard QR is `scan/contactQr.ts`.
 */
import type { BusinessCard } from '@solidarity/shared';

export function toVCard(card: BusinessCard): string {
  const lines: string[] = ['BEGIN:VCARD', 'VERSION:3.0'];
  lines.push(`FN:${escape(card.name)}`);
  if (card.title) lines.push(`TITLE:${escape(card.title)}`);
  if (card.company) lines.push(`ORG:${escape(card.company)}`);
  if (card.email) lines.push(`EMAIL;TYPE=INTERNET:${escape(card.email)}`);
  if (card.phone) lines.push(`TEL:${escape(card.phone)}`);
  for (const network of card.socialNetworks) {
    if (network.url) lines.push(`URL:${escape(network.url)}`);
  }
  lines.push('END:VCARD');
  return lines.join('\n');
}

function escape(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}
