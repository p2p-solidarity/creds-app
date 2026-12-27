/** Contacts tab — creds mock v3, backed only by persisted contact data. */
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View, type RefreshControlProps } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  type SharedValue,
} from 'react-native-reanimated';
import { FlashList } from '@shopify/flash-list';
import ReanimatedSwipeable, {
  SwipeDirection,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import { GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useGestureAutoBackup } from '@/backup';
import { MarkerText } from '@/components/common/MarkerText';
import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { ContactsAddSheet } from '@/components/people/ContactsAddSheet';
import { ContactsActivitySections } from '@/components/people/ContactsActivitySections';
import {
  ContactSectionHeader,
  flattenContactSections,
  groupContactsByMonth,
} from '@/components/people/ContactsList';
import { DeleteContactsSheet } from '@/components/people/DeleteContactsSheet';
import { DeletePersonSheet } from '@/components/people/DeletePersonSheet';
import { ManualContactEntrySheet } from '@/components/people/ManualContactEntrySheet';
import { PeopleSearchField } from '@/components/people/PeopleSearchField';
import { MergeSuggestionCard } from '@/components/people/MergeSuggestionCard';
import { TagFilter } from '@/components/people/TagFilter';
import { TagPeopleSheet } from '@/components/people/TagPeopleSheet';
import { PersonRow } from '@/components/people/PersonRow';
import { EmbeddedDetail, usePeopleListWidth, usePeopleSplit, type PeopleSelection } from '@/components/people/peopleSplit';
import SavedPageDetail from '../../people/profile/[did]';
import DeclaredDetail from '../../people/declared/[id]';
import ContactDetailScreen from '../../people/[id]';
import { LinkPageImportSheet, type LinkPageImportResult } from '@/components/profile/LinkPageImportSheet';
import { ThemedButton, ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { ContentWidth, TAB_BAR_CLEARANCE } from '@/constants/layout';
import { Radius } from '@/constants/radius';
import { useThemeColors } from '@/constants/useThemeColors';
import { useTranslation } from '@/i18n';
import { useTabSurface } from '@/navigation/tabSurface';
import { useStatusBarStyle } from '@/navigation/useStatusBarStyle';
import { useContactStore } from '@/contacts/repository';
import { shareContactVCard } from '@/contacts/shareContactVCard';
import { haptic } from '@/feedback/haptics';
import { pushToast } from '@/feedback/toast';
import { useMarker } from '@/page/marker';
import {
  useCheckPageUsernames,
  useMergeSuggestions,
  personTags,
  tagsByUse,
  usePeople,
  type Person,
} from '@/people/person';
import { useProfileSnapshotStore } from '@/people/profileSnapshots';
import { setPersonTags } from '@/people/tagPeople';
import { usePagesPullRefresh } from '@/people/usePagesPullRefresh';
import { usePeopleScreen } from '@/people/usePeopleScreen';
import { capabilities } from '@/platform/distribution';
import { usePreferences } from '@/settings/preferences';

const GUTTER = 20;

export default function PeopleTab() {
  const { t, i18n } = useTranslation();
  const c = useThemeColors();
  const { loading, error, refresh, retry } = usePeopleScreen();
  const removeContact = useContactStore((s) => s.remove);
  const removePage = useProfileSnapshotStore((s) => s.remove);
  const loadDetail = useContactStore((s) => s.loadDetail);
  const upsertDeclared = useProfileSnapshotStore((s) => s.upsertDeclared);
  const people = usePeople();
  const savedPageCount = useMemo(() => people.filter((p) => p.page !== null).length, [people]);
  const pullRefresh = usePagesPullRefresh(savedPageCount);
  const mergeSuggestions = useMergeSuggestions(people);
  useCheckPageUsernames(people);
  const backupEnabled = usePreferences((s) => s.backupEnabled);
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { edit } = useLocalSearchParams<{ edit?: string }>();

  const [searchQuery, setSearchQuery] = useState('');
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [manualSheetOpen, setManualSheetOpen] = useState(false);
  const [linkPageSheetOpen, setLinkPageSheetOpen] = useState(false);
  const [deleteSheetOpen, setDeleteSheetOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [tagSheetOpen, setTagSheetOpen] = useState(false);
  const [tag, setTag] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(() => new Set());

  const tags = useMemo(() => tagsByUse(people), [people]);
  // A tag whose last person was untagged falls back to everyone.
  const activeTag = tag !== null && tags.includes(tag) ? tag : null;

  // Every selectable row, keyed like the list.
  const selectableItems = useMemo(
    () => flattenContactSections(groupContactsByMonth(people, '', null), false)
      .flatMap((item) => (item.kind === 'header' ? [] : [item])),
    [people],
  );
  const filteredSections = useMemo(
    () => groupContactsByMonth(people, searchQuery, activeTag),
    [people, searchQuery, activeTag],
  );
  const searching = searchQuery.trim().length > 0;
  const filteredListItems = useMemo(
    () => flattenContactSections(filteredSections, !searching),
    [filteredSections, searching],
  );
  const selectedItems = useMemo(
    () => selectableItems.filter((item) => selectedIds.has(item.key)),
    [selectableItems, selectedIds],
  );
  const selectedContacts = useMemo(
    () => selectedItems.flatMap((item) => (item.person.contact ? [item.person.contact] : [])),
    [selectedItems],
  );
  const allSelected =
    selectableItems.length > 0 && selectableItems.every((item) => selectedIds.has(item.key));

  useEffect(() => {
    if (edit === '1' && selectableItems.length > 0) setEditMode(true);
  }, [edit, selectableItems.length]);

  // The batch bar takes the bottom edge, so the tab bar steps aside.
  useEffect(() => {
    navigation.setOptions({ tabBarStyle: editMode ? { display: 'none' } : undefined });
  }, [editMode, navigation]);

  const split = usePeopleSplit();
  const listWidth = usePeopleListWidth();
  const [splitSelection, setSplitSelection] = useState<PeopleSelection | null>(null);

  const exitEditMode = () => {
    setEditMode(false);
    setSelectedIds(new Set());
  };

  const onOpenPerson = (person: Person) => {
    if (editMode) {
      toggleSelected(person.key);
      return;
    }
    if (split) {
      const next = selectionOf(person);
      if (next) setSplitSelection(next);
      return;
    }
    if (person.page) {
      router.push({ pathname: '/people/profile/[did]', params: { did: person.page.did } });
    } else if (person.declared) {
      router.push({ pathname: '/people/declared/[id]', params: { id: person.declared.id } });
    } else if (person.contact) {
      router.push({ pathname: '/people/[id]', params: { id: person.contact.id, name: person.contact.name } });
    }
  };

  const toggleSelected = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const onLongPressItem = (key: string) => {
    // The row owns the long-press haptic; this handler owns selection state.
    if (!editMode) {
      setEditMode(true);
      setSelectedIds(new Set([key]));
      return;
    }
    toggleSelected(key);
  };

  /** Removes every stored part of a person: the saved Page and the merged or
   *  manual contact. */
  const deletePerson = async (person: Person): Promise<void> => {
    const snapshot = person.page ?? person.declared;
    if (snapshot && !removePage(snapshot)) throw new Error('page delete refused');
    if (person.contact) await removeContact(person.contact.id);
  };

  // One person: the same sheet as their detail screen, the name and a red Delete.
  const [deleteTarget, setDeleteTarget] = useState<Person | null>(null);
  const onDeletePerson = (person: Person) => { setDeleteTarget(person); };
  const confirmDeletePerson = (person: Person) => {
    void (async () => {
      try {
        await deletePerson(person);
        haptic('success');
        refresh();
      } catch {
        haptic('error');
        pushToast(t('peopleList.deleteFailed'), 'error');
      }
    })();
  };

  const onBatchDelete = (): void => {
    if (selectedItems.length === 0) return;
    setDeleteSheetOpen(true);
  };

  const confirmBatchDelete = (): void => {
    const items = selectedItems;
    if (deleting || items.length === 0) return;
    setDeleting(true);
    void (async () => {
      try {
        for (const item of items) await deletePerson(item.person);
        haptic('success');
        pushToast(
          items.length === 1
            ? t('peopleList.contactDeleted')
            : t('peopleList.deletedCount', { count: items.length }),
          'success',
          2000,
        );
        setDeleteSheetOpen(false);
        exitEditMode();
        refresh();
      } catch {
        pushToast(t('peopleList.deleteFailed'), 'error');
      } finally {
        setDeleting(false);
      }
    })();
  };

  const onTagSelected = (next: readonly string[]): void => {
    if (next.length === 0) return;
    const targets = selectedItems;
    void (async () => {
      try {
        for (const { person } of targets) {
          await setPersonTags(person, [...new Set([...personTags(person), ...next])]);
        }
        haptic('success');
        pushToast(t('peopleList.taggedCount', { count: targets.length }), 'success', 2000);
        exitEditMode();
      } catch {
        haptic('error');
        pushToast(t('peopleList.tagFailed'), 'error');
      }
    })();
  };

  const onExportVCard = (): void => {
    // vCard export covers contacts only; a saved Page has no vCard fields.
    const ids = selectedContacts.map((contact) => contact.id);
    if (exporting || ids.length === 0) return;
    setExporting(true);
    void (async () => {
      try {
        await shareContactVCard(ids, loadDetail, t('peopleList.exportVCard'));
        pushToast(t('peopleList.exported', { count: ids.length }), 'success', 2000);
        exitEditMode();
      } catch {
        pushToast(t('peopleList.exportFailed'), 'error');
      } finally {
        setExporting(false);
      }
    })();
  };

  const backupGesture = useGestureAutoBackup({
    onComplete: () => { pushToast(t('peopleList.backedUp'), 'success', 2000); },
    onError: () => { pushToast(t('peopleList.backupFailed'), 'error'); },
  });

  const empty = !error && !loading && people.length === 0;
  // The empty scene is a daylight drawing in either theme; the tab bar over it follows.
  useTabSurface('people/index', empty ? 'light' : null);
  const body = (
    <View className="flex-1">
      {empty ? <EmptyScene refreshControl={pullRefresh}
        activity={<ContactsActivitySections onContactAdded={refresh} scheme="light" />}
        onScan={capabilities.qrScanner ? () => { router.push('/scan'); } : null}
        onImportPhone={() => { router.push('/contacts/import-phone'); }}
      /> : null}
      <ContactsHeader
        editMode={editMode}
        hasContacts={selectableItems.length > 0}
        titled={!empty}
        allSelected={allSelected}
        count={selectedItems.length}
        onAdd={() => { setAddSheetOpen(true); }}
        onEnterEditMode={() => { setEditMode(true); }}
        onExitEditMode={exitEditMode}
        onToggleSelectAll={() => {
          setSelectedIds(allSelected ? new Set() : new Set(selectableItems.map((item) => item.key)));
        }}
      />

      <ContactsAddSheet
        visible={addSheetOpen}
        onClose={() => { setAddSheetOpen(false); }}
        onScan={() => { router.push('/scan'); }}
        onEnterManually={() => { setManualSheetOpen(true); }}
        onImportPhone={() => { router.push('/contacts/import-phone'); }}
        onImportVcf={() => { router.push('/contacts/import-vcf'); }}
        onImportPage={() => { setLinkPageSheetOpen(true); }}
      />

      <ManualContactEntrySheet
        visible={manualSheetOpen}
        onClose={() => { setManualSheetOpen(false); }}
        onSaved={() => { refresh(); }}
      />

      <LinkPageImportSheet
        visible={linkPageSheetOpen}
        title={t('peopleList.pasteLinkPage')}
        confirmLabel={t('peopleList.declaredImportConfirm')}
        onClose={() => { setLinkPageSheetOpen(false); }}
        onImport={(result: LinkPageImportResult) => {
          const snapshot = upsertDeclared(result.sourceUrl, result.title, result.links);
          haptic('success');
          pushToast(t('peopleList.declaredSaved'), 'success');
          router.push({ pathname: '/people/declared/[id]', params: { id: snapshot.id } });
        }}
      />

      {tagSheetOpen ? (
        <TagPeopleSheet
          known={tags}
          initial={[]}
          onClose={() => { setTagSheetOpen(false); }}
          onSave={onTagSelected}
        />
      ) : null}

      {deleteTarget !== null ? (
        <DeletePersonSheet
          name={deleteTarget.name}
          onDelete={() => { confirmDeletePerson(deleteTarget); }}
          onClose={() => { setDeleteTarget(null); }}
        />
      ) : null}

      <DeleteContactsSheet
        visible={deleteSheetOpen}
        names={selectedItems.map((item) => ({ key: item.key, name: item.person.name }))}
        deleting={deleting}
        onConfirm={confirmBatchDelete}
        onClose={() => { setDeleteSheetOpen(false); }}
      />

      {empty ? null : error ? (
        <ContactsLoadError onRetry={retry} />
      ) : loading ? (
        <LoadingState />
      ) : (
        <>
          <View style={{ paddingHorizontal: GUTTER, paddingTop: 8, paddingBottom: 4 }}>
            <PeopleSearchField value={searchQuery} onChangeText={setSearchQuery} />
          </View>
          {editMode ? null : <TagFilter tags={tags} value={activeTag} onChange={setTag} />}
          <FlashList
            data={filteredListItems}
            keyExtractor={(item) => item.key}
            getItemType={(item) => item.kind}
            contentContainerStyle={{
              paddingHorizontal: GUTTER,
              paddingTop: 8,
              paddingBottom: editMode ? 24 : TAB_BAR_CLEARANCE,
            }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            refreshControl={editMode ? undefined : pullRefresh}
            extraData={{ editMode, selectedIds }}
            ListHeaderComponent={editMode || searching || activeTag !== null ? null : (
              <View>
                <ContactsActivitySections onContactAdded={refresh} />
                {mergeSuggestions[0] ? <MergeSuggestionCard suggestion={mergeSuggestions[0]} /> : null}
              </View>
            )}
            ListEmptyComponent={
              <ThemedText variant="titleLarge" style={{ textAlign: 'center', paddingTop: 112 }}>
                {t('peopleList.noMatch')}
              </ThemedText>
            }
            renderItem={({ item }) => (
              // No Reanimated `entering` here: inside a FlashList v2 cell it
              // pins the row to the cell's first, estimated frame, so a lone
              // contact drew far below its section header (2026-11-01).
              <View>
                {item.kind === 'header' ? (
                  <ContactSectionHeader month={item.month} language={i18n.language} />
                ) : (
                  <SwipeToDelete
                    enabled={!editMode}
                    onDelete={() => { onDeletePerson(item.person); }}>
                    <PersonRow
                      person={item.person}
                      selectionMode={editMode}
                      selected={selectedIds.has(item.key)}
                      onPress={() => { onOpenPerson(item.person); }}
                      onLongPress={() => { onLongPressItem(item.key); }}
                    />
                  </SwipeToDelete>
                )}
              </View>
            )}
          />
          {editMode ? (
            <BatchActionBar
              count={selectedItems.length}
              contactCount={selectedContacts.length}
              onTag={() => { setTagSheetOpen(true); }}
              onDelete={onBatchDelete}
              onExport={onExportVCard}
              exporting={exporting}
            />
          ) : null}
        </>
      )}
    </View>
  );

  const list = (
    <View className="flex-1 bg-pageBg" style={{ paddingTop: insets.top, backgroundColor: empty ? Colors.sceneGround : c.pageBg }}>
      {backupEnabled ? (
        <GestureDetector gesture={backupGesture}>{body}</GestureDetector>
      ) : (
        body
      )}
    </View>
  );
  if (!split) return list;
  return (
    <View className="flex-1 flex-row bg-pageBg">
      <View style={{ width: listWidth, borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: c.divider }}>{list}</View>
      <View style={{ flex: 1 }}>
        <SplitDetail selection={splitSelection} />
      </View>
    </View>
  );
}

function selectionOf(person: Person): PeopleSelection | null {
  if (person.page) return { kind: 'page', did: person.page.did };
  if (person.declared) return { kind: 'declared', id: person.declared.id };
  if (person.contact) return { kind: 'contact', id: person.contact.id, name: person.contact.name };
  return null;
}

/** The right pane: the same screens the phone pushes, keyed so each person mounts fresh. */
function SplitDetail({ selection }: { readonly selection: PeopleSelection | null }): ReactNode {
  const { t } = useTranslation();
  if (selection === null) {
    return (
      <View className="flex-1 items-center justify-center gap-2 px-8">
        <SfIcon name="person.2" size={32} color={Colors.text3} />
        <ThemedText variant="bodyMedium" tone="secondary" style={{ textAlign: 'center' }}>{t('peopleList.splitEmpty')}</ThemedText>
      </View>
    );
  }
  if (selection.kind === 'page') {
    return <EmbeddedDetail key={`p:${selection.did}`} params={{ did: selection.did }}><SavedPageDetail /></EmbeddedDetail>;
  }
  if (selection.kind === 'declared') {
    return <EmbeddedDetail key={`d:${selection.id}`} params={{ id: selection.id }}><DeclaredDetail /></EmbeddedDetail>;
  }
  return <EmbeddedDetail key={`c:${selection.id}`} params={{ id: selection.id, name: selection.name }}><ContactDetailScreen /></EmbeddedDetail>;
}

/**
 * SwipeToDelete — swipe-to-delete around any People row (contact or saved
 * Page). Disabled while selecting so the gesture doesn't fight the
 * multi-select tap target; long-press still enters selection.
 */
function SwipeToDelete({
  enabled,
  onDelete,
  children,
}: {
  readonly enabled: boolean;
  readonly onDelete: () => void;
  readonly children: ReactNode;
}) {
  const c = useThemeColors();
  if (!enabled) return children;

  return (
    <ReanimatedSwipeable
      // The delete action fills the row from behind; an opaque row hides it
      // until a swipe slides the row aside.
      childrenContainerStyle={{ backgroundColor: c.pageBg }}
      friction={2}
      rightThreshold={48}
      overshootRight={false}
      renderRightActions={(progress) => (
        <SwipeDeleteAction progress={progress} onPress={onDelete} />
      )}
      onSwipeableOpen={(direction) => {
        if (direction === SwipeDirection.RIGHT) haptic('warning');
      }}
    >
      {children}
    </ReanimatedSwipeable>
  );
}

/** Width the row slides aside to uncover the delete button. */
const SWIPE_ACTION_WIDTH = 84;

/**
 * The swipe's delete button: an inset rounded tile (not a full-height red
 * slab) that grows in with the swipe, so a half swipe reads as a hint and a
 * full one as the button.
 */
function SwipeDeleteAction({
  progress,
  onPress,
}: {
  readonly progress: SharedValue<number>;
  readonly onPress: () => void;
}) {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const reveal = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.5, 1], [0, 0.6, 1], 'clamp'),
    transform: [{ scale: reduceMotion ? 1 : interpolate(progress.value, [0, 1], [0.82, 1], 'clamp') }],
  }));
  return (
    <View style={{ width: SWIPE_ACTION_WIDTH, paddingVertical: 6, paddingLeft: 6, paddingRight: 16 }}>
      <Animated.View style={[{ flex: 1 }, reveal]}>
        <PressableScale
          fill
          haptic="warning"
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={t('peopleList.deleteContactA11y')}
          style={{
            flex: 1,
            borderRadius: Radius.card,
            backgroundColor: Colors.destructive,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 3,
          }}
        >
          <SfIcon name="trash" size={17} color={Colors.invertedButtonText} />
          <ThemedText variant="caption" style={{ color: Colors.invertedButtonText, fontSize: 11 }}>
            {t('peopleList.delete')}
          </ThemedText>
        </PressableScale>
      </Animated.View>
    </View>
  );
}

