import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { ModalSheet, sheetTopInset } from '@/components/common/ModalSheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/common/PressableScale';
import { PersonAvatar } from '@/components/people/PersonRow';
import { PrivateRequestsRow, WaitingRow } from '@/components/privateExchange/PrivateRequestsRow';
import { SfIcon } from '@/components/icons/SfIcon';
import { ThemedButton, ThemedSurface, ThemedText } from '@/components/themed';
import { Colors, type ThemeScheme } from '@/constants/Colors';
import { themeColorsFor, useThemeColors } from '@/constants/useThemeColors';
import { contactFromLeaveCard, useLeaveCardStore } from '@/contacts/leaveCardInbox';
import { useContactStore } from '@/contacts/repository';
import { useRecentUpdatesStore, type RecentProfileChange } from '@/contacts/recentUpdates';
import { haptic } from '@/feedback/haptics';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import { usePeople } from '@/people/person';

export function ContactsActivitySections({
  onContactAdded,
  scheme,
}: {
  readonly onContactAdded: () => void;
  readonly scheme?: ThemeScheme;
}): ReactNode {
  const { t } = useTranslation();
  const [inboxOpen, setInboxOpen] = useState(false);
  const pending = useLeaveCardStore((state) => state.pending);
  const pendingStatus = useLeaveCardStore((state) => state.status);

  return (
    <View>
      <RecentUpdates scheme={scheme} />
      <PrivateRequestsRow scheme={scheme} />
      {pendingStatus === 'ready' && pending.length > 0 ? (
        <WaitingRow
          icon="square.and.arrow.down"
          label={t('peopleList.pendingTitle')}
          count={pending.length}
          accessibilityLabel={t('peopleList.pendingReview')}
          scheme={scheme}
          onPress={() => { setInboxOpen(true); }}
        />
      ) : null}

      <PendingLeaveCardsSheet
        visible={inboxOpen}
        onClose={() => { setInboxOpen(false); }}
        onContactAdded={onContactAdded}
      />
    </View>
  );
}

const UPDATE_AVATAR = 62;

