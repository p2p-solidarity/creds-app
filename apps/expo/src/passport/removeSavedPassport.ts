/** Removes every passport record this phone holds: credentials, claims and the
 *  `passport:*` MMKV entries. Shared by Settings › Passport and the reset rows. */
import { useIdentityData } from '@/identity';
import { getMmkv } from '@/storage/mmkv';

export async function removeSavedPassport(): Promise<void> {
  await useIdentityData.getState().removePassportCredentials();
  const mmkv = getMmkv();
  for (const key of mmkv.getAllKeys()) {
    if (key.startsWith('passport:')) mmkv.remove(key);
  }
}
