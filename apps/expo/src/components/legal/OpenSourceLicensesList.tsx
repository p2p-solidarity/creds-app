/**
 * Settings → Open-source licenses: every third-party component in this build,
 * grouped by where it comes from (JavaScript, iOS, Android, Rust, fonts), as
 * rounded setting groups. A row opens the component's license text. The list
 * is long (~800 rows), so it is one FlashList of headers and rows (recycled), not
 * a ScrollView of SettingsBlockSections.
 */
import { router } from 'expo-router';
import { type ReactNode } from 'react';
import { FlashList } from '@shopify/flash-list';
import { Linking, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { SettingsBlockRow } from '@/components/settings/SettingsBlocks';
import { ThemedSurface, ThemedText } from '@/components/themed';
import { useThemeColors } from '@/constants/useThemeColors';
import { useTranslation } from '@/i18n';
import { LICENSE_GROUPS, licenseKey, type LicenseGroupId, type LicenseItem } from '@/legal/licenses';

export const APP_SOURCE_URL = 'https://github.com/p2p-solidarity/creds-app';

interface Row {
  readonly item: LicenseItem;
  readonly key: string;
}

type Entry =
  | { readonly kind: 'header'; readonly key: string; readonly id: LicenseGroupId; readonly count: number; readonly top: boolean }
  | { readonly kind: 'row'; readonly key: string; readonly row: Row; readonly first: boolean; readonly last: boolean };

export function OpenSourceLicensesList(): ReactNode {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const entries: Entry[] = LICENSE_GROUPS.filter((g) => g.items.length > 0).flatMap((g, gi): Entry[] => [
    { kind: 'header', key: `h:${g.id}`, id: g.id, count: g.items.length, top: gi === 0 },
    ...g.items.map((item, i): Entry => {
      const key = licenseKey(g.id, i);
      return { kind: 'row', key, row: { item, key }, first: i === 0, last: i === g.items.length - 1 };
    }),
  ]);

  return (
    <FlashList
      data={entries}
      keyExtractor={(entry) => entry.key}
      getItemType={(entry) => entry.kind}
      contentContainerStyle={{ paddingTop: 16, paddingBottom: 48 + insets.bottom }}
      ListHeaderComponent={
        <View style={{ gap: 16, marginBottom: 24 }}>
          <ThemedText variant="bodyMedium" tone="secondary" className="px-4" style={{ lineHeight: 23 }}>
            {t('licenses.intro')}
          </ThemedText>
          <ThemedSurface className="mx-4 overflow-hidden">
            <SettingsBlockRow
              icon="chevron.left.forwardslash.chevron.right"
              title={t('licenses.appSource')}
              subtitle={t('licenses.appSourceSubtitle')}
              onPress={() => { void Linking.openURL(APP_SOURCE_URL); }}
            />
          </ThemedSurface>
        </View>
      }
      renderItem={({ item: entry }) =>
        entry.kind === 'header' ? (
          <ThemedText variant="bodyMedium" className="px-4" style={{ marginBottom: 8, marginTop: entry.top ? 0 : 24 }}>
            {`${t(`licenses.group.${entry.id}`)} · ${String(entry.count)}`}
          </ThemedText>
        ) : (
          <LicenseRow row={entry.row} first={entry.first} last={entry.last} />
        )
      }
    />
  );
}

function LicenseRow({ row, first, last }: { readonly row: Row; readonly first: boolean; readonly last: boolean }): ReactNode {
  const c = useThemeColors();
  const { item } = row;
  const subtitle = item.version ? `${item.version} · ${item.license}` : item.license;
  return (
    <PressableScale
      onPress={() => { router.push({ pathname: '/legal/licenses/[id]', params: { id: row.key } }); }}
      accessibilityRole="button"
      accessibilityLabel={item.name}
      containerStyle={{ marginHorizontal: 16 }}
    >
      <View
        className={`flex-row items-center border-x border-divider bg-cardBg ${first ? 'rounded-t-card border-t' : ''} ${last ? 'rounded-b-card border-b' : ''}`}
        style={{ paddingHorizontal: 14, paddingVertical: 12 }}
      >
        <View className="flex-1" style={{ gap: 2 }}>
          <ThemedText variant="bodyMedium" numberOfLines={1}>{item.name}</ThemedText>
          <ThemedText variant="bodySmall" tone="tertiary" numberOfLines={1}>{subtitle}</ThemedText>
        </View>
        <SfIcon name="chevron.right" size={12} weight="semibold" color={c.text3} />
      </View>
      {last ? null : <View className="border-x border-divider bg-cardBg"><View className="bg-divider" style={{ height: 0.5, marginLeft: 14 }} /></View>}
    </PressableScale>
  );
}
