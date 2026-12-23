import { SettingsPage } from '@/components/settings/SettingsPage';
import { SettingsResetSection } from '@/components/settings/SettingsResetSection';
import { useTranslation } from '@/i18n';

/** Settings › Reset & delete. Account deletion stays two taps from the tab (App Store rule). */
export default function ResetSettings() {
  const { t } = useTranslation();
  return (
    <SettingsPage title={t('settingsHub.resetAndDelete')}>
      <SettingsResetSection index={0} />
    </SettingsPage>
  );
}