function BatchActionBar({
  count,
  contactCount,
  onTag,
  onDelete,
  onExport,
  exporting,
}: {
  readonly count: number;
  readonly contactCount: number;
  readonly onTag: () => void;
  readonly onDelete: () => void;
  readonly onExport: () => void;
  readonly exporting: boolean;
}) {
  const { t } = useTranslation();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const nothing = count === 0 || exporting;
  return (
    <View
      className="flex-row"
      style={{ gap: 10, paddingHorizontal: GUTTER, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 12), borderTopWidth: 1, borderTopColor: c.divider }}>
      <View style={{ flex: 1 }}>
        <ThemedButton fullWidth size="lg" variant="secondary" label={t('peopleList.tags')} disabled={nothing} onPress={onTag} />
      </View>
      <View style={{ flex: 1 }}>
        <ThemedButton fullWidth size="lg" variant="secondary" label={t('peopleList.delete')} disabled={nothing} onPress={onDelete} />
      </View>
      <View style={{ flex: 1 }}>
        <ThemedButton
          fullWidth
          size="lg"
          label={t('peopleList.export')}
          accessibilityLabel={t('peopleList.exportVCard')}
          loading={exporting}
          disabled={contactCount === 0}
          onPress={onExport}
        />
      </View>
    </View>
  );
}

