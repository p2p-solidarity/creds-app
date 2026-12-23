/** A contact without a Page: how to reach them, their accounts, the user's note
 *  and where the contact came from. Everything else is behind ⋯. */
import { useDetailParams, useIsEmbeddedDetail } from '@/components/people/peopleSplit';
import { router } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Image, Share, View, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { animalImageSource } from '@/cards/animals';
import { MarkerText } from '@/components/common/MarkerText';
import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { AccountSheet } from '@/components/people/AccountSheet';
import { ContactActions } from '@/components/people/ContactActions';
import { contactSourceDescription } from '@/components/people/contactSource';
import { EditContactSheet } from '@/components/people/EditContactSheet';
import { FactRow } from '@/components/people/FactRow';
import { PersonHeader, PersonIdentity, PersonLinkRows, PersonSection, PersonTopBar } from '@/components/people/PersonLayout';
import { PageAvatar } from '@/components/people/PageAvatar';
import { PersonMergeSheet } from '@/components/people/PersonMergeSheet';
import { PersonMoreSheet, type PersonMoreAction } from '@/components/people/PersonMoreSheet';
import { PersonNoteSheet } from '@/components/people/PersonNoteSheet';
import { TagPeopleSheet } from '@/components/people/TagPeopleSheet';
import { ThemedText } from '@/components/themed';
import { Radius } from '@/constants/radius';
import { useThemeColors } from '@/constants/useThemeColors';
import { useContact, useContactStore } from '@/contacts/repository';
import { shareContactVCard } from '@/contacts/shareContactVCard';
import { showError } from '@/feedback/appAlert';
import { confirmDialog } from '@/feedback/confirmDialog';
import { haptic } from '@/feedback/haptics';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import { safeBack } from '@/navigation/safeBack';
import { useMarker } from '@/page/marker';
import { contactLinks, tagsByUse, usePageLinkedTo, usePeople } from '@/people/person';
import type { Contact } from '@solidarity/shared';
import { formatDate } from '@/i18n/dateFormat';
import { formatPhone } from '@/people/formatPhone';

type Panel = 'more' | 'note' | 'edit' | 'merge' | 'account' | 'tags';

const INVITE_URL = 'https://creds.id';

export default function PersonDetailScreen(): ReactNode {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { id, name } = useDetailParams<{ id: string; name?: string }>();
  const contact = useContact(id);
  // A contact merged into a Page is shown as that one person.
  const mergedInto = usePageLinkedTo(id);
  const embedded = useIsEmbeddedDetail();
  useEffect(() => {
    if (mergedInto && !embedded) router.replace({ pathname: '/people/profile/[did]', params: { did: mergedInto.did } });
  }, [mergedInto, embedded]);
  const [panel, setPanel] = useState<Panel | null>(null);

  return (
    <View className="flex-1 bg-pageBg" style={{ paddingTop: insets.top }}>
      <PersonTopBar onMore={contact ? () => { setPanel('more'); } : null} />
      {contact ? (
        <ContactDetail contact={contact} panel={panel} setPanel={setPanel} />
      ) : (
        <PersonHeader>
          <PersonIdentity avatar={<PageAvatar avatar={null} displayName={name ?? ''} size={92} />} name={name ?? t('personDetail.fallbackName')} lines={[]} />
        </PersonHeader>
      )}
    </View>
  );
}

