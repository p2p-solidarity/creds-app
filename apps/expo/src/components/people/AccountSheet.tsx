/** Add an account to a contact: paste a link, the platform is recognized and
 *  shown the way the account will read in the list. */
import { useState, type ReactNode } from 'react';
import { v4 as uuid } from 'uuid';
import { View } from 'react-native';

import { BottomSheet } from '@/components/common/BottomSheet';
import { BrandIcon } from '@/components/icons/BrandIcon';
import { ThemedButton, ThemedText, ThemedTextInput } from '@/components/themed';
import { useThemeColors } from '@/constants/useThemeColors';
import { useContactStore } from '@/contacts/repository';
import { showError } from '@/feedback/appAlert';
import { useTranslation } from '@/i18n';
import { linkRowText } from '@/components/me/PageParts';
import { brandIconForHost, linkDisplay } from '@/profile/linkPresentation';
import { detectLinkFromUrl } from '@/profile/linkUrl';
import type { Contact, SocialPlatform } from '@solidarity/shared';

/** The stored platform names are a fixed old list; the URL is what the app
 *  reads the platform from, so anything newer is kept as `Other`. */
const STORED_PLATFORM: Readonly<Record<string, SocialPlatform>> = {
  'linkedin.com': 'LinkedIn',
  'x.com': 'Twitter',
  'twitter.com': 'Twitter',
  'instagram.com': 'Instagram',
  'facebook.com': 'Facebook',
  'github.com': 'GitHub',
};

export function AccountSheet({ contact, onClose }: { readonly contact: Contact; readonly onClose: () => void }): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  const [input, setInput] = useState('');
  const [saving, setSaving] = useState(false);
  const detected = detectLinkFromUrl(input);
  const display = detected === null ? null : { brand: brandIconForHost(detected.url), ...linkRowText({ label: '', url: detected.url }) };
  const duplicate = detected !== null && contact.businessCard.socialNetworks.some((network) => network.url === detected.url);

  const add = async (): Promise<void> => {
    if (detected === null) return;
    const host = new URL(detected.url).hostname.replace(/^www\./u, '');
    await useContactStore.getState().upsert({
      ...contact,
      businessCard: {
        ...contact.businessCard,
        socialNetworks: [
          ...contact.businessCard.socialNetworks,
          { id: uuid(), platform: STORED_PLATFORM[host] ?? 'Other', username: linkDisplay(detected.label, detected.url).text, url: detected.url },
        ],
        updatedAt: new Date(),
      },
    });
  };

  return (
    <BottomSheet visible title={t('personDetail.addAccount')} actionLabel={t('common.cancel')} onClose={onClose}>
      {(close) => (
        <>
          <ThemedTextInput
            value={input}
            onChangeText={setInput}
            kind="url"
            mono={false}
            label={t('personDetail.accountLink')}
            placeholder="https://"
            autoFocus
            showPaste
            showClear
            error={duplicate ? t('personDetail.accountDuplicate') : null}
          />
          {display !== null ? (
            <View className="flex-row items-center" style={{ minHeight: 58, gap: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.divider }}>
              <View style={{ width: 20, alignItems: 'center' }}><BrandIcon name={display.brand} size={18} color={c.text1} /></View>
              <ThemedText variant="bodyMedium" numberOfLines={1} style={{ flexShrink: 1, fontSize: 16, fontWeight: '500' }}>{display.title}</ThemedText>
              <ThemedText variant="bodySmall" tone="secondary" numberOfLines={1} ellipsizeMode="middle" style={{ flex: 1, textAlign: 'right', fontSize: 14 }}>
                {display.value ?? ''}
              </ThemedText>
            </View>
          ) : null}
          <ThemedButton
            fullWidth
            size="lg"
            label={t('personDetail.accountAdd')}
            loading={saving}
            disabled={detected === null || duplicate}
            onPress={() => {
              setSaving(true);
              void add()
                .then(() => { close(); })
                .catch((error: unknown) => {
                  setSaving(false);
                  showError({ context: 'Contacts › Add Account', summary: t('personDetail.updateFailed'), error });
                });
            }}
          />
        </>
      )}
    </BottomSheet>
  );
}
