/** Settings › About. Tapping the version five times opens developer options. */
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useRef } from 'react';
import { Pressable } from 'react-native';

import {
  SettingsBlockInfoRow,
  SettingsBlockRow,
  SettingsBlockSection,
} from '@/components/settings/SettingsBlocks';
import { SettingsPage } from '@/components/settings/SettingsPage';
import { haptic } from '@/feedback/haptics';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import { advanceDeveloperUnlock } from '@/settings/developerUnlock';
import { usePreferences } from '@/settings/preferences';

export default function AboutSettings() {
  const { t } = useTranslation();
  const developerMode = usePreferences((s) => s.developerMode);
  const setPref = usePreferences((s) => s.set);
  const tapCountRef = useRef(0);

  // The counter is deliberately component-local; only the enabled preference
  // persists. Taps one and two stay silent so this remains a hidden entry.
  const onVersionTap = () => {
    const transition = advanceDeveloperUnlock(tapCountRef.current, developerMode);
    tapCountRef.current = transition.nextTapCount;
    if (transition.effect.kind === 'enabled') {
      setPref('developerMode', true);
      haptic('success');
      pushToast(t('settingsHub.devUnlock.enabled'), 'success', 3000);
    } else if (transition.effect.kind === 'countdown') {
      const countdownKey = transition.effect.remaining === 1
        ? 'settingsHub.devUnlock.remainingOne'
        : 'settingsHub.devUnlock.remainingMany';
      pushToast(t(countdownKey, { count: transition.effect.remaining }), 'info', 1500);
    }
  };

  return (
    <SettingsPage title={t('settingsHub.about')}>
      <SettingsBlockSection index={0}>
        <SettingsBlockRow
          icon="hand.raised"
          title={t('settingsHub.privacyPolicy')}
          onPress={() => { router.push('/legal/privacy'); }}
        />
        <SettingsBlockRow
          icon="doc.text"
          title={t('settingsHub.termsOfService')}
          onPress={() => { router.push('/legal/terms'); }}
        />
        <SettingsBlockRow
          icon="chevron.left.forwardslash.chevron.right"
          title={t('settingsHub.openSourceLicenses')}
          onPress={() => { router.push('/legal/licenses'); }}
        />
        <SettingsBlockRow
          icon="arrow.counterclockwise"
          title={t('settingsHub.replayOnboarding')}
          onPress={() => { router.push('/onboarding?replay=1'); }}
        />
        <Pressable onPress={onVersionTap} accessibilityRole="button" accessibilityLabel={t('settingsHub.version')}>
          <SettingsBlockInfoRow
            icon="info.circle"
            title={t('settingsHub.version')}
            value={Constants.expoConfig?.version ?? 'Unknown'}
          />
        </Pressable>
      </SettingsBlockSection>
    </SettingsPage>
  );
}
