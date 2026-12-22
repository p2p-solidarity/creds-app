import { useContactStore } from '@/contacts/repository';

import type { Person } from './person';
import { useProfileSnapshotStore } from './profileSnapshots';

/** `設計, 客戶` / `設計、客戶` → distinct trimmed tags. */
export function parseTags(raw: string): readonly string[] {
  return [...new Set(raw.split(/[,，、]/u).map((tag) => tag.trim()).filter((tag) => tag.length > 0))];
}

/** Replace a person's tags. A merged person keeps them on the contact only, so
 *  the two halves cannot disagree. */
export async function setPersonTags(person: Person, tags: readonly string[]): Promise<void> {
  const { contact, page } = person;
  if (contact) {
    const store = useContactStore.getState();
    const detail = await store.loadDetail(contact.id);
    if (!detail) throw new Error('contact record missing');
    await store.upsert({ ...detail, tags: [...tags] });
    if (page && page.tags.length > 0) useProfileSnapshotStore.getState().setTags(page.did, []);
  } else if (page) {
    useProfileSnapshotStore.getState().setTags(page.did, tags);
  }
}
