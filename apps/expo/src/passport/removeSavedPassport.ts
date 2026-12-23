/** Removes every passport record this phone holds: credentials, claims and the
 *  `passport:*` MMKV entries. Shared by Settings › Passport and the reset rows. */
import { useIdentityData } from '@/identity';
import { DEFAULT_RELAYS } from '@/nostr/publish';
import { getMmkv } from '@/storage/mmkv';

import { withdrawPassportStatement } from './npubBinding';

export async function removeSavedPassport(): Promise<void> {
  await useIdentityData.getState().removePassportCredentials();
  const mmkv = getMmkv();
  for (const key of mmkv.getAllKeys()) {
    if (key.startsWith('passport:')) mmkv.remove(key);
  }
  // Offline it stays queued and goes out on a later foreground.
  void withdrawPassportStatement(DEFAULT_RELAYS).catch(() => undefined);
}
