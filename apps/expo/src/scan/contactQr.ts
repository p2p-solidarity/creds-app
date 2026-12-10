/**
 * A paper business card's contact QR (vCard / MECARD, #38) as an unverified
 * card for the receive sheet. Offline: nothing here touches the network.
 * Only https links that pass the public-URL guard become links; the rest of
 * the text stays in the contact's notes.
 */
import { z } from 'zod';
import { parseContactQr, uuid, type BusinessCard, type ContactQrError, type SocialNetwork } from '@solidarity/shared';

import { publicHttpsUrl } from '@/profile/httpsOwnership';

export function isContactQr(payload: string): boolean {
  return /^\s*(BEGIN:VCARD|MECARD:)/iu.test(payload);
}

export type ContactQrResult =
  | { readonly ok: true; readonly card: BusinessCard; readonly notes?: string }
  | { readonly ok: false; readonly error: ContactQrError };

const email = z.email();

export function contactQrToCard(payload: string, now: Date = new Date()): ContactQrResult {
  const parsed = parseContactQr(payload);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const c = parsed.value;
  const links: SocialNetwork[] = [];
  const otherUrls: string[] = [];
  for (const raw of c.urls) {
    const url = publicHttpsUrl(raw);
    if (url === null) {
      otherUrls.push(raw);
      continue;
    }
    links.push({ id: uuid(), platform: 'Website', username: `${url.host}${url.pathname === '/' ? '' : url.pathname}`, url: url.href });
  }
  const firstEmail = c.emails.find((e) => email.safeParse(e).success);
  // The card holds one phone and one email; the rest go to the notes, not away.
  const extra = [...c.phones.slice(1), ...c.emails.filter((e) => e !== firstEmail), ...otherUrls];
  const notes = [c.note, ...extra].filter((n): n is string => n !== undefined).join('\n');
  const card: BusinessCard = {
    id: uuid(),
    name: c.fullName,
    ...(c.title === undefined ? {} : { title: c.title }),
    ...(c.organization === undefined ? {} : { company: c.organization }),
    ...(firstEmail === undefined ? {} : { email: firstEmail }),
    ...(c.phones[0] === undefined ? {} : { phone: c.phones[0] }),
    socialNetworks: links,
    skills: [],
    categories: [],
    sharingPreferences: {
      publicFields: new Set(['name']),
      professionalFields: new Set(['name', 'title', 'company', 'email']),
      personalFields: new Set(['name', 'email', 'phone']),
      allowForwarding: false,
      useZK: false,
      sharingFormat: 'plaintext',
    },
    verifiedFields: undefined,
    nameType: 'display_name',
    createdAt: now,
    updatedAt: now,
  };
  return { ok: true, card, ...(notes === '' ? {} : { notes }) };
}
