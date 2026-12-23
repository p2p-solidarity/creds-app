/**
 * Private contact sharing on a saved Page (docs/ref/16 P2, §4): what this
 * person shared with me — kept apart from my own notes, copied in only when I
 * tap — and a sheet to share my phone / email / note with them.
 */
import type { ProfileRecord } from '@solidarity/shared';
import { useState, type ReactNode } from 'react';
import { TextInput, View, type KeyboardTypeOptions } from 'react-native';

import { PersonLinksCard, type PersonDetailContactRow } from '@/components/people/personDetailSupport';
import { ThemedButton, ThemedSurface, ThemedSwitch, ThemedText } from '@/components/themed';
import { Radius } from '@/constants/radius';
import { useThemeColors } from '@/constants/useThemeColors';
import { confirmDialog } from '@/feedback/confirmDialog';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import { getProfileSnapshot, useProfileSnapshotStore } from '@/people/profileSnapshots';
import { shareContactDetails } from '@/privateExchange/contactShare';
import { recipientHexOf } from '@/privateExchange/send';
import type { ReceivedContactShare } from '@/privateExchange/store';

import { useContactSentAt, useContactShareDraft, useContactShareFrom } from './usePrivateExchange';
import { formatDate } from '@/i18n/dateFormat';
import { formatPhone } from '@/people/formatPhone';

export function ContactShareSection({ record, onSent }: { readonly record: ProfileRecord; readonly onSent: () => void }): ReactNode {
  const { t } = useTranslation();
  const share = useContactShareFrom(record.did);
  const reachable = recipientHexOf(record) !== null;
  return (
    <>
      {share === undefined ? null : <ReceivedShareCard share={share} />}
      {reachable ? <ShareForm record={record} onSent={onSent} /> : (
        <ThemedText variant="bodyMedium" tone="secondary">
          {t('privateExchange.contact.notOnNostr', { name: record.displayName })}
        </ThemedText>
      )}
    </>
  );
}

export function contactRows(share: ReceivedContactShare): readonly PersonDetailContactRow[] {
  const rows: PersonDetailContactRow[] = [];
  if (share.phone !== undefined) {
    rows.push({ id: 'phone', icon: 'phone', labelKey: 'personDetail.phone', value: formatPhone(share.phone), url: `tel:${share.phone}` });
  }
  if (share.email !== undefined) {
    rows.push({ id: 'email', icon: 'envelope', labelKey: 'personDetail.email', value: share.email, url: `mailto:${share.email}` });
  }
  return rows.map((row, index) => ({ ...row, index }));
}

/** The shared fields, as they arrived. */
export function SharedFields({ share }: { readonly share: ReceivedContactShare }): ReactNode {
  return (
    <>
      {share.phone !== undefined || share.email !== undefined ? <PersonLinksCard rows={contactRows(share)} /> : null}
      {share.note === undefined ? null : (
        <ThemedSurface variant="card" className="px-4 py-3">
          <ThemedText variant="bodyMedium" selectable>{share.note}</ThemedText>
        </ThemedSurface>
      )}
    </>
  );
}

function ReceivedShareCard({ share }: { readonly share: ReceivedContactShare }): ReactNode {
  const { t } = useTranslation();
  const setLocalDetails = useProfileSnapshotStore((s) => s.setLocalDetails);

  const onCopy = async (): Promise<void> => {
    const mine = getProfileSnapshot(share.senderDid);
    if (mine === undefined) return;
    const next = {
      phone: share.phone ?? mine.phone,
      email: share.email ?? mine.email,
      note: share.note ?? mine.note,
    };
    const replaces =
      (mine.phone !== null && mine.phone !== next.phone) ||
      (mine.email !== null && mine.email !== next.email) ||
      (mine.note !== null && mine.note !== next.note);
    if (replaces) {
      const ok = await confirmDialog({
        title: t('privateExchange.contact.replaceTitle'),
        message: t('privateExchange.contact.replaceBody'),
        confirmLabel: t('privateExchange.contact.replaceConfirm'),
      });
      if (!ok) return;
    }
    setLocalDetails(share.senderDid, next);
    pushToast(t('privateExchange.contact.copied'), 'success', 2000);
  };

  return (
    <View style={{ gap: 8 }}>
      <ThemedText variant="label" tone="secondary">
        {t('privateExchange.contact.receivedTitle', {
          name: share.senderName,
          date: formatDate(new Date(share.sharedAt * 1000)),
        })}
      </ThemedText>
      <SharedFields share={share} />
      <ThemedButton variant="secondary" label={t('privateExchange.contact.copy')} onPress={() => { void onCopy(); }} />
    </View>
  );
}

