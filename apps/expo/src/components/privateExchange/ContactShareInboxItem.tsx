/**
 * A privately shared contact from someone not in my People (docs/ref/16 §4).
 * Saving fetches and verifies their Page again (the inbox keeps no copy), and
 * only a Page for the same DID is saved.
 */
import { hexToNpub } from '@solidarity/shared';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { PressableScale } from '@/components/common/PressableScale';
import { PageAvatar } from '@/components/people/PageAvatar';
import { ThemedButton, ThemedText } from '@/components/themed';
import { useThemeColors } from '@/constants/useThemeColors';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import { resolveProfileByNpub } from '@/nostr/resolveProfile';
import { useProfileSnapshotStore } from '@/people/profileSnapshots';
import { usePrivateExchangeStore, type ReceivedContactShare } from '@/privateExchange/store';
import { captureLocalDataEpoch } from '@/settings/localDataWipeBarrier';

import { SharedFields } from './ContactShareSection';
import { shortDid } from './PassportConsentSheet';

type SaveState = 'idle' | 'saving' | 'failed';

export function ContactShareInboxItem({ share }: { readonly share: ReceivedContactShare }): ReactNode {
  const { t, i18n } = useTranslation();
  const c = useThemeColors();
  const [open, setOpen] = useState(false);
  const mergeVerified = useProfileSnapshotStore((s) => s.mergeVerified);
  const [save, setSave] = useState<SaveState>('idle');

  const onSave = async (): Promise<void> => {
    setSave('saving');
    const npub = hexToNpub(share.senderHex);
    const resolved = npub.ok ? await resolveProfileByNpub(npub.value) : null;
    if (resolved?.kind !== 'verified' || resolved.record.did !== share.senderDid) {
      setSave('failed');
      return;
    }
    mergeVerified(resolved.record, resolved.jws);
    setSave('idle');
    pushToast(t('privateExchange.contact.savedToPeople', { name: resolved.record.displayName }), 'success');
  };

  const onRemove = (): void => {
    usePrivateExchangeStore.getState().removeContactShare(share.senderDid, captureLocalDataEpoch());
  };

  const kinds = [
    share.phone === undefined ? null : t('personDetail.phone'),
    share.email === undefined ? null : t('personDetail.email'),
    share.note === undefined ? null : t('personDetail.noteLabel'),
  ].filter((kind) => kind !== null);

  return (
    <View style={{ gap: 14, paddingVertical: 18, borderTopWidth: 1, borderTopColor: c.divider }}>
      <PressableScale
        haptic="tap"
        onPress={() => { setOpen((now) => !now); }}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        className="flex-row items-center"
        style={{ gap: 12 }}>
        <PageAvatar avatar={null} displayName={share.senderName} size={40} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <ThemedText variant="bodyLarge" numberOfLines={1} style={{ fontSize: 16, fontWeight: '500' }}>{share.senderName}</ThemedText>
          <ThemedText variant="bodySmall" tone="secondary" numberOfLines={1} style={{ fontSize: 14 }}>
            {`${t('privateExchange.contact.kinds')}${kinds.join(t('privateExchange.contact.kindsJoin'))}`}
          </ThemedText>
        </View>
        <ThemedText variant="bodySmall" tone="secondary" style={{ fontSize: 14 }}>
          {new Date(share.sharedAt * 1000).toLocaleDateString(i18n.language, { month: 'short', day: 'numeric' })}
        </ThemedText>
      </PressableScale>
      {open ? (
        <>
          <SharedFields share={share} />
          {/* The name is whatever the sender put on their own Page. */}
          <ThemedText variant="caption" tone="tertiary" selectable>
            {`${shortDid(share.senderDid)} · ${t('privateExchange.consent.nameNote')}`}
          </ThemedText>
        </>
      ) : null}
      {save === 'failed' ? (
        <ThemedText variant="bodySmall" tone="error">{t('privateExchange.contact.saveFailed')}</ThemedText>
      ) : null}
      <View className="flex-row" style={{ gap: 10 }}>
        <View style={{ flex: 1 }}>
          <ThemedButton fullWidth variant="secondary" label={t('privateExchange.contact.remove')} disabled={save === 'saving'} onPress={onRemove} />
        </View>
        <View style={{ flex: 1 }}>
          <ThemedButton fullWidth variant="secondary" label={t('scanFound.add')} loading={save === 'saving'} onPress={() => { void onSave(); }} />
        </View>
      </View>
    </View>
  );
}
