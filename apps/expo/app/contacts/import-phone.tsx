/**
 * Import from the phone's address book. Nothing is copied until the user ticks
 * it. iOS 18 can share only some contacts; the banner is the way to more.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Linking, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ImportHeader, ImportPicker } from '@/components/people/ImportPicker';
import { LimitedAccessBanner } from '@/components/people/LimitedAccessBanner';
import { ThemedButton, ThemedText } from '@/components/themed';
import { loadDeviceContacts, presentContactAccessPicker } from '@/contacts/importer';
import { useTranslation } from '@/i18n';
import { safeBack } from '@/navigation/safeBack';
import type { Contact } from '@solidarity/shared';

type Phase =
  | { readonly kind: 'loading' | 'denied' | 'error' }
  | { readonly kind: 'ready'; readonly access: 'all' | 'limited'; readonly contacts: readonly Contact[] };

export default function ImportFromPhoneScreen(): ReactNode {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [phase, setPhase] = useState<Phase>({ kind: 'loading' });
  const [selectingMore, setSelectingMore] = useState(false);
  const mounted = useRef(true);

  const load = useCallback(async (): Promise<void> => {
    const next = await loadDeviceContacts().then(
      ({ access, contacts }): Phase => (access === 'none' ? { kind: 'denied' } : { kind: 'ready', access, contacts }),
      (): Phase => ({ kind: 'error' }),
    );
    if (mounted.current) setPhase(next);
  }, []);

  useEffect(() => {
    mounted.current = true;
    void load();
    return () => { mounted.current = false; };
  }, [load]);

  const onSelectMore = (): void => {
    if (selectingMore) return;
    setSelectingMore(true);
    // Rejects when the system sheet is dismissed or unsupported: the list stays as it was.
    void presentContactAccessPicker()
      .then(load, () => undefined)
      .finally(() => { if (mounted.current) setSelectingMore(false); });
  };
  const openSettings = (): void => { void Linking.openSettings(); };

  return (
    <View className="flex-1 bg-pageBg" style={{ paddingTop: insets.top }}>
      {phase.kind === 'ready' ? (
        <ImportPicker
          contacts={phase.contacts}
          preselectNew={false}
          banner={phase.access === 'limited' ? (
            <LimitedAccessBanner
              count={phase.contacts.length}
              working={selectingMore}
              onSelectMore={onSelectMore}
              onOpenSettings={openSettings}
            />
          ) : null}
        />
      ) : (
        <>
          <ImportHeader onCancel={() => { safeBack(); }} />
          <View className="flex-1 items-center justify-center px-5">
            {phase.kind === 'loading' ? (
              <ActivityIndicator accessibilityLabel={t('contactImport.loading')} />
            ) : (
              <ThemedText variant="titleLarge" accessibilityRole="header" style={{ textAlign: 'center' }}>
                {t(phase.kind === 'denied' ? 'contactImport.deniedTitle' : 'contactImport.readError')}
              </ThemedText>
            )}
          </View>
          <View style={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 12 }}>
            {phase.kind === 'denied' ? (
              <ThemedButton size="lg" fullWidth label={t('common.openSettings')} onPress={openSettings} />
            ) : phase.kind === 'error' ? (
              <ThemedButton size="lg" fullWidth label={t('scanFound.retry')} onPress={() => { setPhase({ kind: 'loading' }); void load(); }} />
            ) : null}
          </View>
        </>
      )}
    </View>
  );
}