/** Each detail is sent only while its switch is on. */
function ShareForm({ record, onSent }: { readonly record: ProfileRecord; readonly onSent: () => void }): ReactNode {
  const { t, i18n } = useTranslation();
  const draft = useContactShareDraft();
  const sentAt = useContactSentAt(record.did);
  const [phone, setPhone] = useState<Detail>(() => ({ on: Boolean(draft?.phone), text: draft?.phone ?? '' }));
  const [email, setEmail] = useState<Detail>(() => ({ on: Boolean(draft?.email), text: draft?.email ?? '' }));
  const [note, setNote] = useState<Detail>({ on: false, text: '' });
  const [sending, setSending] = useState(false);
  // Inline, not a toast: it belongs to the button the user just pressed.
  const [failure, setFailure] = useState<string | null>(null);
  const sent = (detail: Detail): string => (detail.on ? detail.text : '');
  const empty = [phone, email, note].every((detail) => sent(detail).trim() === '');

  const onSend = (): void => {
    setSending(true);
    setFailure(null);
    void shareContactDetails(record, { phone: sent(phone), email: sent(email), note: sent(note) })
      .then((result) => {
        if (result.ok) {
          pushToast(t('privateExchange.request.sent'), 'success');
          onSent();
        } else {
          setFailure(t(`privateExchange.error.${result.error}`));
        }
      })
      .finally(() => { setSending(false); });
  };

  return (
    <View style={{ gap: 18 }}>
      <View>
        <DetailRow label={t('personDetail.phone')} detail={phone} onChange={setPhone} keyboardType="phone-pad" />
        <DetailRow label={t('personDetail.email')} detail={email} onChange={setEmail} keyboardType="email-address" />
        <DetailRow label={t('personDetail.noteLabel')} detail={note} onChange={setNote} multiline />
      </View>
      {sentAt === undefined ? null : (
        <ThemedText variant="bodySmall" tone="secondary">
          {t('privateExchange.contact.sentAt', { date: formatDate(new Date(sentAt * 1000), i18n.language) })}
        </ThemedText>
      )}
      {failure === null ? null : (
        <ThemedText variant="bodySmall" tone="error" accessibilityLiveRegion="polite">{failure}</ThemedText>
      )}
      <ThemedButton
        size="lg"
        fullWidth
        arrow
        label={t('privateExchange.contact.sendTo', { name: record.displayName })}
        loading={sending}
        disabled={empty || sending}
        onPress={onSend}
      />
    </View>
  );
}

interface Detail {
  readonly on: boolean;
  readonly text: string;
}

function DetailRow({
  label,
  detail,
  onChange,
  keyboardType,
  multiline = false,
}: {
  readonly label: string;
  readonly detail: Detail;
  readonly onChange: (next: Detail) => void;
  readonly keyboardType?: KeyboardTypeOptions;
  readonly multiline?: boolean;
}): ReactNode {
  const c = useThemeColors();
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: c.divider, paddingVertical: 8 }}>
      <View className="flex-row items-center" style={{ minHeight: 44, gap: 16 }}>
        <ThemedText variant="bodyMedium" style={{ flex: 1, fontSize: 16 }}>{label}</ThemedText>
        <ThemedSwitch value={detail.on} onValueChange={(on) => { onChange({ ...detail, on }); }} accessibilityLabel={label} />
      </View>
      {detail.on ? (
        <TextInput
          value={detail.text}
          onChangeText={(text) => { onChange({ ...detail, text }); }}
          accessibilityLabel={label}
          autoFocus={detail.text === ''}
          keyboardType={keyboardType}
          autoCapitalize={multiline ? 'sentences' : 'none'}
          autoCorrect={multiline}
          multiline={multiline}
          className="bg-cardBg text-text1 border border-divider"
          style={{ minHeight: 48, marginBottom: 8, paddingHorizontal: 12, paddingVertical: 12, borderRadius: Radius.field, fontSize: 16 }}
        />
      ) : null}
    </View>
  );
}
