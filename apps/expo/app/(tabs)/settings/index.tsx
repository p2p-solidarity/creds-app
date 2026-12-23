/**
 * Settings tab (HANDOFF 2026-12 §7): what you set once and rarely change, in
 * four groups. Style, cover, Present background, tags and messages stay where
 * they are used. Two levels at most: a setting with one choice opens a sheet
 * here instead of its own page.
 */
import Constants from 'expo-constants';
import i18n from 'i18next';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CredsMark } from '@/components/brand/CredsMark';
import { ChoiceSheet } from '@/components/common/ChoiceSheet';
import { PhysicalCardSheet } from '@/components/present/PhysicalCardSheet';
import {
  SettingsBlockRow,
  SettingsBlockSection,
  SettingsScreenTitle,
} from '@/components/settings/SettingsBlocks';
import { TAB_BAR_CLEARANCE } from '@/constants/layout';
import { useRecentUpdatesStore } from '@/contacts/recentUpdates';
import { useTranslation } from '@/i18n';
import { readPasskeyCount } from '@/identity/passkeyRegistry';
import { publicPagePath } from '@/onboarding/publicPageUsername';
import { useMarker } from '@/page/marker';
import { usePassportSummary } from '@/passport/usePassportSummary';
import { capabilities } from '@/platform/distribution';
import { useProGate } from '@/pro/useProGate';
import { useProfileStore } from '@/profile/store';
import { type AppColorScheme, usePreferences } from '@/settings/preferences';
import { DATE_FORMATS } from '@/i18n/dateFormat';

const COLOR_MODES: readonly { readonly value: AppColorScheme; readonly labelKey: string }[] = [
  { value: 'system', labelKey: 'appearance.colorMode.system' },
  { value: 'light', labelKey: 'appearance.colorMode.light' },
  { value: 'dark', labelKey: 'appearance.colorMode.dark' },
];

// Native names on purpose: someone who can't read the current language still
// finds their own.
const LANGUAGES: readonly { readonly value: string; readonly label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'zh-Hant', label: '繁體中文' },
];

type OpenSheet = 'appearance' | 'language' | 'dateFormat' | 'updates' | 'card' | null;

