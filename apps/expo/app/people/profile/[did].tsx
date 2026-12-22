/**
 * A person whose contact is a saved creds Page — alone, or merged with a manual
 * contact (`VerifiedSnapshot.linkedContactId`). Their Page fills the screen as
 * visitors see it; the user's own note stays in a bar at the bottom, and every
 * other action is behind ⋯.
 *
 * Reads the snapshot store by `did` — no PII in the route. A `did` with no
 * saved snapshot renders the honest not-found state.
 */
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { Platform, ScrollView, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomSheet } from '@/components/common/BottomSheet';
import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { useOpenLink } from '@/components/me/LinkSheet';
import { buildProfileShareModel } from '@/components/me/meProfileModel';
import { PageHeaderAction } from '@/components/me/PageHeaderAction';
import { PageGround } from '@/components/me/PageLivePreview';
import { PageThemeProvider, pageColumn, pageThemeOf } from '@/components/me/PageParts';
import { PageView } from '@/components/me/PageView';
import { EditContactSheet } from '@/components/people/EditContactSheet';
import { PageAvatar } from '@/components/people/PageAvatar';
import { PersonMergeSheet, confirmUnmerge } from '@/components/people/PersonMergeSheet';
import { PersonMoreSheet, type PersonMoreAction } from '@/components/people/PersonMoreSheet';
import { PersonNoteSheet, noteFieldsOf, type NoteTarget } from '@/components/people/PersonNoteSheet';
import { ContactShareSection } from '@/components/privateExchange/ContactShareSection';
import { PassportRequestSection } from '@/components/privateExchange/PassportRequestSection';
import { PageChecksCard } from '@/components/scan/VerifiedProfileView';
import { ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { useThemeColors } from '@/constants/useThemeColors';
import { useContact, useContactStore } from '@/contacts/repository';
import { shareContactVCard } from '@/contacts/shareContactVCard';
import { confirmDialog } from '@/feedback/confirmDialog';
import { haptic } from '@/feedback/haptics';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import { useStatusBarStyle } from '@/navigation/useStatusBarStyle';
import { safeBack } from '@/navigation/safeBack';
import { publicPagePath } from '@/onboarding/publicPageUsername';
import { counterMarker, markerFor, markerForName } from '@/page/marker';
import { createInitialPageDesign } from '@/page/pageDesign';
import { useProfileSnapshot, useProfileSnapshotStore, type VerifiedSnapshot } from '@/people/profileSnapshots';
import { pageSocialClaim, socialTargetForLink, type Contact, type ProfileLink } from '@solidarity/shared';

type Panel = 'more' | 'note' | 'pageNote' | 'share' | 'request' | 'merge' | 'edit';

export default function VerifiedProfileDetailScreen(): ReactNode {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { did } = useLocalSearchParams<{ did: string }>();
  const snapshot = useProfileSnapshot(did);
  if (snapshot) return <SavedPage snapshot={snapshot} />;
  return (
    <View className="flex-1 bg-pageBg" style={{ paddingTop: insets.top + 8, paddingHorizontal: 16 }}>
      <View className="flex-row">
        <PageHeaderAction icon="chevron.left" label={t('personDetail.back')} onPress={() => { safeBack(); }} />
      </View>
      <View className="flex-1 items-center justify-center gap-2 px-8">
        <SfIcon name="questionmark.circle" size={32} color={Colors.text3} />
        <ThemedText variant="bodyMedium" tone="secondary" style={{ textAlign: 'center' }}>
          {t('verifiedPage.notFound')}
        </ThemedText>
      </View>
    </View>
  );
}

function SavedPage({ snapshot }: { readonly snapshot: VerifiedSnapshot }): ReactNode {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  useStatusBarStyle('dark');
  const openLink = useOpenLink();
  const { record } = snapshot;
  const design = useMemo(() => record.page ?? createInitialPageDesign(), [record.page]);
  const linkedId = snapshot.linkedContactId ?? undefined;
  const linkedManifest = useContactStore((s) =>
    linkedId ? s.manifest.find((entry) => entry.id === linkedId) : undefined,
  );
  // A link to a contact deleted elsewhere reads as not merged.
  const contact = useContact(linkedManifest ? linkedId : undefined);
  const removePage = useProfileSnapshotStore((s) => s.remove);
  const removeContact = useContactStore((s) => s.remove);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [found, setFound] = useState<readonly string[]>([]);
  const close = (): void => { setPanel(null); };

  // The checked creds.id name gives the short link; otherwise the Page's
  // self-contained signed fragment. Not the `#nostr:` pointer: a snapshot
  // that arrived by QR gives no proof the owner ever published it.
  const pageUrl = (): string => {
    const model = buildProfileShareModel(record, snapshot.jws, snapshot.handle ?? '');
    return model.usernameUrl ?? model.offlineUrl;
  };
  const onShare = (): void => {
    const url = pageUrl();
    // iOS: url only — with a message too the sheet counts the same link twice.
    const content = Platform.OS === 'ios' ? { url } : { message: url };
    void Share.share({ title: record.displayName, ...content }).catch(() => {
      haptic('error');
      pushToast(t('personDetail.shareFailed'), 'error');
    });
  };
  const onCopy = (): void => {
    void Clipboard.setStringAsync(pageUrl())
      .then(() => {
        haptic('success');
        pushToast(t('meHome.pageUrlCopied'), 'success');
      })
      .catch(() => { pushToast(t('meHome.pageUrlCopyFailed'), 'error'); });
  };

  const onDelete = (): void => {
    void (async () => {
      const ok = await confirmDialog({
        title: t('peopleList.deleteNameTitle', { name: record.displayName }),
        message: linkedManifest ? t('peopleList.deleteMergedMessage') : t('peopleList.deleteOnePageMessage'),
        confirmLabel: t('peopleList.delete'),
        destructive: true,
      });
      if (!ok) return;
      try {
        if (!removePage(snapshot)) throw new Error('page delete refused');
        if (linkedManifest) await removeContact(linkedManifest.id);
        haptic('success');
        pushToast(t('peopleList.contactDeleted'), 'success', 2000);
        safeBack();
      } catch {
        haptic('error');
        pushToast(t('peopleList.deleteFailed'), 'error');
      }
    })();
  };

  const isVerified = (link: ProfileLink): boolean => {
    const target = socialTargetForLink(link.url);
    return target !== null && found.includes(pageSocialClaim(target.platform, target.handle));
  };
  const pageNote: NoteTarget = { kind: 'page', page: snapshot };
  const target: NoteTarget = contact ? { kind: 'contact', contact } : pageNote;
  // Merging leaves the Page's own local details where they were.
  const hasPageDetails = snapshot.phone !== null || snapshot.email !== null || snapshot.note !== null;
  const actions: readonly PersonMoreAction[] = [
    { icon: 'person.text.rectangle', label: t('personDetail.shareMine'), onPress: () => { setPanel('share'); } },
    { icon: 'lock', label: t('personDetail.requestInfo'), onPress: () => { setPanel('request'); } },
    ...(contact ? contactActions(contact, t, () => { setPanel('edit'); }) : []),
    ...(contact && hasPageDetails
      ? [{ icon: 'square.and.pencil' as const, label: t('personDetail.pageNote'), onPress: () => { setPanel('pageNote'); } }]
      : []),
    contact
      ? { icon: 'person.2', label: t('peopleMerge.unmerge'), onPress: () => { void confirmUnmerge(snapshot.did); } }
      : { icon: 'person.2', label: t('personDetail.merge'), onPress: () => { setPanel('merge'); } },
  ];
  const theme = pageThemeOf(design.appearance);
  const marker = markerFor(design.appearance.template);
  const disc = markerForName(record.displayName);

  return (
    <PageThemeProvider appearance={design.appearance}>
      <PageGround appearance={design.appearance} fill>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 28 }} indicatorStyle={theme.onDark ? 'white' : 'black'}>
          <PageView
            record={record}
            blocks={design.blocks}
            appearance={design.appearance}
            address={snapshot.handle === null ? null : publicPagePath(snapshot.handle)}
            avatar={
              <PageAvatar
                avatar={record.avatar ?? null}
                displayName={record.displayName}
                size={92}
                tint={disc === marker ? counterMarker(marker) : disc}
              />
            }
            addressActions={
              <>
                <InkAction icon="doc.on.doc" label={t('present.copyLink')} ink={theme.ink} onPress={onCopy} />
                <InkAction icon="square.and.arrow.up" label={t('personDetail.share')} ink={theme.ink} onPress={onShare} />
              </>
            }
            isVerified={isVerified}
            onPressLink={openLink}
          />
          <View style={pageColumn}>
            <PageChecksCard record={record} onFound={setFound} />
          </View>
        </ScrollView>
        <NoteBar note={noteFieldsOf(target).note} onPress={() => { setPanel('note'); }} />
        <View pointerEvents="box-none" className="flex-row justify-between" style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16 }}>
          <PageHeaderAction icon="chevron.left" label={t('personDetail.back')} onPress={() => { safeBack(); }} />
          <PageHeaderAction icon="ellipsis" label={t('personDetail.more')} onPress={() => { setPanel('more'); }} />
        </View>
      </PageGround>

      <PersonMoreSheet visible={panel === 'more'} actions={actions} onDelete={onDelete} onClose={() => { setPanel((now) => (now === 'more' ? null : now)); }} />
      {panel === 'note' ? <PersonNoteSheet target={target} onClose={close} /> : null}
      {panel === 'pageNote' ? <PersonNoteSheet target={pageNote} onClose={close} /> : null}
      <BottomSheet visible={panel === 'share'} title={t('personDetail.shareMine')} actionLabel={t('common.close')} onClose={close}>
        <ContactShareSection record={record} />
      </BottomSheet>
      <BottomSheet visible={panel === 'request'} title={t('personDetail.requestInfo')} actionLabel={t('common.close')} onClose={close}>
        <PassportRequestSection record={record} />
      </BottomSheet>
      <PersonMergeSheet visible={panel === 'merge'} target={{ kind: 'page', page: snapshot }} onClose={close} />
      {contact ? <EditContactSheet visible={panel === 'edit'} contact={contact} onClose={close} /> : null}
    </PageThemeProvider>
  );
}

