/** Settings › Import & export: phone contacts, vCard and Linktree in; all contacts out. */
import { router } from 'expo-router';
import { useState } from 'react';

import { SettingsBlockRow, SettingsBlockSection } from '@/components/settings/SettingsBlocks';
import { SettingsPage } from '@/components/settings/SettingsPage';
import { useContactList, useContactStore } from '@/contacts/repository';
import { shareContactVCard } from '@/contacts/shareContactVCard';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';

export default function DataSettings() {
  const { t } = useTranslation();
  const contacts = useContactList();
  const loadDetail = useContactStore((s) => s.loadDetail);
  const [exporting, setExporting] = useState(false);

  const exportAll = () => {
    setExporting(true);
    void shareContactVCard(contacts.map((contact) => contact.id), loadDetail, t('peopleList.exportVCard'))
      .catch(() => { pushToast(t('peopleList.exportFailed'), 'error'); })
      .finally(() => { setExporting(false); });
  };

  return (
    <SettingsPage title={t('settingsHub.data')}>
      <SettingsBlockSection index={0} title={t('dataHub.import')}>
        <SettingsBlockRow
          icon="person"
          title={t('dataHub.phone')}
          onPress={() => { router.push('/contacts/import-phone'); }}
        />
        <SettingsBlockRow
          icon="doc"
          title="vCard"
          onPress={() => { router.push('/contacts/import-vcf'); }}
        />
        <SettingsBlockRow
          icon="link"
          title={t('dataHub.linktree')}
          onPress={() => { router.push({ pathname: '/me/edit', params: { importLinks: '1' } }); }}
        />
      </SettingsBlockSection>
      <SettingsBlockSection index={1} title={t('dataHub.export')}>
        <SettingsBlockRow
          icon="square.and.arrow.up"
          title={t('dataHub.allContacts')}
          trailingText={contacts.length === 0 ? t('dataHub.noContacts') : 'vCard'}
          showsChevron={contacts.length > 0}
          disabled={exporting || contacts.length === 0}
          onPress={exportAll}
        />
      </SettingsBlockSection>
    </SettingsPage>
  );
}
