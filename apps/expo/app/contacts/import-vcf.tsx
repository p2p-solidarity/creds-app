/** Import a vCard file: the system file picker, then the same list as the phone import. */
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ImportHeader, ImportPicker } from '@/components/people/ImportPicker';
import { ThemedButton, ThemedText } from '@/components/themed';
import { contactsFromVcf } from '@/contacts/importer';
import { useTranslation } from '@/i18n';
import { safeBack } from '@/navigation/safeBack';
import type { Contact } from '@solidarity/shared';

/** `null` = the file held no contact this app could read. */
type Loaded = readonly Contact[] | null;

/** `undefined` = the user backed out of the file picker. */
async function pickVcf(): Promise<Loaded | undefined> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: ['text/vcard', 'text/x-vcard', 'text/directory', 'public.vcard'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  const file = picked.canceled ? undefined : picked.assets[0];
  if (file === undefined) return undefined;
  const contacts = contactsFromVcf(await FileSystem.readAsStringAsync(file.uri, { encoding: FileSystem.EncodingType.UTF8 }));
  return contacts.length === 0 ? null : contacts;
}

export default function ImportVcfScreen(): ReactNode {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [loaded, setLoaded] = useState<Loaded | undefined>(undefined);
  const picking = useRef(false);

  const pick = useCallback(async (): Promise<void> => {
    if (picking.current) return;
    picking.current = true;
    const next = await pickVcf().catch((): Loaded => null);
    picking.current = false;
    if (next === undefined) safeBack();
    else setLoaded(next);
  }, []);
  useEffect(() => { void pick(); }, [pick]);

  return (
    <View className="flex-1 bg-pageBg" style={{ paddingTop: insets.top }}>
      {loaded ? (
        <ImportPicker contacts={loaded} preselectNew />
      ) : (
        <>
          <ImportHeader onCancel={() => { safeBack(); }} />
          <View className="flex-1 items-center justify-center px-5">
            {loaded === null ? (
              <ThemedText variant="titleLarge" accessibilityRole="header" style={{ textAlign: 'center' }}>{t('contactVcf.unreadable')}</ThemedText>
            ) : <ActivityIndicator />}
          </View>
          {loaded === null ? (
            <View style={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 12 }}>
              <ThemedButton size="lg" fullWidth label={t('contactVcf.pickAnother')} onPress={() => { void pick(); }} />
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}
