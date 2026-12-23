import { BrandIcon } from '@/components/icons/BrandIcon';
import type { BrandIconName } from '@/components/icons/brandGlyphs';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { fadeUpIn } from '@/feedback/motion';
import type { SFSymbol } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Linking, View, type StyleProp, type ViewStyle } from 'react-native';

import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { ThemedSurface, ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { Radius } from '@/constants/radius';
import { appAlert } from '@/feedback/appAlert';
import { useTranslation } from '@/i18n';

export interface PersonDetailContactRow {
  readonly id: string;
  readonly icon?: SFSymbol;
  readonly brand?: BrandIconName;
  readonly index?: number;
  readonly labelKey?: 'personDetail.phone' | 'personDetail.email';
  readonly label?: string;
  readonly value: string;
  readonly url: string;
}

/** A card of tappable link rows (phone, email, social, Page links). */
export function PersonLinksCard({
  rows,
  style,
}: {
  readonly rows: readonly PersonDetailContactRow[];
  readonly style?: StyleProp<ViewStyle>;
}): ReactNode {
  if (rows.length === 0) return null;
  return (
    <ThemedSurface variant="card" style={[{ overflow: 'hidden' }, style]}>
      {rows.map((row, index) => (
        <PersonDetailContactRowView key={row.id} row={row} divided={index < rows.length - 1} />
      ))}
    </ThemedSurface>
  );
}

export function PersonDetailContactRowView({
  row,
  divided = false,
}: {
  readonly row: PersonDetailContactRow;
  readonly divided?: boolean;
}): ReactNode {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const label = row.labelKey ? t(row.labelKey) : row.label ?? '';

  const open = (): void => {
    void Linking.openURL(row.url).catch(() => {
      appAlert({
        title: t('mePage.linkErrorTitle'),
        message: t('mePage.linkErrorMessage'),
      });
    });
  };

  return (
    <Animated.View entering={fadeUpIn(row.index ?? 0, reduceMotion)}>
      <PressableScale
        onPress={open}
        accessibilityRole="link"
        accessibilityLabel={`${label}, ${row.value}`}
        className="flex-row items-center gap-3 px-4"
        style={{ minHeight: 62 }}
      >
        <View style={{ width: 24, alignItems: 'center' }}>
          {row.brand ? <BrandIcon name={row.brand} size={20} color={Colors.text1} /> :
            <SfIcon name={row.icon ?? 'link'} size={18} color={Colors.text1} />}
        </View>
        <View style={{ flex: 1, minWidth: 0, paddingVertical: 9, gap: 1 }}>
          {label ? (
            <ThemedText variant="bodySmall" tone="secondary" numberOfLines={1}>{label}</ThemedText>
          ) : null}
          <ThemedText variant="bodyMedium" numberOfLines={1} selectable>
            {row.value}
          </ThemedText>
        </View>
        <SfIcon name="arrow.up.right" size={13} color={Colors.text3} />
        {divided ? <RowDivider /> : null}
      </PressableScale>
    </Animated.View>
  );
}

export function ChipBase({
  icon,
  iconColor,
  label,
  labelColor,
}: {
  readonly icon: SFSymbol;
  readonly iconColor: string;
  readonly label: string;
  readonly labelColor?: string;
}): ReactNode {
  return (
    <ThemedSurface
      variant="inset"
      className="flex-row items-center gap-1.5 px-2 py-1"
      style={{ borderRadius: Radius.pill }}
    >
      <SfIcon name={icon} size={11} color={iconColor} />
      <ThemedText
        variant="caption"
        tone="secondary"
        numberOfLines={1}
        style={labelColor ? { color: labelColor } : undefined}>
        {label}
      </ThemedText>
    </ThemedSurface>
  );
}

function RowDivider(): ReactNode {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 52,
        right: 0,
        bottom: 0,
        borderBottomWidth: 0.5,
        borderBottomColor: Colors.divider,
      }}
    />
  );
}

