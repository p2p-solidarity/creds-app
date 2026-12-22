/** Settings › Backup & recovery: cloud backup, name recovery, recovery phrase. */
import { router } from 'expo-router';

import { SettingsBlockRow, SettingsBlockSection } from '@/components/settings/SettingsBlocks';
import { SettingsPage } from '@/components/settings/SettingsPage';
import { useTranslation } from '@/i18n';
import { capabilities } from '@/platform/distribution';
import { usePreferences } from '@/settings/preferences';

export default function RecoverySettings() {
  const { t } = useTranslation();
  const backupEnabled = usePreferences((s) => s.backupEnabled);
  return (
    <SettingsPage title={t('settingsHub.recovery')}>
      <SettingsBlockSection index={0}>
        {capabilities.cloudBackup ? (
          <SettingsBlockRow
            icon="icloud"
            title={t('backup.title')}
            trailingText={t(backupEnabled ? 'common.on' : 'common.off')}
            onPress={() => { router.push('/settings/backup'); }}
          />
        ) : null}
        <SettingsBlockRow
          icon="arrow.counterclockwise"
          title={t('settingsHub.nameRecovery')}
          onPress={() => { router.push('/settings/name-recovery'); }}
        />
        <SettingsBlockRow
          icon="key.horizontal"
          title={t('settingsHub.recoveryPhrase')}
          onPress={() => { router.push('/settings/identity-export'); }}
        />
      </SettingsBlockSection>
    </SettingsPage>
  );
}
