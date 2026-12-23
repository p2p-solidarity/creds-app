/**
 * Private inbox (docs/ref/16 §4): passport requests other creds users sent
 * over NIP-17 (tapping one opens the consent sheet), and contact details
 * shared by people not yet in my People.
 */
import type { ReactNode } from 'react';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { PageAvatar } from '@/components/people/PageAvatar';
import { ContactShareInboxItem } from '@/components/privateExchange/ContactShareInboxItem';
import { CredentialConsentSheet } from '@/components/privateExchange/CredentialConsentSheet';
import { PassportConsentSheet, shortDid } from '@/components/privateExchange/PassportConsentSheet';
import {
  usePendingCredentialIncoming,
  usePendingIncoming,
  usePrivateInboxSync,
  useUnsavedContactShares,
} from '@/components/privateExchange/usePrivateExchange';
import { SettingsScreenTitle } from '@/components/settings/SettingsBlocks';
import { ThemedText } from '@/components/themed';
import { useThemeColors } from '@/constants/useThemeColors';
import { useTranslation } from '@/i18n';
import { safeBack } from '@/navigation/safeBack';
import type { IncomingCredentialRequest, IncomingPassportRequest } from '@/privateExchange/store';

/** Off since 2.0.4 (handoff §16): websites ask instead; the consent sheet stays. */
const PASSPORT_REQUESTS_SHOWN = false;

export default function PrivateInboxScreen(): ReactNode {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const sync = usePrivateInboxSync();
  // Passport requests from other people are hidden since 2.0.4 (handoff §16); contact shares and credential requests stay.
  const incoming = usePendingIncoming();
  const pending = PASSPORT_REQUESTS_SHOWN ? incoming : [];
  const shares = useUnsavedContactShares();
  const credentialRequests = usePendingCredentialIncoming();
  const [open, setOpen] = useState<IncomingPassportRequest | null>(null);
  const [openCredential, setOpenCredential] = useState<IncomingCredentialRequest | null>(null);

  const empty = pending.length === 0 && shares.length === 0 && credentialRequests.length === 0;
  const notice =
    sync === 'noKey' ? t('privateExchange.inbox.noKey')
    : sync === 'unreachable' ? t('privateExchange.inbox.unreachable')
    : !empty ? null
    : sync === 'syncing' ? t('privateExchange.inbox.syncing')
    : t('privateExchange.inbox.empty');

  return (
    <View className="flex-1 bg-pageBg" style={{ paddingTop: insets.top }}>
      <SettingsScreenTitle
        title={t('privateExchange.inbox.title')}
        leadingAction={{ accessibilityLabel: t('common.back'), onPress: () => { safeBack(); } }}
      />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: insets.bottom + 32 }}>
        {notice === null ? null : (
          <ThemedText variant="bodyMedium" tone={sync === 'unreachable' ? 'error' : 'secondary'} style={{ paddingBottom: 16 }}>{notice}</ThemedText>
        )}
        {pending.map((request) => (
          <RequestRow
            key={request.id}
            name={request.senderName}
            detail={`${request.claims.map((c) => t(`privateExchange.claim.${c}`)).join('、')} · ${shortDid(request.senderDid)}`}
            onPress={() => { setOpen(request); }}
          />
        ))}
        {credentialRequests.map((request) => (
          <RequestRow
            key={request.id}
            name={request.senderName}
            detail={request.purpose === null ? shortDid(request.senderDid) : `${request.purpose} · ${shortDid(request.senderDid)}`}
            onPress={() => { setOpenCredential(request); }}
          />
        ))}
        {shares.map((share) => <ContactShareInboxItem key={share.senderDid} share={share} />)}
        <ThemedText variant="bodySmall" tone="secondary" style={{ paddingTop: 16 }}>{t('privateExchange.inbox.openAppNote')}</ThemedText>
      </ScrollView>

      <PassportConsentSheet request={open} onClose={() => { setOpen(null); }} />
      <CredentialConsentSheet request={openCredential} onClose={() => { setOpenCredential(null); }} />
    </View>
  );
}

/** Someone asks for something: who, what, and the sheet that answers. */
function RequestRow({ name, detail, onPress }: { readonly name: string; readonly detail: string; readonly onPress: () => void }): ReactNode {
  const c = useThemeColors();
  return (
    <PressableScale
      haptic="tap"
      onPress={onPress}
      accessibilityRole="button"
      className="flex-row items-center"
      style={{ minHeight: 76, gap: 12, borderTopWidth: 1, borderTopColor: c.divider }}>
      <PageAvatar avatar={null} displayName={name} size={40} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <ThemedText variant="bodyLarge" numberOfLines={1} style={{ fontSize: 16, fontWeight: '500' }}>{name}</ThemedText>
        <ThemedText variant="bodySmall" tone="secondary" numberOfLines={1} style={{ fontSize: 14 }}>{detail}</ThemedText>
      </View>
      <SfIcon name="chevron.right" size={13} color={c.text2} />
    </PressableScale>
  );
}