function ContactsHeader({
  editMode,
  hasContacts,
  titled,
  allSelected,
  count,
  onAdd,
  onEnterEditMode,
  onExitEditMode,
  onToggleSelectAll,
}: {
  readonly editMode: boolean;
  readonly hasContacts: boolean;
  /** `false` on the empty scene, which carries its own title. */
  readonly titled: boolean;
  readonly allSelected: boolean;
  readonly count: number;
  readonly onAdd: () => void;
  readonly onEnterEditMode: () => void;
  readonly onExitEditMode: () => void;
  readonly onToggleSelectAll: () => void;
}) {
  const { t } = useTranslation();
  const selectAll = allSelected ? t('peopleList.deselectAll') : t('peopleList.selectAll');
  return (
    <View className="flex-row items-center" style={{ height: 56, paddingHorizontal: GUTTER }}>
      {titled ? (
        <HeaderAction
          label={editMode ? selectAll : t('peopleList.select')}
          onPress={editMode ? onToggleSelectAll : onEnterEditMode}
          disabled={!hasContacts}
          align="left"
        />
      ) : null}
      <ThemedText
        variant="titleMedium"
        accessibilityRole="header"
        numberOfLines={1}
        tabularNums
        style={{ flex: 1, textAlign: 'center', fontSize: 18 }}>
        {!titled ? '' : editMode ? t('peopleList.countSelected', { count }) : t('peopleList.title')}
      </ThemedText>
      {editMode ? (
        <HeaderAction label={t('peopleList.cancel')} onPress={onExitEditMode} align="right" />
      ) : (
        <HeaderAction label={t('peopleList.add')} onPress={onAdd} align="right" icon="plus" ink={titled ? undefined : Colors.markerInk} />
      )}
    </View>
  );
}

