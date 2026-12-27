/**
 * People-tab entry to the private inbox (docs/ref/16 §4). Syncs on focus;
 * shows a row only when there is something waiting for the user.
 */
import { router } from 'expo-router';
import type { SFSymbol } from 'expo-symbols';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { MarkerText } from '@/components/common/MarkerText';
import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { ThemedText } from '@/components/themed';
import type { ThemeScheme } from '@/constants/Colors';
import { themeColorsFor, useThemeColors } from '@/constants/useThemeColors';
import { useTranslation } from '@/i18n';
import { useMarker } from '@/page/marker';

import {
  usePendingCredentialIncoming,
  usePendingIncoming,
  usePrivateInboxSync,
  useUnsavedContactShares,
} from './usePrivateExchange';

export function PrivateRequestsRow({ scheme }: { readonly scheme?: ThemeScheme } = {}): ReactNode {
  const { t } = useTranslation();
  usePrivateInboxSync();
  const pending = usePendingIncoming();
  const shares = useUnsavedContactShares();
  const credentialRequests = usePendingCredentialIncoming();
  const count = pending.length + shares.length + credentialRequests.length;
  if (count === 0) return null;

  return (
    <WaitingRow
      icon="bubble.left"
      label={t('privateExchange.inbox.title')}
      count={count}
      accessibilityLabel={t('privateExchange.inbox.row', { count })}
      scheme={scheme}
      onPress={() => { router.push('/inbox'); }}
    />
  );
}

/** One line for something waiting: icon, words, the count on the marker. */
export function WaitingRow({
  icon,
  label,
  count,
  accessibilityLabel,
  scheme,
  onPress,
}: {
  readonly icon: SFSymbol;
  readonly label: string;
  readonly count: number;
  readonly accessibilityLabel: string;
  readonly scheme?: ThemeScheme;
  readonly onPress: () => void;
}): ReactNode {
  const app = useThemeColors();
  const c = scheme === undefined ? app : themeColorsFor(scheme);
  const marker = useMarker();
  return (
    <PressableScale
      haptic="tap"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className="flex-row items-center"
      style={{ minHeight: 56, gap: 14, borderTopWidth: 1, borderBottomWidth: 1, marginTop: -1, borderColor: c.divider }}>
      <SfIcon name={icon} size={19} color={c.text1} fixedColor={scheme !== undefined} />
      <ThemedText
        variant="bodyMedium"
        style={{ flex: 1, fontSize: 16, ...(scheme === undefined ? {} : { color: c.text1 }) }}>
        {label}
      </ThemedText>
      <View><MarkerText marker={marker}>{String(count)}</MarkerText></View>
      <SfIcon name="chevron.right" size={13} color={c.text2} fixedColor={scheme !== undefined} />
    </PressableScale>
  );
}
