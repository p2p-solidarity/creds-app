/**
 * Encrypted MMKV — source of truth for synchronous local KV. Mirrors
 * UserDefaults + StorageManager.swift.
 *
 * react-native-mmkv v4 dropped the `class MMKV` constructor; instances
 * are now built via the `createMMKV(config)` factory (Nitro under the
 * hood). The factory returns a `MMKV` *interface* — we keep our own
 * `getMmkv()` helper so consumers don't worry about lazy init.
 *
 * The live instance is stashed on `globalThis` so it survives Fast
 * Refresh — without this, every HMR cycle nukes the module-level
 * `instance` reference and screens calling `getMmkv()` throw
 * "MMKV not initialised" until the next full reload.
 *
 * Usage:
 *   await initMmkv();             // call once at app launch (root layout)
 *   getMmkv().set('k', 'v');
 */
import { createMMKV } from 'react-native-mmkv';
import type { MMKV } from 'react-native-mmkv';

import { createMmkvConfig, MMKV_INSTANCE_ID } from './mmkvConfig';
import { getMasterKey, setBeforeMasterKeyMint } from './secureMasterKey';

const GLOBAL_KEY = '__solidarity_mmkv__';
const PENDING_KEY = '__solidarity_mmkv_pending__';

interface MmkvGlobal {
  [GLOBAL_KEY]?: MMKV;
  [PENDING_KEY]?: Promise<MMKV>;
}

const slot = globalThis as unknown as MmkvGlobal;

/** Set on the fresh store when an unreadable one was moved aside this launch. */
export const MMKV_QUARANTINED_AT_KEY = 'storage:quarantinedAt';

/**
 * Audit D2: a store file left from before (restored from a device backup or
 * Android Auto Backup) whose key didn't come along. Opening it with the new
 * key reads garbage, and MMKV's CRC recovery then discards it. Move it out of
 * MMKV's directory instead (react-native-mmkv's root is `<documents>/mmkv`
 * on iOS, `filesDir/mmkv` on Android — both are `Paths.document`), so the
 * bytes survive if the old key ever turns up, and start clean.
 */
let quarantinedThisLaunch = false;

async function quarantineStoreWithoutKey(id: string): Promise<boolean> {
  try {
    // Loaded only on this rare path: keeps the native module off every cold start.
    const { Directory, File, Paths } = await import('expo-file-system');
    const dir = new Directory(Paths.document, 'mmkv');
    const main = new File(dir, id);
    if (!main.exists) return false;
    const aside = new Directory(Paths.document, 'mmkv-unreadable');
    if (!aside.exists) aside.create({ intermediates: true });
    const stamp = String(Date.now());
    await main.move(new File(aside, `${id}.${stamp}`));
    const crc = new File(dir, `${id}.crc`);
    if (crc.exists) await crc.move(new File(aside, `${id}.${stamp}.crc`));
    quarantinedThisLaunch = true;
    return true;
  } catch (error) {
    console.warn('[mmkv] could not move an unreadable store aside', error);
    return false;
  }
}

// Only before the store is open: a mint after account deletion re-keys the
// live (already emptied) store through `rekeyEmptyMmkv` instead.
setBeforeMasterKeyMint(async () => {
  if (slot[GLOBAL_KEY] === undefined) await quarantineStoreWithoutKey(MMKV_INSTANCE_ID);
});

/** Lazily initialise MMKV with the master key as encryption passphrase. */
export async function initMmkv(): Promise<MMKV> {
  const existing = slot[GLOBAL_KEY];
  if (existing) return existing;
  // Coalesce concurrent callers — boot useEffect + a screen mount could
  // both kick off init on the same tick, and Secure Store IO isn't free.
  const pending = slot[PENDING_KEY];
  if (pending) return pending;
  const promise = (async () => {
    try {
      const masterKey = await getMasterKey();
      const created = createMMKV(createMmkvConfig(masterKey));
      if (quarantinedThisLaunch) created.set(MMKV_QUARANTINED_AT_KEY, Date.now());
      slot[GLOBAL_KEY] = created;
      return created;
    } finally {
      delete slot[PENDING_KEY];
    }
  })();
  slot[PENDING_KEY] = promise;
  return promise;
}

/** Sync accessor — call only AFTER `initMmkv()` has resolved. */
export function getMmkv(): MMKV {
  const existing = slot[GLOBAL_KEY];
  if (!existing) {
    throw new Error('MMKV not initialised — call initMmkv() at app launch');
  }
  return existing;
}

/**
 * Provision a fresh master key and move the live, already-cleared MMKV store
 * onto it. This is intentionally narrow: calling it while any records remain
 * would silently rotate data outside the normal migration path.
 */
export async function rekeyEmptyMmkv(): Promise<void> {
  const existing = getMmkv();
  if (existing.getAllKeys().length > 0) {
    throw new Error('Refusing to rekey a non-empty MMKV store');
  }

  const freshMasterKey = await getMasterKey();
  const config = createMmkvConfig(freshMasterKey);
  existing.encrypt(config.encryptionKey, config.encryptionType);
}