function HeaderAction({
  label,
  onPress,
  disabled = false,
  align,
  icon,
  ink,
}: {
  readonly label: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
  readonly align: 'left' | 'right';
  readonly icon?: 'plus';
  /** For the scene, which stays light in dark mode. */
  readonly ink?: string;
}) {
  const c = useThemeColors();
  return (
    <PressableScale
      haptic="tap"
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        width: 96,
        minHeight: 44,
        justifyContent: 'center',
        alignItems: align === 'left' ? 'flex-start' : 'flex-end',
        opacity: disabled ? 0.4 : 1,
      }}
    >
      {icon === 'plus' ? (
        <SfIcon name="plus" size={22} color={ink ?? c.primaryBlue} />
      ) : (
        <ThemedText variant="bodyMedium" numberOfLines={1} style={{ fontSize: 16, color: c.primaryBlue }}>
          {label}
        </ThemedText>
      )}
    </PressableScale>
  );
}

function EmptyScene({
  activity,
  refreshControl,
  onScan,
  onImportPhone,
}: {
  readonly activity: ReactNode;
  readonly refreshControl: ReactElement<RefreshControlProps> | undefined;
  /** `null` in a build without the camera. */
  readonly onScan: (() => void) | null;
  readonly onImportPhone: () => void;
}) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  useStatusBarStyle('dark');
  const marker = useMarker();
  return (
    // The scene is a daylight drawing, so this screen stays light in dark mode.
    <View style={[StyleSheet.absoluteFill, { top: -insets.top, backgroundColor: Colors.sceneGround }]}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '57%' }}>
        <Image
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          source={require('../../../assets/illustrations/lighthouse-garden.jpg') as number}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition={{ right: 0, top: '60%' }}
          accessible={false}
        />
        <LinearGradient
          colors={[Colors.sceneGround, Colors.sceneGroundClear]}
          style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '34%' }}
        />
      </View>
      <ScrollView
        refreshControl={refreshControl}
        contentContainerStyle={{ paddingTop: insets.top + 76, paddingHorizontal: GUTTER, paddingBottom: TAB_BAR_CLEARANCE }}>
        <View style={{ width: '100%', maxWidth: ContentWidth.form, alignSelf: 'center', gap: 26 }}>
          <MarkerText marker={marker} variant="headlineLarge" header style={{ fontSize: 30 }}>{t('peopleList.emptyTitle')}</MarkerText>
          <View style={{ gap: 10 }}>
            {onScan ? <ThemedButton fullWidth size="lg" scheme="light" label={t('peopleList.scanQr')} onPress={onScan} /> : null}
            <ThemedButton fullWidth size="lg" variant="secondary" scheme="light" label={t('peopleList.importFromPhone')} onPress={onImportPhone} />
          </View>
          {activity}
        </View>
      </ScrollView>
    </View>
  );
}

function LoadingState() {
  return (
    <View className="flex-1 items-center justify-center">
      <ActivityIndicator color={Colors.text2} />
    </View>
  );
}

function ContactsLoadError({ onRetry }: { readonly onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <View className="flex-1 items-center justify-center gap-3 px-8 py-10">
      <SfIcon name="exclamationmark.triangle" size={36} color={Colors.warning} />
      <ThemedText variant="titleMedium" style={{ textAlign: 'center' }}>
        {t('peopleList.loadErrorTitle')}
      </ThemedText>
      <ThemedText variant="bodyMedium" tone="secondary" style={{ textAlign: 'center' }}>
        {t('peopleList.loadErrorBody')}
      </ThemedText>
      <View className="w-full pt-3">
        <ThemedButton fullWidth label={t('peopleList.tryAgain')} onPress={onRetry} />
      </View>
    </View>
  );
}