function ContactDetail({
  contact,
  panel,
  setPanel,
}: {
  readonly contact: Contact;
  readonly panel: Panel | null;
  readonly setPanel: (next: Panel | null) => void;
}): ReactNode {
  const embedded = useIsEmbeddedDetail();
  const { t, i18n } = useTranslation();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const marker = useMarker();
  const card = contact.businessCard;
  const people = usePeople();
  const known = useMemo(() => tagsByUse(people), [people]);
  const links = useMemo(() => contactLinks(card), [card]);
  const phone = trimmed(card.phone);
  const email = trimmed(card.email);
  const note = trimmed(contact.notes);
  const close = (): void => { setPanel(null); };
  const dateOf = (date: Date): string => formatDate(date, i18n.language);

  const onExport = (): void => {
    void shareContactVCard([contact.id], useContactStore.getState().loadDetail, t('personDetail.exportVCard')).catch((error: unknown) => {
      showError({ context: 'Contacts › Share Contact', summary: t('personDetail.shareFailed'), error });
    });
  };

  const onDelete = (): void => {
    void (async () => {
      const ok = await confirmDialog({
        title: t('peopleList.deleteNameTitle', { name: card.name }),
        message: t('peopleList.deleteOneMessage'),
        confirmLabel: t('peopleList.delete'),
        destructive: true,
      });
      if (!ok) return;
      try {
        await useContactStore.getState().remove(contact.id);
        haptic('success');
        pushToast(t('peopleList.contactDeleted'), 'success', 2000);
        if (!embedded) safeBack();
      } catch (error) {
        haptic('error');
        showError({ context: 'Contacts › Delete Contact', summary: t('peopleList.deleteFailed'), error });
      }
    })();
  };

  const onTags = (tags: readonly string[]): void => {
    void useContactStore.getState().upsert({ ...contact, tags: [...tags] }).catch((error: unknown) => {
      showError({ context: 'Contacts › Edit Tags', summary: t('personDetail.updateFailed'), error });
    });
  };

  const actions: readonly PersonMoreAction[] = [
    {
      icon: 'paperplane',
      label: t('personDetail.invite'),
      onPress: () => { void Share.share({ message: t('personDetail.inviteText', { url: INVITE_URL }) }).catch(() => undefined); },
    },
    { icon: 'square.and.pencil', label: t('personDetail.editContact'), onPress: () => { setPanel('edit'); } },
    { icon: 'square.and.arrow.up', label: t('personDetail.exportVCard'), onPress: onExport },
    { icon: 'person.2', label: t('personDetail.merge'), onPress: () => { setPanel('merge'); } },
  ];

  return (
    <>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <PersonHeader>
          <PersonIdentity
            avatar={<ContactPicture contact={contact} />}
            name={card.name}
            lines={[card.title, card.company].flatMap((line) => trimmed(line) ?? [])}
          />
          <View className="flex-row flex-wrap items-center" style={{ gap: 10 }}>
            {contact.tags.map((tag) => <View key={tag}><MarkerText marker={marker} variant="bodyMedium">{tag}</MarkerText></View>)}
            <PressableScale
              haptic="tap"
              onPress={() => { setPanel('tags'); }}
              accessibilityRole="button"
              accessibilityLabel={t('peopleList.tags')}
              className="flex-row items-center"
              style={{ minHeight: 44, minWidth: 44, gap: 8 }}>
              <SfIcon name="plus" size={17} color={c.primaryBlue} />
              {contact.tags.length === 0 ? <ThemedText variant="bodyMedium" style={{ color: c.primaryBlue }}>{t('peopleList.tags')}</ThemedText> : null}
            </PressableScale>
          </View>
          <ContactActions phone={phone} email={email} />

          <PersonSection title={t('mePage.accounts')}>
            <PersonLinkRows links={links} />
            <PressableScale
              haptic="tap"
              onPress={() => { setPanel('account'); }}
              accessibilityRole="button"
              accessibilityLabel={t('personDetail.addAccount')}
              className="flex-row items-center"
              style={{ minHeight: 58, gap: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.divider }}>
              <View style={{ width: 20, alignItems: 'center' }}><SfIcon name="plus" size={17} color={c.primaryBlue} /></View>
              <ThemedText variant="bodyMedium" style={{ fontSize: 16, color: c.primaryBlue, fontWeight: '500' }}>{t('personDetail.addAccount')}</ThemedText>
            </PressableScale>
          </PersonSection>

          <PersonSection title={t('personDetail.noteLabel')}>
            <PressableScale
              haptic="tap"
              onPress={() => { setPanel('note'); }}
              accessibilityRole="button"
              accessibilityLabel={note === null ? t('personDetail.tapToAddNote') : `${t('personDetail.editNote')}, ${note}`}
              style={{ minHeight: 58, paddingVertical: 14, justifyContent: 'center', borderTopWidth: 1, borderTopColor: c.divider }}>
              <ThemedText variant="bodyMedium" tone={note === null ? 'secondary' : 'primary'} style={{ fontSize: 16, lineHeight: 24 }}>
                {note ?? t('personDetail.tapToAddNote')}
              </ThemedText>
            </PressableScale>
            <FactRow label={t('personDetail.met')} value={dateOf(contact.receivedAt)} />
            {phone === null ? null : <FactRow label={t('personDetail.phone')} value={formatPhone(phone)} />}
            {email === null ? null : <FactRow label={t('personDetail.email')} value={email} />}
            <FactRow label={t('personDetail.source')} value={contactSourceDescription(contact, t) ?? contact.source} />
            {contact.verificationStatus === 'Unverified' ? null : (
              <FactRow label={t('personDetail.exchange')} value={exchangeStatus(contact, t, dateOf)} />
            )}
            <FactRow label={t('personDetail.updated')} value={dateOf(card.updatedAt)} last />
          </PersonSection>
        </PersonHeader>
      </ScrollView>

      <PersonMoreSheet visible={panel === 'more'} actions={actions} onDelete={onDelete} onClose={close} />
      {panel === 'note' ? <PersonNoteSheet target={{ kind: 'contact', contact }} onClose={close} /> : null}
      {panel === 'account' ? <AccountSheet contact={contact} onClose={close} /> : null}
      {panel === 'tags' ? <TagPeopleSheet known={known} initial={contact.tags} onClose={close} onSave={onTags} /> : null}
      <PersonMergeSheet visible={panel === 'merge'} target={{ kind: 'contact', contactId: contact.id, name: card.name }} onClose={close} />
      <EditContactSheet visible={panel === 'edit'} contact={contact} onClose={close} />
    </>
  );
}

function exchangeStatus(contact: Contact, t: ReturnType<typeof useTranslation>['t'], dateOf: (date: Date) => string): string {
  switch (contact.verificationStatus) {
    case 'Verified':
      return contact.exchangeTimestamp
        ? t('personDetail.verifiedOn', { date: dateOf(contact.exchangeTimestamp) })
        : t('personDetail.verified');
    case 'Pending':
      return t('personDetail.pending');
    case 'Failed':
      return t('personDetail.failed');
    case 'Unverified':
      return t('personDetail.unverified');
  }
}

function ContactPicture({ contact }: { readonly contact: Contact }): ReactNode {
  const { profileImage, animal, name } = contact.businessCard;
  const source = profileImage
    ? { uri: `data:image/png;base64,${profileImage}` }
    : animal
      ? animalImageSource(animal)
      : undefined;
  if (source === undefined) return <PageAvatar avatar={null} displayName={name} size={92} />;
  return <Image source={source} style={{ width: 92, height: 92, borderRadius: Radius.pill }} resizeMode="cover" />;
}

function trimmed(value: string | undefined): string | null {
  const text = value?.trim() ?? '';
  return text.length > 0 ? text : null;
}
