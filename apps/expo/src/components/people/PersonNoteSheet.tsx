/**
 * What the user keeps about a person: note, tags, phone, email. For a saved
 * Page it lives beside the signed record (`VerifiedSnapshot`), for a contact on
 * the contact; either way only this phone (and the user's own backup) has it,
 * and it is never shown as part of the person's own Page.
 */
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { BottomSheet } from '@/components/common/BottomSheet';
import { ContactActions } from '@/components/people/ContactActions';
import { FactRow } from '@/components/people/FactRow';
import { TagEditor, useTagDraft } from '@/components/people/TagEditor';
import { ThemedTextInput } from '@/components/themed';
import { isSavableEmail, useContactStore } from '@/contacts/repository';
import { showError } from '@/feedback/appAlert';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import { tagsByUse, usePeople } from '@/people/person';
import { useProfileSnapshotStore, type VerifiedSnapshot } from '@/people/profileSnapshots';
import { usePreferences } from '@/settings/preferences';
import type { Contact } from '@solidarity/shared';
import { formatDate } from '@/i18n/dateFormat';

export type NoteTarget =
  | { readonly kind: 'page'; readonly page: VerifiedSnapshot }
  | { readonly kind: 'contact'; readonly contact: Contact };

interface NoteFields {
  readonly note: string;
  readonly phone: string;
  readonly email: string;
  readonly tags: readonly string[];
  readonly metAt: string;
}

export function noteFieldsOf(target: NoteTarget): NoteFields {
  if (target.kind === 'page') {
    const { page } = target;
    return { note: page.note ?? '', phone: page.phone ?? '', email: page.email ?? '', tags: page.tags, metAt: page.savedAt };
  }
  const { contact } = target;
  return {
    note: contact.notes ?? '',
    phone: contact.businessCard.phone ?? '',
    email: contact.businessCard.email ?? '',
    tags: contact.tags,
    metAt: contact.receivedAt.toISOString(),
  };
}

/** Mount it to open it; the fields start from what is saved. */
export function PersonNoteSheet({ target, onClose }: { readonly target: NoteTarget; readonly onClose: () => void }): ReactNode {
  const { t, i18n } = useTranslation();
  const known = tagsByUse(usePeople());
  const backupEnabled = usePreferences((state) => state.backupEnabled);
  const saved = noteFieldsOf(target);
  const [note, setNote] = useState(saved.note);
  const [phone, setPhone] = useState(saved.phone);
  const [email, setEmail] = useState(saved.email);
  const [saving, setSaving] = useState(false);
  const tags = useTagDraft(saved.tags);

  const save = async (): Promise<void> => {
    const nextTags = tags.commit();
    if (target.kind === 'page') {
      const store = useProfileSnapshotStore.getState();
      store.setLocalDetails(target.page.did, { phone, email, note });
      store.setTags(target.page.did, nextTags);
      return;
    }
    const { contact } = target;
    await useContactStore.getState().upsert({
      ...contact,
      tags: [...nextTags],
      notes: note.trim() || undefined,
      businessCard: {
        ...contact.businessCard,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        updatedAt: new Date(),
      },
    });
  };

  return (
    <BottomSheet
      visible
      title={t('personDetail.noteLabel')}
      onClose={onClose}
      actionDisabled={saving || !isSavableEmail(email)}
      onAction={(close) => {
        setSaving(true);
        void save()
          .then(() => {
            pushToast(t('personDetail.contactUpdated'), 'success', 2000);
            close();
          })
          .catch((error: unknown) => {
            setSaving(false);
            showError({ context: 'Contacts › Edit Note', summary: t('personDetail.updateFailed'), error });
          });
      }}>
      <ThemedTextInput
        value={note}
        onChangeText={setNote}
        label={t('personDetail.noteLabel')}
        placeholder={t('personDetail.notePlaceholder')}
        multiline
      />
      <TagEditor tags={tags} known={known} />
      <ThemedTextInput value={phone} onChangeText={setPhone} label={t('personDetail.phone')} keyboardType="phone-pad" />
      <ThemedTextInput value={email} onChangeText={setEmail} label={t('personDetail.email')} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} error={isSavableEmail(email) ? null : t('contactForm.emailInvalid')} />
      <ContactActions phone={saved.phone || null} email={saved.email || null} />
      <View>
        <FactRow label={t('personDetail.met')} value={formatDate(new Date(saved.metAt), i18n.language)} />
        <FactRow label={t('personDetail.storedWhere')} value={t(backupEnabled ? 'personDetail.deviceAndBackup' : 'personDetail.onlyThisDevice')} last />
      </View>
    </BottomSheet>
  );
}
