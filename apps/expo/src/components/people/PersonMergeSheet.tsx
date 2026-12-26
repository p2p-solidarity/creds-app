/**
 * Merge / unmerge on a person's detail screen. A saved Page merges with a
 * manual contact (and the other way round); the link is all that changes —
 * unmerging gives both back exactly as they were.
 */
import { router } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { BottomSheet } from '@/components/common/BottomSheet';
import { contactSourceDescription } from '@/components/people/contactSource';
import { PersonAvatar, PersonRow, usePersonSubtitle } from '@/components/people/PersonRow';
import { ThemedButton, ThemedSurface, ThemedText } from '@/components/themed';
import { confirmDialog } from '@/feedback/confirmDialog';
import { haptic } from '@/feedback/haptics';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import i18next from 'i18next';
import { mergePairKey, sameNameKey, useMergeDismissals, useMergeSuggestions, usePeople, type Person } from '@/people/person';
import { useProfileSnapshotStore, type VerifiedSnapshot } from '@/people/profileSnapshots';

export type PersonMergeTarget =
  | { readonly kind: 'page'; readonly page: VerifiedSnapshot }
  | { readonly kind: 'contact'; readonly contactId: string; readonly name: string };

export async function confirmUnmerge(did: string): Promise<void> {
  const { t } = i18next;
  const ok = await confirmDialog({
    title: t('peopleMerge.unmergeTitle'),
    message: t('peopleMerge.unmergeMessage'),
    confirmLabel: t('peopleMerge.unmerge'),
  });
  if (!ok) return;
  useProfileSnapshotStore.getState().linkContact(did, null);
  pushToast(t('peopleMerge.unmerged'), 'success', 2000);
}

/** The Page and the hand-entered contact side by side. A lone same-name match
 *  is shown straight away; otherwise the other half is picked from a list first. */
export function PersonMergeSheet({
  target,
  onClose,
}: {
  readonly target: PersonMergeTarget;
  readonly onClose: () => void;
}): ReactNode {
  const { t } = useTranslation();
  const linkContact = useProfileSnapshotStore((s) => s.linkContact);
  const { dismissed, hydrate, dismiss } = useMergeDismissals();
  useEffect(() => { hydrate(); }, [hydrate]);
  const people = usePeople();
  const suggestions = useMergeSuggestions(people);
  const [pickedKey, setPickedKey] = useState<string | null>(null);

  const isTarget = (did: string | undefined, contactId: string | undefined): boolean =>
    target.kind === 'page' ? did === target.page.did : contactId === target.contactId;
  const suggestion = suggestions.find((s) => isTarget(s.page.did, s.contact.id));
  const suggestedKey = suggestion && (target.kind === 'page' ? suggestion.contact.id : `page:${suggestion.page.did}`);
  const self = people.find((p) => isTarget(p.page?.did, p.contact?.id));
  const other = people.find((p) => p.key === (pickedKey ?? suggestedKey));

  const ownName = sameNameKey(target.kind === 'page' ? target.page.record.displayName : target.name);
  // The other kind only, unmerged; same full name first.
  const candidates = useMemo(
    () =>
      people
        .filter((p) => (target.kind === 'page' ? p.contact !== null && p.page === null : p.page !== null && p.contact === null))
        .sort((a, b) => Number(sameNameKey(b.name) === ownName) - Number(sameNameKey(a.name) === ownName)),
    [people, target.kind, ownName],
  );

  const pagePerson = target.kind === 'page' ? self : other;
  const contactPerson = target.kind === 'page' ? other : self;
  const page = pagePerson?.page;
  const contact = contactPerson?.contact;
  const pickTitle = target.kind === 'page' ? t('peopleMerge.pickContact') : t('peopleMerge.pickPage');

  return (
    // Opens once the dismissed pairs are read, so a rejected match never flashes by.
    <BottomSheet
      visible={dismissed !== null}
      title={page && contact ? t('personDetail.merge') : pickTitle}
      actionLabel={t('common.close')}
      onClose={onClose}>
      {(close) =>
        page && contact ? (
          <>
            <View className="flex-row" style={{ gap: 12 }}>
              <MergeCard person={pagePerson} />
              <MergeCard person={contactPerson} />
            </View>
            <View className="flex-row" style={{ gap: 10 }}>
              {/* Wider: "Not the same person" keeps its full size. */}
              <View style={{ flex: 3 }}>
                <ThemedButton
                  size="lg"
                  variant="secondary"
                  fullWidth
                  label={t('peopleMerge.notNow')}
                  onPress={() => {
                    dismiss(mergePairKey(page.did, contact.id));
                    if (candidates.length > 1) setPickedKey(null);
                    else close();
                  }}
                />
              </View>
              <View style={{ flex: 2 }}>
                <ThemedButton
                  size="lg"
                  fullWidth
                  haptic={false}
                  label={t('peopleMerge.merge')}
                  onPress={() => {
                    // Linked after the exit: the pair leaves the list the moment it is linked.
                    close(() => {
                      linkContact(page.did, contact.id);
                      haptic('success');
                      pushToast(t('peopleMerge.merged'), 'success', 2000);
                      if (target.kind === 'contact') {
                        router.replace({ pathname: '/people/profile/[did]', params: { did: page.did } });
                      }
                    });
                  }}
                />
              </View>
            </View>
          </>
        ) : candidates.length === 0 ? (
          <ThemedText variant="bodyMedium" tone="secondary" style={{ paddingVertical: 24, textAlign: 'center' }}>
            {target.kind === 'page' ? t('peopleMerge.noContacts') : t('peopleMerge.noPages')}
          </ThemedText>
        ) : (
          <View>
            {candidates.map((person) => (
              <PersonRow
                key={person.key}
                person={person}
                selectionMode={false}
                selected={false}
                onPress={() => { setPickedKey(person.key); }}
                onLongPress={() => { setPickedKey(person.key); }}
              />
            ))}
          </View>
        )
      }
    </BottomSheet>
  );
}

function MergeCard({ person }: { readonly person: Person }): ReactNode {
  const { t } = useTranslation();
  const known = usePersonSubtitle(person);
  const subtitle = known ?? (person.contact ? contactSourceDescription(person.contact, t) : undefined);
  return (
    <ThemedSurface
      accessible
      accessibilityLabel={subtitle ? `${person.name}, ${subtitle}` : person.name}
      className="items-center"
      style={{ flex: 1, paddingHorizontal: 12, paddingVertical: 18, gap: 10 }}>
      <PersonAvatar person={person} size={66} />
      <View style={{ alignSelf: 'stretch' }}>
        <ThemedText variant="bodyLarge" numberOfLines={2} style={{ fontSize: 16, lineHeight: 22, fontWeight: '500', textAlign: 'center' }}>
          {person.name}
        </ThemedText>
        {subtitle ? (
          <ThemedText variant="bodySmall" tone="secondary" numberOfLines={2} style={{ fontSize: 14, textAlign: 'center' }}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
    </ThemedSurface>
  );
}
