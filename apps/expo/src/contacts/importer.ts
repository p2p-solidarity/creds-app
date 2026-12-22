/**
 * Reads contacts out of a vCard file or the phone's address book, and saves the
 * ones the user ticked (`ImportPicker`). Reading never writes.
 *
 * Every contact gets an id derived from who it is, so importing the same person
 * again finds the saved one instead of adding a copy.
 */
import * as Contacts from 'expo-contacts';

import { useContactStore } from './repository';
import { sha256 } from '@noble/hashes/sha2.js';
import { parseVCardBundle, uuid, type Contact, type ParsedVCard } from '@solidarity/shared';

function vcfToContact(vc: ParsedVCard): Contact {
  const now = new Date();
  // Name included: a household shares one phone number or mailbox.
  const seed = ['vcard', vc.fullName, vc.emails[0] ?? '', (vc.phones[0] ?? '').replace(/\D+/g, '')];
  return {
    id: deterministicUUID(seed.join('|').toLowerCase()),
    receivedAt: now,
    source: 'Manual',
    tags: [],
    verificationStatus: 'Unverified',
    businessCard: {
      id: uuid(),
      name: vc.fullName,
      title: vc.title,
      company: vc.organization,
      email: vc.emails[0],
      phone: vc.phones[0],
      profileImage: vc.photoBase64,
      socialNetworks: [],
      skills: [],
      categories: [],
      sharingPreferences: {
        publicFields: new Set(['name']),
        professionalFields: new Set(['name', 'title', 'company', 'email']),
        personalFields: new Set(['name', 'email', 'phone']),
        allowForwarding: true,
        useZK: true,
        sharingFormat: 'zkProof',
      },
      verifiedFields: undefined,
      nameType: 'display_name',
      createdAt: now,
      updatedAt: now,
    },
  };
}

/** Every contact in a .vcf, each once. */
export function contactsFromVcf(text: string): readonly Contact[] {
  return uniqueById(parseVCardBundle(text).map(vcfToContact));
}

function uniqueById(contacts: readonly Contact[]): readonly Contact[] {
  return [...new Map(contacts.map((contact) => [contact.id, contact])).values()];
}

/**
 * Save the picked contacts. One that is already saved gets the newer details
 * and keeps everything the user added: tags, notes, when they met.
 */
export async function importContacts(contacts: readonly Contact[]): Promise<number> {
  const { loadDetail, upsert } = useContactStore.getState();
  for (const contact of contacts) {
    const saved = await loadDetail(contact.id);
    await upsert(saved === null ? contact : withNewDetails(saved, contact));
  }
  return contacts.length;
}

function withNewDetails(saved: Contact, incoming: Contact): Contact {
  const { name, title, company, email, phone, profileImage } = incoming.businessCard;
  const card = saved.businessCard;
  return {
    ...saved,
    businessCard: {
      ...card,
      name,
      title: title ?? card.title,
      company: company ?? card.company,
      email: email ?? card.email,
      phone: phone ?? card.phone,
      profileImage: profileImage ?? card.profileImage,
      updatedAt: new Date(),
    },
  };
}

