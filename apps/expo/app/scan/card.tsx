/**
 * A scanned or linked card, full screen: what it says, that nobody vouched for
 * it, and two ways to keep it. Scanner provenance, verification status and the
 * sealed reply route stay attached until the contact is saved.
 */
import { Redirect, router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { buildContactFromReceivedCard, useReceivedCard } from '@/cards/receivedCard';
import { PeerAvatar } from '@/components/cards/PeerAvatar';
import { PageHeaderAction } from '@/components/me/PageHeaderAction';
import { sourceName } from '@/components/people/contactSource';
import { FactRow } from '@/components/people/FactRow';
import { PageAvatar } from '@/components/people/PageAvatar';
import { PersonIdentity } from '@/components/people/PersonLayout';
import { ThemedButton } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { useContactStore } from '@/contacts/repository';
import { haptic } from '@/feedback/haptics';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import { PRIMARY_TAB_HREFS } from '@/navigation/primaryTabs';
import { safeBack } from '@/navigation/safeBack';
import { maybeBootstrapCardSubscription } from '@/people/cardSubscriptionBootstrap';
import { uuid } from '@solidarity/shared';
import type { BusinessCard, VerificationStatus } from '@solidarity/shared';

const STATUS_KEY = {
  Verified: 'receivedCard.status.verified',
  Pending: 'receivedCard.status.pending',
  Failed: 'receivedCard.status.failed',
  Unverified: 'receivedCard.status.unverified',
} as const satisfies Record<VerificationStatus, string>;

export default function ScannedCardScreen(): ReactNode {
  const card = useReceivedCard((s) => s.card);
  const dismiss = useReceivedCard((s) => s.dismiss);
  useEffect(() => dismiss, [dismiss]);
  return card === null ? <Redirect href="/" /> : <ReceivedCard card={card} />;
}

function ReceivedCard({ card }: { readonly card: BusinessCard }): ReactNode {
  const { verificationStatus, source, sealedRoute, notes, nostrPointer } = useReceivedCard.getState();
  const upsert = useContactStore((s) => s.upsert);
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async (showMine: boolean): Promise<void> => {
    if (isSaved || saving) return;
    const contact = buildContactFromReceivedCard({
      id: uuid(),
      card,
      receivedAt: new Date(),
      source,
      verificationStatus,
      sealedRoute,
      ...(notes === undefined ? {} : { notes }),
    });
    setSaving(true);
    try {
      await upsert(contact);
      setIsSaved(true);
      // §3.3 card-wire bootstrap: silent refresh of an ALREADY-saved
      // verified page through the sender's attested npub. Fire-and-forget;
      // never creates a person, never blocks or fails the save.
      maybeBootstrapCardSubscription(nostrPointer);
      haptic('success');
      pushToast(t('receivedCard.savedToast', { name: card.name }), 'success');
      if (showMine) {
        router.dismissTo(PRIMARY_TAB_HREFS.present);
      } else {
        safeBack();
      }
    } catch {
      haptic('error');
      pushToast(t('receivedCard.saveFailed'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const lines = [card.title, card.company].filter((line): line is string => (line ?? '').trim() !== '');
  const facts = [
    { label: t('personDetail.phone'), value: card.phone },
    { label: t('personDetail.email'), value: card.email },
    { label: t('receivedCard.source'), value: sourceName(source, t) },
    { label: t('receivedCard.status'), value: t(STATUS_KEY[verificationStatus]) },
  ].filter((fact): fact is { label: string; value: string } => (fact.value ?? '').trim() !== '');

  return (
    <View className="flex-1 bg-pageBg" style={{ paddingTop: insets.top + 8, paddingHorizontal: 20, paddingBottom: insets.bottom + 12 }}>
      <View className="flex-row justify-end">
        <PageHeaderAction icon="xmark" label={t('common.close')} onPress={() => { safeBack(); }} />
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: 26, paddingBottom: 24, gap: 28 }}>
        <PersonIdentity
          avatar={
            card.animal ? (
              <PeerAvatar animal={card.animal} size={92} ringColor={Colors.accentRose} />
            ) : (
              <PageAvatar avatar={null} displayName={card.name} size={92} />
            )
          }
          name={card.name}
          lines={lines}
        />
        <View>
          {facts.map((fact, index) => (
            <FactRow key={fact.label} label={fact.label} value={fact.value} last={index === facts.length - 1} />
          ))}
        </View>
      </ScrollView>
      <View style={{ gap: 10 }}>
        <ThemedButton size="lg" fullWidth label={t('scanFound.add')} loading={saving} disabled={isSaved} onPress={() => { void handleSave(false); }} />
        <ThemedButton
          size="lg"
          fullWidth
          variant="secondary"
          label={t('receivedCard.addAndShow')}
          disabled={isSaved || saving}
          onPress={() => { void handleSave(true); }}
        />
      </View>
    </View>
  );
}