/** People whose saved Page changed, latest first, one entry each. */
function RecentUpdates({ scheme }: { readonly scheme?: ThemeScheme }): ReactNode {
  const { t } = useTranslation();
  const app = useThemeColors();
  const c = scheme === undefined ? app : themeColorsFor(scheme);
  const events = useRecentUpdatesStore((state) => state.events);
  const status = useRecentUpdatesStore((state) => state.status);
  const enabled = useRecentUpdatesStore((state) => state.enabled);
  const people = usePeople();
  const latest = useMemo(() => {
    const byDid = new Map(people.flatMap((person) => (person.page ? [[person.page.did, person] as const] : [])));
    const seen = new Set<string>();
    return [...events]
      .sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt))
      .flatMap((event) => {
        const person = byDid.get(event.did);
        if (!person || seen.has(event.did)) return [];
        seen.add(event.did);
        return [{ event, person }];
      });
  }, [events, people]);
  if (status !== 'ready' || !enabled || latest.length === 0) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={t('peopleList.recentUpdates')}
      // Bleeds past the list's own gutter so avatars scroll off the edge.
      style={{ marginHorizontal: -20, borderBottomWidth: 1, borderBottomColor: c.divider }}
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 16, gap: 18 }}>
      {latest.map(({ event, person }) => {
        const what = t('peopleList.updatedWhat', { changes: changeSummary(event.changes, t) });
        return (
          <PressableScale
            key={event.id}
            haptic="tap"
            onPress={() => { router.push({ pathname: '/people/profile/[did]', params: { did: event.did } }); }}
            accessibilityRole="button"
            accessibilityLabel={`${person.name}, ${what}`}
            style={{ width: 70, alignItems: 'center', gap: 2 }}>
            <PersonAvatar person={person} size={UPDATE_AVATAR} />
            <ThemedText
              variant="label"
              numberOfLines={1}
              style={{ marginTop: 5, ...(scheme === undefined ? {} : { color: c.text1 }) }}>
              {person.name}
            </ThemedText>
            <ThemedText
              variant="caption"
              tone="secondary"
              numberOfLines={1}
              style={scheme === undefined ? undefined : { color: c.text2 }}>
              {what}
            </ThemedText>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

type Translate = ReturnType<typeof useTranslation>['t'];

function changeSummary(changes: readonly RecentProfileChange[], t: Translate): string {
  return changes.map((change) => t(`peopleList.update.${change}`)).join(t('peopleList.updateJoiner'));
}

function PendingLeaveCardsSheet({
  visible,
  onClose,
  onContactAdded,
}: {
  readonly visible: boolean;
  readonly onClose: () => void;
  readonly onContactAdded: () => void;
}): ReactNode {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const pending = useLeaveCardStore((state) => state.pending);
  const accept = useLeaveCardStore((state) => state.accept);
  const skip = useLeaveCardStore((state) => state.skip);
  const block = useLeaveCardStore((state) => state.block);
  const upsert = useContactStore((state) => state.upsert);
  const [savingId, setSavingId] = useState<string | null>(null);

  const addCard = (id: string): void => {
    const card = pending.find((candidate) => candidate.id === id);
    if (!card || savingId) return;
    setSavingId(id);
    void (async () => {
      try {
        await upsert(contactFromLeaveCard(card));
        if (!accept(id)) throw new Error('Could not remove pending card');
        haptic('success');
        pushToast(t('peopleList.cardAdded', { name: card.name }), 'success');
        onContactAdded();
      } catch {
        haptic('error');
        pushToast(t('peopleList.cardAddFailed'), 'error');
      } finally {
        setSavingId(null);
      }
    })();
  };

  return (
    <ModalSheet
      visible={visible}
      onRequestClose={onClose}>
      <View className="flex-1 bg-pageBg" style={{ paddingTop: sheetTopInset(insets.top) }}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24, gap: 14 }}>
          <View className="flex-row items-center justify-between">
            <ThemedText variant="titleLarge">{t('peopleList.pendingTitle')}</ThemedText>
            <ThemedButton label={t('common.close')} size="md" variant="secondary" onPress={onClose} />
          </View>

          {pending.length === 0 ? (
            <ThemedSurface variant="outlined" className="items-center gap-2 py-8">
              <SfIcon name="square.and.arrow.down" size={28} color={Colors.text3} />
              <ThemedText variant="titleMedium">{t('peopleList.noCardsPending')}</ThemedText>
              <ThemedText variant="bodySmall" tone="secondary" style={{ textAlign: 'center' }}>
                {t('peopleList.noCardsPendingBody')}
              </ThemedText>
            </ThemedSurface>
          ) : pending.map((card) => (
            <ThemedSurface
              key={card.id}
              variant="card"
              className="gap-3 p-4"
            >
              <View className="gap-1">
                <ThemedText variant="bodyMedium">{card.name}</ThemedText>
                <ThemedText variant="bodySmall" tone="secondary">{card.contact}</ThemedText>
                {card.message ? <ThemedText variant="caption" tone="secondary">{card.message}</ThemedText> : null}
              </View>
              <View className="flex-row flex-wrap gap-2">
                <ThemedButton
                  label={t('peopleList.pendingAdd')}
                  size="md"
                  loading={savingId === card.id}
                  onPress={() => { addCard(card.id); }}
                />
                <ThemedButton
                  label={t('peopleList.pendingSkip')}
                  size="md"
                  variant="secondary"
                  disabled={savingId !== null}
                  onPress={() => { skip(card.id); }}
                />
                <ThemedButton
                  label={t('peopleList.pendingBlock')}
                  size="md"
                  variant="destructive"
                  disabled={savingId !== null}
                  onPress={() => { block(card.id); }}
                />
              </View>
            </ThemedSurface>
          ))}
        </ScrollView>
      </View>
    </ModalSheet>
  );
}
