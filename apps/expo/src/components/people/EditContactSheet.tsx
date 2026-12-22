/**
 * EditContactSheet — full editor for an existing Contact's business-card
 * fields.
 *
 * Previously the person-detail screen only exposed a note field via
 * `PersonDetailMoreSheet`. Anything else — typo in a name, a missing email,
 * an updated job title — required deleting the row and re-importing. This
 * sheet lets users edit the same fields they enter when adding a contact
 * manually (`ManualContactEntrySheet`) so corrections work in-place.
 *
 * Visual contract matches `ManualContactEntrySheet` so the two flows look
 * unified. Saving preserves the original `id`, `receivedAt`, `source`,
 * `verificationStatus`, sealed-route keys, and signatures — we only mutate
 * the user-editable subset.
 */
import { useState, type ReactNode } from 'react';
import {
  Pressable,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type TextInputProps,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ModalSheet } from '@/components/common/ModalSheet';
import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { isSavableEmail, useContactStore } from '@/contacts/repository';
import { showError } from '@/feedback/appAlert';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import type { Contact } from '@solidarity/shared';
import { textFont } from '@/constants/fonts';

export interface EditContactSheetProps {
  readonly visible: boolean;
  readonly contact: Contact;
  readonly onClose: () => void;
  readonly onSaved?: (next: Contact) => void;
}

export function EditContactSheet({
  visible,
  contact,
  onClose,
  onSaved,
}: EditContactSheetProps): ReactNode {
  return (
    <ModalSheet visible={visible} presentationStyle="formSheet" onRequestClose={onClose}>
      {/* Re-mount the inner content per-contact so the form draft tracks
          whichever contact is being edited. */}
      <EditContactSheetContent
        key={contact.id}
        contact={contact}
        onClose={onClose}
        onSaved={onSaved}
      />
    </ModalSheet>
  );
}

