/**
 * The list both imports end in: what was read, which of it is new, and one
 * button that brings the ticked rows in. Someone already in Contacts starts
 * unticked; ticking them refreshes their details and keeps tags and notes.
 */
import { FlashList } from '@shopify/flash-list';
import { useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/common/PressableScale';
import { PageAvatar } from '@/components/people/PageAvatar';
import { PeopleSearchField } from '@/components/people/PeopleSearchField';
import { SelectionCheck } from '@/components/people/PersonRow';
import { ThemedButton, ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { useThemeColors } from '@/constants/useThemeColors';
import { importContacts } from '@/contacts/importer';
import { useContactStore } from '@/contacts/repository';
import { haptic } from '@/feedback/haptics';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import { safeBack } from '@/navigation/safeBack';
import type { Contact } from '@solidarity/shared';

/** A short list needs no search. */
const SEARCH_FROM = 12;

export function ImportHeader({ left, onCancel }: { readonly left?: ReactNode; readonly onCancel: () => void }): ReactNode {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-center" style={{ height: 52, paddingHorizontal: 20 }}>
      <View style={{ flex: 1, alignItems: 'flex-start' }}>{left}</View>
      <ThemedText variant="titleMedium" accessibilityRole="header">{t('contactImport.title')}</ThemedText>
      <View style={{ flex: 1, alignItems: 'flex-end' }}>
        <TextAction label={t('common.cancel')} onPress={onCancel} />
      </View>
    </View>
  );
}

function TextAction({ label, onPress }: { readonly label: string; readonly onPress: () => void }): ReactNode {
  const c = useThemeColors();
  return (
    <PressableScale haptic="tap" onPress={onPress} accessibilityRole="button" style={{ minHeight: 44, minWidth: 44, justifyContent: 'center' }}>
      <ThemedText variant="bodyLarge" style={{ color: c.primaryBlue }}>{label}</ThemedText>
    </PressableScale>
  );
}

export function ImportPicker({
  contacts,
  preselectNew,
  banner,
}: {
  readonly contacts: readonly Contact[];
  /** A file the user picked is meant whole; a phone's address book is not. */
  readonly preselectNew: boolean;
  readonly banner?: ReactNode;
}): ReactNode {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const manifest = useContactStore((s) => s.manifest);
  const have = useMemo(() => new Set(manifest.map((entry) => entry.id)), [manifest]);
  const [picked, setPicked] = useState<ReadonlySet<string>>(
    () => new Set(preselectNew ? contacts.filter((contact) => !have.has(contact.id)).map((contact) => contact.id) : []),
  );
  const [query, setQuery] = useState('');
  const [importing, setImporting] = useState(false);

  const shown = useMemo(() => {
    const wanted = query.trim().toLowerCase();
    if (wanted === '') return contacts;
    return contacts.filter(({ businessCard: card }) =>
      [card.name, card.title, card.company, card.phone, card.email].some((field) => field?.toLowerCase().includes(wanted)));
  }, [contacts, query]);
  const fresh = shown.filter((contact) => !have.has(contact.id));
  const allPicked = fresh.length > 0 && fresh.every((contact) => picked.has(contact.id));

  const toggleAll = (): void => {
    setPicked((now) => {
      const next = new Set(now);
      if (allPicked) for (const contact of shown) next.delete(contact.id);
      else for (const contact of fresh) next.add(contact.id);
      return next;
    });
  };
  const toggle = (id: string): void => {
    haptic('selection');
    setPicked((now) => {
      const next = new Set(now);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  };
  const onImport = (): void => {
    setImporting(true);
    void importContacts(contacts.filter((contact) => picked.has(contact.id)))
      .then((count) => {
        haptic('success');
        pushToast(count === 1 ? t('contactImport.importedOne') : t('contactImport.importedMany', { count }), 'success');
        safeBack();
      })
      .catch(() => {
        haptic('error');
        pushToast(t('contactImport.importFailed'), 'error');
        setImporting(false);
      });
  };

  return (
    <>
      <ImportHeader
        left={fresh.length === 0 ? null : (
          <TextAction label={t(allPicked ? 'contactImport.deselectAll' : 'contactImport.selectAll')} onPress={toggleAll} />
        )}
        onCancel={() => { safeBack(); }}
      />
      {banner}
      {contacts.length >= SEARCH_FROM ? (
        <View style={{ paddingHorizontal: 20, paddingVertical: 8 }}>
          <PeopleSearchField value={query} onChangeText={setQuery} />
        </View>
      ) : null}
      <View style={{ flex: 1, paddingHorizontal: 20 }}>
        <FlashList
          data={shown}
          extraData={picked}
          keyExtractor={(contact) => contact.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ paddingBottom: 16 }}
          renderItem={({ item }) => (
            <ImportRow contact={item} picked={picked.has(item.id)} have={have.has(item.id)} onPress={() => { toggle(item.id); }} />
          )}
          ListEmptyComponent={
            <ThemedText variant="bodyMedium" tone="secondary" style={{ paddingVertical: 48, textAlign: 'center' }}>
              {query.trim() === '' ? t('contactImport.noContacts') : t('contactImport.noResults', { query })}
            </ThemedText>
          }
        />
      </View>
      <View className="border-t border-divider" style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 12 }}>
        <ThemedButton
          size="lg"
          fullWidth
          label={picked.size === 0 ? t('contactImport.import') : t('contactImport.importCount', { count: picked.size })}
          disabled={picked.size === 0}
          loading={importing}
          onPress={onImport}
        />
      </View>
    </>
  );
}

function ImportRow({ contact, picked, have, onPress }: { readonly contact: Contact; readonly picked: boolean; readonly have: boolean; readonly onPress: () => void }): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  const card = contact.businessCard;
  const work = [card.title, card.company].filter(Boolean).join(' · ');
  const detail = work !== '' ? work : (card.phone ?? card.email);
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: picked }}
      accessibilityLabel={[card.name, detail, have ? t('contactImport.have') : null].filter(Boolean).join(', ')}
      className="flex-row items-center"
      style={{ minHeight: 68, gap: 16, borderTopWidth: 1, borderTopColor: c.divider }}>
      <SelectionCheck selected={picked} />
      <PageAvatar avatar={null} displayName={card.name} size={40} tint={Colors.markerGray} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <ThemedText variant="bodyLarge" numberOfLines={1} style={{ fontSize: 16, fontWeight: '500' }}>{card.name}</ThemedText>
        {detail ? <ThemedText variant="bodySmall" tone="secondary" numberOfLines={1} style={{ fontSize: 14 }}>{detail}</ThemedText> : null}
      </View>
      {have ? <ThemedText variant="bodySmall" tone="secondary" style={{ fontSize: 14 }}>{t('contactImport.have')}</ThemedText> : null}
    </PressableScale>
  );
}