function contactActions(contact: Contact, t: ReturnType<typeof useTranslation>['t'], onEdit: () => void): readonly PersonMoreAction[] {
  return [
    { icon: 'square.and.pencil', label: t('personDetail.editContact'), onPress: onEdit },
    {
      icon: 'square.and.arrow.up',
      label: t('personDetail.exportVCard'),
      onPress: () => {
        void shareContactVCard([contact.id], useContactStore.getState().loadDetail, t('personDetail.exportVCard'))
          .catch(() => { pushToast(t('personDetail.shareFailed'), 'error'); });
      },
    },
  ];
}

function InkAction({ icon, label, ink, onPress }: { readonly icon: 'doc.on.doc' | 'square.and.arrow.up'; readonly label: string; readonly ink: string; readonly onPress: () => void }): ReactNode {
  return (
    <PressableScale
      haptic="tap"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <SfIcon name={icon} size={17} color={ink} />
    </PressableScale>
  );
}

/** The app's own strip under someone else's Page, so it keeps the app's colours. */
function NoteBar({ note, onPress }: { readonly note: string; readonly onPress: () => void }): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const empty = note.trim().length === 0;
  return (
    <PressableScale
      haptic="tap"
      scaleTo={1}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={empty ? t('personDetail.tapToAddNote') : `${t('personDetail.noteLabel')}, ${note}`}
      className="flex-row items-center"
      style={{
        gap: 14,
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: Math.max(insets.bottom, 12),
        borderTopWidth: 1,
        borderTopColor: c.primaryBlue,
        backgroundColor: c.pageBg,
      }}>
      <SfIcon name="pencil" size={18} color={c.text1} />
      <View style={{ flex: 1, minHeight: 44, justifyContent: 'center' }}>
        {empty ? null : <ThemedText variant="bodySmall" tone="secondary">{t('personDetail.noteLabel')}</ThemedText>}
        <ThemedText variant="bodyMedium" numberOfLines={1} tone={empty ? 'secondary' : 'primary'} style={{ fontSize: 16 }}>
          {empty ? t('personDetail.tapToAddNote') : note}
        </ThemedText>
      </View>
      <SfIcon name="chevron.right" size={13} color={c.text2} />
    </PressableScale>
  );
}