export default function SettingsTab() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const marker = useMarker();
  const developerMode = usePreferences((s) => s.developerMode);
  const username = usePreferences((s) => s.publicPageUsername);
  const backupEnabled = usePreferences((s) => s.backupEnabled);
  const colorScheme = usePreferences((s) => s.appColorScheme);
  // '' = follow the device; the live i18n language still names one.
  const language = usePreferences((s) => s.language) || i18n.language;
  const dateFormat = usePreferences((s) => s.dateFormat);
  const setPref = usePreferences((s) => s.set);
  const updatesEnabled = useRecentUpdatesStore((s) => s.enabled);
  const setUpdatesEnabled = useRecentUpdatesStore((s) => s.setEnabled);
  const ownerName = useProfileStore((s) => s.record?.displayName.trim() ?? '');
  const { designUnlocked } = useProGate();
  const passport = usePassportSummary();
  const [sheet, setSheet] = useState<OpenSheet>(null);
  const [passkeyCount, setPasskeyCount] = useState<ReturnType<typeof readPasskeyCount> | null>(null);
  useFocusEffect(useCallback(() => { setPasskeyCount(readPasskeyCount()); }, []));

  const address = username ? publicPagePath(username) : null;
  const close = () => { setSheet(null); };

  return (
    <View className="flex-1 bg-pageBg" style={{ paddingTop: insets.top }}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingTop: 8, paddingBottom: TAB_BAR_CLEARANCE + 12, gap: 24 }}>
        <SettingsScreenTitle title={t('settingsHub.title')} />

        <SettingsBlockSection index={0}>
          <SettingsBlockRow
            icon="link"
            title={t('settingsHub.pageAddress')}
            trailingText={address ?? t('settingsHub.notSet')}
            trailingMarker={address === null ? marker : undefined}
            onPress={() => { router.push('/settings/username'); }}
          />
          {capabilities.passkeys ? (
            <SettingsBlockRow
              icon="key"
              title={t('settingsHub.signIn')}
              trailingText={passkeyCount === null
                ? undefined
                : passkeyCount.ok ? String(passkeyCount.value) : t('settingsHub.passkeysUnavailable')}
              onPress={() => { router.push('/settings/passkeys'); }}
            />
          ) : null}
          <SettingsBlockRow
            icon="icloud"
            title={t('settingsHub.recovery')}
            trailingText={capabilities.cloudBackup ? t(backupEnabled ? 'common.on' : 'common.off') : undefined}
            trailingMarker={backupEnabled ? undefined : marker}
            onPress={() => { router.push('/settings/recovery'); }}
          />
          <SettingsBlockRow
            icon="faceid"
            title={t('settingsHub.faceId')}
            onPress={() => { router.push('/settings/security'); }}
          />
        </SettingsBlockSection>

        <SettingsBlockSection index={1}>
          <SettingsBlockRow
            icon="person.text.rectangle"
            title={t('settingsHub.passport')}
            trailingText={passport.kind === 'loading'
              ? undefined
              : t(passport.kind === 'none' ? 'passportHub.none' : passport.verified ? 'passportHub.verified' : 'passportHub.unverified')}
            onPress={() => { router.push('/settings/passport'); }}
          />
          <SettingsBlockRow
            icon="square.and.arrow.down"
            title={t('settingsHub.data')}
            onPress={() => { router.push('/settings/data'); }}
          />
          <SettingsBlockRow
            icon="bell"
            title={t('settingsHub.contactUpdates')}
            trailingText={t(updatesEnabled ? 'common.on' : 'common.off')}
            onPress={() => { setSheet('updates'); }}
          />
          <SettingsBlockRow
            icon="creditcard"
            title={t('settingsHub.physicalCard')}
            trailingText={t('settingsHub.comingSoon')}
            onPress={() => { setSheet('card'); }}
          />
        </SettingsBlockSection>

        <SettingsBlockSection index={2}>
          {capabilities.proPurchase ? (
            <SettingsBlockRow
              icon="star"
              leading={<CredsMark size={18} />}
              title={t('settingsHub.plan')}
              trailingText={designUnlocked ? 'Pro' : t('settingsHub.planFree')}
              onPress={() => { router.push('/settings/pro'); }}
            />
          ) : null}
          <SettingsBlockRow
            icon="moon"
            title={t('settingsHub.appearance')}
            trailingText={t(COLOR_MODES.find((mode) => mode.value === colorScheme)?.labelKey ?? 'appearance.colorMode.system')}
            onPress={() => { setSheet('appearance'); }}
          />
          <SettingsBlockRow
            icon="globe"
            title={t('settingsHub.language')}
            trailingText={LANGUAGES.find((entry) => entry.value === language)?.label}
            onPress={() => { setSheet('language'); }}
          />
          <SettingsBlockRow
            icon="calendar"
            title={t('settingsHub.dateFormat')}
            trailingText={dateFormat === 'system' ? t('appearance.colorMode.system') : DATE_FORMATS.find((entry) => entry.value === dateFormat)?.label}
            onPress={() => { setSheet('dateFormat'); }}
          />
        </SettingsBlockSection>

        <SettingsBlockSection index={3}>
          <SettingsBlockRow
            icon="info.circle"
            title={t('settingsHub.about')}
            trailingText={Constants.expoConfig?.version}
            onPress={() => { router.push('/settings/about'); }}
          />
          <SettingsBlockRow
            icon="trash"
            title={t('settingsHub.resetAndDelete')}
            onPress={() => { router.push('/settings/reset'); }}
          />
          {developerMode ? (
            <SettingsBlockRow
              icon="hammer"
              title={t('developer.title')}
              onPress={() => { router.push('/settings/developer'); }}
            />
          ) : null}
        </SettingsBlockSection>
      </ScrollView>

      <ChoiceSheet
        visible={sheet === 'appearance'}
        title={t('settingsHub.appearance')}
        options={COLOR_MODES.map((mode) => ({ value: mode.value, label: t(mode.labelKey) }))}
        value={colorScheme}
        onChange={(next) => { setPref('appColorScheme', next); }}
        onClose={close}
      />
      <ChoiceSheet
        visible={sheet === 'language'}
        title={t('settingsHub.language')}
        options={LANGUAGES}
        value={language}
        onChange={(next) => {
          setPref('language', next);
          void i18n.changeLanguage(next);
        }}
        onClose={close}
      />
      <ChoiceSheet
        visible={sheet === 'dateFormat'}
        title={t('settingsHub.dateFormat')}
        options={[...DATE_FORMATS, { value: 'system' as const, label: t('appearance.colorMode.system') }]}
        value={dateFormat}
        onChange={(next) => { setPref('dateFormat', next); }}
        onClose={close}
      />
      <ChoiceSheet
        visible={sheet === 'updates'}
        title={t('settingsHub.contactUpdates')}
        options={[{ value: 'on', label: t('common.on') }, { value: 'off', label: t('common.off') }]}
        value={updatesEnabled ? 'on' : 'off'}
        onChange={(next) => { setUpdatesEnabled(next === 'on'); }}
        onClose={close}
      />
      <PhysicalCardSheet
        visible={sheet === 'card'}
        name={ownerName.length > 0 ? ownerName : null}
        address={address ?? t('present.unpublished')}
        onClose={close}
      />
    </View>
  );
}