function EditContactSheetContent({
  contact,
  onClose,
  onSaved,
}: {
  readonly contact: Contact;
  readonly onClose: () => void;
  readonly onSaved?: (next: Contact) => void;
}): ReactNode {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const upsert = useContactStore((s) => s.upsert);

  const card = contact.businessCard;
  const [name, setName] = useState(card.name);
  const [title, setTitle] = useState(card.title ?? '');
  const [company, setCompany] = useState(card.company ?? '');
  const [email, setEmail] = useState(card.email ?? '');
  const [phone, setPhone] = useState(card.phone ?? '');
  const [tags, setTags] = useState(contact.tags.join(', '));
  const [accounts, setAccounts] = useState(card.socialNetworks);
  const [notes, setNotes] = useState(contact.notes ?? '');
  const [validationMessage, setValidationMessage] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  const trimmedName = name.trim();
  const canSave = trimmedName.length > 0;

  const onSave = (): void => {
    if (saving) return;
    if (trimmedName.length === 0) {
      setValidationMessage(t('personDetail.nameRequired'));
      return;
    }
    if (!isSavableEmail(email)) {
      setValidationMessage(t('contactForm.emailInvalid'));
      return;
    }
    const next: Contact = {
      ...contact,
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter((t) => t.length > 0),
      notes: notes.trim().length > 0 ? notes.trim() : undefined,
      businessCard: {
        ...card,
        name: trimmedName,
        title: title.trim().length > 0 ? title.trim() : undefined,
        company: company.trim().length > 0 ? company.trim() : undefined,
        email: email.trim().length > 0 ? email.trim() : undefined,
        phone: phone.trim().length > 0 ? phone.trim() : undefined,
        socialNetworks: accounts,
        updatedAt: new Date(),
      },
    };

    void (async () => {
      setSaving(true);
      try {
        await upsert(next);
        pushToast(t('personDetail.contactUpdated'), 'success', 2000);
        onSaved?.(next);
        onClose();
      } catch (error) {
        showError({
          context: 'People › Edit Contact',
          summary: t('personDetail.updateFailed'),
          error,
        });
      } finally {
        setSaving(false);
      }
    })();
  };

  return (
    <View style={{ flex: 1, backgroundColor: Colors.pageBg }}>
      <View style={{ paddingTop: insets.top }}>
        <SheetToolbar
          title={t('personDetail.editContact')}
          onCancel={onClose}
          onSave={onSave}
          canSave={canSave && !saving}
          saving={saving}
        />
      </View>

      <KeyboardAwareScrollView
        keyboardShouldPersistTaps="handled"
        bottomOffset={16}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: insets.bottom + 32 }}
      >
        <View style={{ rowGap: 20 }}>
          <FieldRow
            label={t('contactForm.name')}
            placeholder={t('contactForm.required')}
            value={name}
            onChange={setName}
            autoCapitalize="words"
          />
          <FieldRow
            label={t('contactForm.title')}
            placeholder={t('pageLocalDetails.optional')}
            value={title}
            onChange={setTitle}
            autoCapitalize="words"
          />
          <FieldRow
            label={t('contactForm.company')}
            placeholder={t('pageLocalDetails.optional')}
            value={company}
            onChange={setCompany}
            autoCapitalize="words"
          />
          <FieldRow
            label={t('personDetail.email')}
            placeholder={t('pageLocalDetails.optional')}
            value={email}
            onChange={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <FieldRow
            label={t('personDetail.phone')}
            placeholder={t('pageLocalDetails.optional')}
            value={phone}
            onChange={setPhone}
            keyboardType="phone-pad"
            autoCapitalize="none"
          />
          <FieldRow
            label={t('contactForm.tags')}
            placeholder={t('contactForm.tagsHint')}
            value={tags}
            onChange={setTags}
            autoCapitalize="none"
          />
          <FieldRow
            label={t('personDetail.noteLabel')}
            placeholder={t('pageLocalDetails.optional')}
            value={notes}
            onChange={setNotes}
            autoCapitalize="sentences"
            multiline
          />

          {accounts.length > 0 ? (
            <View>
              <Text className="text-text3" style={{ fontSize: 12, fontFamily: textFont('700') }}>{t('mePage.accounts')}</Text>
              {accounts.map((account) => (
                <View key={account.id} className="flex-row items-center border-b border-divider" style={{ minHeight: 48 }}>
                  <ThemedText variant="bodyMedium" numberOfLines={1} ellipsizeMode="middle" style={{ flex: 1 }}>
                    {account.url ?? account.username}
                  </ThemedText>
                  <PressableScale
                    haptic="tap"
                    onPress={() => { setAccounts(accounts.filter((other) => other.id !== account.id)); }}
                    accessibilityRole="button"
                    accessibilityLabel={`${t('personDetail.removeAccount')}, ${account.username}`}
                    style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                    <SfIcon name="xmark" size={14} color={Colors.text2} />
                  </PressableScale>
                </View>
              ))}
            </View>
          ) : null}

          {validationMessage ? (
            <Text
              style={{
                fontSize: 12,
                fontFamily: textFont(),
                color: Colors.destructive,
                paddingTop: 4,
              }}
            >
              {validationMessage}
            </Text>
          ) : null}
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

export function SheetToolbar({
  title,
  onCancel,
  onSave,
  canSave = false,
  saving = false,
}: {
  readonly title: string;
  readonly onCancel: () => void;
  /** Absent for a pick-only sheet: no Save button. */
  readonly onSave?: () => void;
  readonly canSave?: boolean;
  readonly saving?: boolean;
}): ReactNode {
  const { t } = useTranslation();
  return (
    <View
      className="flex-row items-center justify-between"
      style={{ paddingHorizontal: 16, height: 44 }}
    >
      <Pressable
        accessibilityRole="button"
        onPress={onCancel}
        disabled={saving}
        hitSlop={8}
      >
        <Text className="text-text1" style={{ fontSize: 16 }}>
          {t('common.cancel')}
        </Text>
      </Pressable>

      <Text className="text-text1" style={{ fontSize: 17, fontWeight: '600' }}>
        {title}
      </Text>

      {onSave ? (
        <Pressable
          accessibilityRole="button"
          onPress={onSave}
          disabled={!canSave}
          hitSlop={8}
        >
          <Text
            style={{
              fontSize: 16,
              color: canSave ? Colors.text1 : Colors.text3,
              fontWeight: '600',
            }}
          >
            {saving ? t('contactForm.saving') : t('common.save')}
          </Text>
        </Pressable>
      ) : (
        <View style={{ width: 44 }} />
      )}
    </View>
  );
}

export interface FieldRowProps {
  readonly label: string;
  readonly placeholder: string;
  readonly value: string;
  readonly onChange: (next: string) => void;
  readonly keyboardType?: KeyboardTypeOptions;
  readonly autoCapitalize?: TextInputProps['autoCapitalize'];
  readonly multiline?: boolean;
}

export function FieldRow({
  label,
  placeholder,
  value,
  onChange,
  keyboardType,
  autoCapitalize = 'words',
  multiline = false,
}: FieldRowProps): ReactNode {
  return (
    <View style={{ rowGap: 6 }}>
      <Text
        className="text-text3"
        style={{ fontSize: 12, fontFamily: textFont('700') }}
      >
        {label}
      </Text>
      <View
        className="bg-searchBg rounded-field"
        style={{
          minHeight: multiline ? 88 : 44,
          paddingHorizontal: 12,
          paddingVertical: multiline ? 10 : 0,
          borderWidth: 0.5,
          borderColor: Colors.divider,
          justifyContent: 'center',
        }}
      >
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={Colors.text3}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          multiline={multiline}
          className="text-text1"
          style={{
            fontSize: 15,
            padding: 0,
            ...(multiline ? { textAlignVertical: 'top' as const, minHeight: 68 } : null),
          }}
        />
      </View>
    </View>
  );
}