/** Trim + collapse to nil-if-blank. Mirrors Swift `nilIfBlank()`. */
function nilIfBlank(s: string | null | undefined): string | undefined {
  if (!s) return undefined;
  const trimmed = s.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

/** Build the same identity key Swift uses — email > phone > cn-id > name. */
function importedIdentityKey(input: {
  readonly name: string;
  readonly email?: string;
  readonly phone?: string;
  readonly cnId?: string;
  readonly company?: string;
  readonly title?: string;
}): string {
  const email = input.email?.trim().toLowerCase();
  if (email && email.length > 0) return `email:${email}`;
  const phone = input.phone?.replace(/\D+/g, '');
  if (phone && phone.length > 0) return `phone:${phone}`;
  if (input.cnId && input.cnId.trim().length > 0) return `cn:${input.cnId.trim()}`;
  const name = input.name.trim().toLowerCase();
  const company = (input.company ?? '').trim().toLowerCase();
  const title = (input.title ?? '').trim().toLowerCase();
  return `name:${name}|company:${company}|title:${title}`;
}

/** SHA-256 → RFC 4122 v4 UUID string. Deterministic per seed. */
function deterministicUUID(seed: string): string {
  const digest = sha256(new TextEncoder().encode(seed));
  const bytes = new Uint8Array(16);
  bytes.set(digest.subarray(0, 16));
  // RFC 4122 §4.4: set version (4) and variant (10xx).
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex: string[] = [];
  for (let i = 0; i < 16; i += 1) hex.push((bytes[i] ?? 0).toString(16).padStart(2, '0'));
  return (
    hex.slice(0, 4).join('') +
    '-' +
    hex.slice(4, 6).join('') +
    '-' +
    hex.slice(6, 8).join('') +
    '-' +
    hex.slice(8, 10).join('') +
    '-' +
    hex.slice(10, 16).join('')
  );
}

interface DeviceContactDetails {
  readonly id: string;
  readonly fullName?: string | null;
  readonly givenName?: string | null;
  readonly familyName?: string | null;
  readonly emails?: readonly { readonly address?: string }[];
  readonly phones?: readonly { readonly number?: string }[];
  readonly company?: string | null;
  readonly jobTitle?: string;
}

function deviceContactToContact(c: DeviceContactDetails): Contact | undefined {
  const composed = nilIfBlank(c.fullName ?? undefined);
  const fallback = nilIfBlank(`${c.givenName ?? ''} ${c.familyName ?? ''}`.trim());
  const name = composed ?? fallback;
  if (!name) return undefined;

  const email = nilIfBlank(c.emails?.[0]?.address);
  const phone = nilIfBlank(c.phones?.[0]?.number);
  const company = nilIfBlank(c.company ?? undefined);
  const title = nilIfBlank(c.jobTitle);

  const seed = importedIdentityKey({ name, email, phone, cnId: c.id, company, title });
  const contactID = deterministicUUID(`imported|${seed}`);
  const cardID = deterministicUUID(`card|${contactID}`);
  const now = new Date();

  return {
    id: contactID,
    receivedAt: now,
    source: 'Manual',
    tags: [],
    verificationStatus: 'Unverified',
    businessCard: {
      id: cardID,
      name,
      title,
      company,
      email,
      phone,
      // expo-contacts returns a file URI in `image`; we leave the avatar
      // undefined here so the UI falls back to the initial-monogram. A
      // follow-up can wire FileSystem.readAsStringAsync → base64 transcode
      // (kept off the import path to avoid blocking on N disk reads).
      profileImage: undefined,
      socialNetworks: [],
      skills: [],
      categories: [],
      sharingPreferences: {
        publicFields: new Set(['name']),
        professionalFields: new Set(['name', 'title', 'company', 'email']),
        personalFields: new Set(['name', 'email', 'phone']),
        allowForwarding: true,
        useZK: true,
        sharingFormat: 'zkProof',
      },
      verifiedFields: undefined,
      nameType: 'display_name',
      createdAt: now,
      updatedAt: now,
    },
  };
}

/**
 * Tier of Contacts access the OS granted.
 *   - `'all'`     — full access; `getAllDetails()` returns the whole book.
 *   - `'limited'` — iOS 18+ partial access; only the contacts the user
 *                   hand-picked are visible. Re-prompting does nothing, so the
 *                   UI must offer `presentContactAccessPicker()` / Settings.
 *   - `'none'`    — denied or undetermined-and-refused.
 */
export type ContactAccess = 'all' | 'limited' | 'none';

/**
 * Asks for access and reads every contact the phone shares. iOS 18 can grant
 * only a hand-picked subset (`limited`), and asking again does nothing.
 */
export async function loadDeviceContacts(): Promise<{
  readonly access: ContactAccess;
  readonly contacts: readonly Contact[];
}> {
  const permission = await Contacts.requestPermissionsAsync();
  if (permission.status !== Contacts.PermissionStatus.GRANTED) return { access: 'none', contacts: [] };
  const details = (await Contacts.Contact.getAllDetails([
    Contacts.ContactField.FULL_NAME,
    Contacts.ContactField.GIVEN_NAME,
    Contacts.ContactField.FAMILY_NAME,
    Contacts.ContactField.EMAILS,
    Contacts.ContactField.PHONES,
    Contacts.ContactField.COMPANY,
    Contacts.ContactField.JOB_TITLE,
  ])) as readonly DeviceContactDetails[];
  const contacts = details.map(deviceContactToContact).filter((contact) => contact !== undefined);
  return {
    access: permission.accessPrivileges === 'limited' ? 'limited' : 'all',
    contacts: [...uniqueById(contacts)].sort((x, y) => x.businessCard.name.localeCompare(y.businessCard.name)),
  };
}

/**
 * iOS 18+ limited access: present the system contact-access sheet so the user
 * can browse their FULL address book and grant the app more contacts. The
 * newly-shared set is reflected on the next `loadDeviceContacts()` call.
 *
 * Returns the count of contacts the user added (0 if they cancelled). Only
 * meaningful when access is `'limited'`; the API is iOS 18+ only.
 */
export async function presentContactAccessPicker(): Promise<number> {
  const granted = await Contacts.Contact.presentAccessPicker();
  return granted.length;
}
