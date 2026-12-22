/** ＋ in Contacts: their Page address first, then scan, by hand, or an import. */
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { BottomSheet } from '@/components/common/BottomSheet';
import { SettingsBlockRow } from '@/components/settings/SettingsBlocks';
import { ThemedButton, ThemedTextInput } from '@/components/themed';
import { useThemeColors } from '@/constants/useThemeColors';
import { credsNameLink } from '@/deeplink/credsName';
import { handleDeepLink } from '@/deeplink/router';
import { useTranslation } from '@/i18n';
import { capabilities } from '@/platform/distribution';

export interface ContactsAddSheetProps {
  readonly visible: boolean;
  readonly onClose: () => void;
  readonly onScan: () => void;
  readonly onEnterManually: () => void;
  readonly onImportPhone: () => void;
  readonly onImportVcf: () => void;
  readonly onImportPage: () => void;
}

export function ContactsAddSheet({
  visible,
  onClose,
  onScan,
  onEnterManually,
  onImportPhone,
  onImportVcf,
  onImportPage,
}: ContactsAddSheetProps): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);

  // Opens their Page in the verified-page sheet: this phone checks each of
  // their links itself, and 「幫他見證」 is one tap from there.
  const openName = (close: (after?: () => void) => void): void => {
    const link = credsNameLink(name);
    if (link === null) {
      setNameError(t('peopleList.credsNameInvalid'));
      return;
    }
    setName('');
    setNameError(null);
    close(() => { handleDeepLink(link); });
  };

  return (
    <BottomSheet visible={visible} title={t('peopleList.add')} actionLabel={t('common.cancel')} onClose={onClose}>
      {(close) => (
        <>
          <ThemedTextInput
            value={name}
            onChangeText={(value) => {
              setName(value);
              setNameError(null);
            }}
            kind="handle"
            label={t('peopleList.pageAddress')}
            inlinePrefix="creds.id/"
            placeholder={t('peopleList.credsNamePlaceholder')}
            error={nameError}
            showPaste
            showClear
            returnKeyType="go"
            onSubmitEditing={() => { openName(close); }}
          />
          {name.trim() !== '' ? (
            <ThemedButton fullWidth size="lg" label={t('peopleList.credsNameOpen')} onPress={() => { openName(close); }} />
          ) : capabilities.qrScanner ? (
            <ThemedButton fullWidth size="lg" label={t('peopleList.scanQr')} onPress={() => { close(onScan); }} />
          ) : null}
          <View style={{ borderBottomWidth: 1, borderBottomColor: c.divider }}>
            <SettingsBlockRow icon="pencil" title={t('peopleList.enterByHand')} onPress={() => { close(onEnterManually); }} />
            <SettingsBlockRow icon="link" title={t('mePage.importLinktree')} onPress={() => { close(onImportPage); }} />
            <SettingsBlockRow icon="person.crop.circle.badge.plus" title={t('peopleList.importFromPhone')} onPress={() => { close(onImportPhone); }} />
            <SettingsBlockRow icon="doc.badge.plus" title={t('peopleList.importVcfFile')} onPress={() => { close(onImportVcf); }} />
          </View>
        </>
      )}
    </BottomSheet>
  );
}
