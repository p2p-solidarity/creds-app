/**
 * SettingsBlock primitives — shared by every settings screen so they look the
 * same: a large left title, then 56pt rows on 1px dividers, straight on the
 * page background (HANDOFF 2026-12: lists use dividers, not cards).
 *
 * Copy budget: a section gets at most ONE short footer line. Anything longer
 * goes behind an ⓘ passed as the `accessory` (`InfoButton`), unless the user
 * needs it to act safely — then it stays on screen, shortened.
 */
import type { SFSymbol } from 'expo-symbols';
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { MarkerText } from '@/components/common/MarkerText';
import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { ThemedSwitch, ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { useThemeColors } from '@/constants/useThemeColors';
import { fadeUpIn, SCALE } from '@/feedback/motion';

// ─────────────────────────────────────────────────────────────────────────────
// Entrance — sections fade up in a 40 ms cascade the first time they mount.
// Reanimated `entering` only runs on mount, so a re-render never replays it.
// Reduced motion keeps the fade and drops the rise.
// ─────────────────────────────────────────────────────────────────────────────

export function SettingsEnter({
  index,
  style,
  children,
}: {
  index: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <Animated.View entering={fadeUpIn(index, reduceMotion)} style={style}>
      {children}
    </Animated.View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Section — optional heading + rows on 1px dividers + optional footer
// ─────────────────────────────────────────────────────────────────────────────

export function SettingsBlockSection({
  title,
  footer,
  accessory,
  index,
  children,
}: {
  /** Omit when the rows speak for themselves (the hub's groups). */
  title?: string;
  /** One short line. Longer context belongs in `accessory` (an ⓘ). */
  footer?: string;
  /** Trailing control beside the title — typically an `InfoButton`. */
  accessory?: ReactNode;
  /** Position in the screen's entrance cascade; omit for no entrance. */
  index?: number;
  children: ReactNode;
}) {
  const body = (
    <>
      {title !== undefined ? (
        <View className="flex-row items-center" style={{ gap: 6 }}>
          <ThemedText variant="titleLarge" accessibilityRole="header">{title}</ThemedText>
          {accessory}
        </View>
      ) : null}
      <View className="border-b border-divider">{children}</View>
      {footer ? <ThemedText variant="bodySmall" tone="secondary">{footer}</ThemedText> : null}
    </>
  );
  const style: ViewStyle = { paddingHorizontal: SETTINGS_GUTTER, gap: 10 };
  if (index === undefined) return <View style={style}>{body}</View>;
  return <SettingsEnter index={index} style={style}>{body}</SettingsEnter>;
}

export const SETTINGS_GUTTER = 20;

/** The one row frame: 56pt, a 1px line above, icon, title and what trails it. */
function RowFrame({
  icon,
  leading,
  title,
  subtitle,
  color,
  disabled = false,
  children,
}: {
  icon?: SFSymbol;
  leading?: ReactNode;
  title: string;
  subtitle?: string;
  color?: string;
  disabled?: boolean;
  children?: ReactNode;
}) {
  const c = useThemeColors();
  const ink = color ?? c.text1;
  return (
    <View
      className="flex-row items-center border-t border-divider"
      style={{ minHeight: 56, paddingVertical: 8, gap: 12, opacity: disabled ? 0.5 : 1 }}>
      <View style={{ width: 22, alignItems: 'center', justifyContent: 'center' }}>
        {leading ?? (icon ? <SfIcon name={icon} size={18} color={ink} /> : null)}
      </View>
      <View className="flex-1">
        <ThemedText variant="bodyMedium" style={{ fontSize: 16, color: ink }}>{title}</ThemedText>
        {subtitle ? <ThemedText variant="bodySmall" tone="secondary">{subtitle}</ThemedText> : null}
      </View>
      {children}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Standard row — icon + title + (subtitle) + (value) + (chevron)
// ─────────────────────────────────────────────────────────────────────────────

export interface SettingsBlockRowProps {
  icon?: SFSymbol;
  /** Drawn in the icon slot instead of `icon` — e.g. the creds mark on 方案. */
  leading?: ReactNode;
  title: string;
  subtitle?: string;
  trailingText?: string;
  /** Puts the value on a marker stroke: something here still needs doing. */
  trailingMarker?: string;
  showsChevron?: boolean;
  iconColor?: string;
  titleColor?: string;
  onPress?: () => void;
  disabled?: boolean;
}

export function SettingsBlockRow({
  icon,
  leading,
  title,
  subtitle,
  trailingText,
  trailingMarker,
  showsChevron = true,
  iconColor,
  titleColor,
  onPress,
  disabled = false,
}: SettingsBlockRowProps) {
  const c = useThemeColors();
  const content = (
    <RowFrame icon={icon} leading={leading} title={title} subtitle={subtitle} color={titleColor ?? iconColor} disabled={disabled}>
      {trailingText === undefined ? null : trailingMarker !== undefined ? (
        <View style={{ alignSelf: 'center' }}><MarkerText marker={trailingMarker}>{trailingText}</MarkerText></View>
      ) : (
        <ThemedText variant="bodySmall" tone="secondary" numberOfLines={1} style={{ fontSize: 14, maxWidth: '50%' }}>
          {trailingText}
        </ThemedText>
      )}
      {showsChevron ? <SfIcon name="chevron.right" size={13} color={c.text2} /> : null}
    </RowFrame>
  );

  if (!onPress || disabled) return content;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={trailingText === undefined ? title : `${title}, ${trailingText}`}>
      {content}
    </PressableScale>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Danger row — destructive ink on icon + title, no chevron
// ─────────────────────────────────────────────────────────────────────────────

export function SettingsBlockDangerRow({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: SFSymbol;
  title: string;
  subtitle?: string;
  onPress?: () => void;
}) {
  const content = <RowFrame icon={icon} title={title} subtitle={subtitle} color={Colors.destructive} />;
  if (!onPress) return content;
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" accessibilityLabel={title}>
      {content}
    </PressableScale>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Toggle row — icon + label + (subtitle) + Switch
// ─────────────────────────────────────────────────────────────────────────────

export function SettingsBlockToggleRow({
  icon,
  title,
  subtitle,
  iconColor,
  value,
  onValueChange,
  disabled = false,
}: {
  icon: SFSymbol;
  title: string;
  subtitle?: string;
  iconColor?: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <RowFrame icon={icon} title={title} subtitle={subtitle} color={iconColor} disabled={disabled}>
      <ThemedSwitch value={value} onValueChange={onValueChange} disabled={disabled} accessibilityLabel={title} />
    </RowFrame>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Info row — icon + label + read-only value
// ─────────────────────────────────────────────────────────────────────────────

export function SettingsBlockInfoRow({
  icon,
  title,
  value,
  iconColor,
}: {
  icon: SFSymbol;
  title: string;
  value: string;
  iconColor?: string;
}) {
  return <SettingsBlockRow icon={icon} title={title} trailingText={value} iconColor={iconColor} showsChevron={false} />;
}

// ─────────────────────────────────────────────────────────────────────────────
// Screen title — a 44pt icon row, then the large title at the left gutter. A tab
// root passes no leading action, so the title sits alone.
// ─────────────────────────────────────────────────────────────────────────────

export interface SettingsScreenTitleLeadingAction {
  icon?: SFSymbol;
  accessibilityLabel: string;
  onPress: () => void;
}

export interface SettingsScreenTitleTrailingAction {
  icon: SFSymbol;
  accessibilityLabel: string;
  onPress: () => void;
}

export function SettingsScreenTitle({
  title,
  leadingAction,
  trailingAction,
}: {
  title: string;
  leadingAction?: SettingsScreenTitleLeadingAction;
  trailingAction?: SettingsScreenTitleTrailingAction;
}) {
  return (
    <View style={{ paddingHorizontal: SETTINGS_GUTTER, paddingBottom: 16 }}>
      {leadingAction != null || trailingAction != null ? (
        <View className="flex-row items-center justify-between" style={{ height: 44 }}>
          {leadingAction ? (
            <NavIcon {...leadingAction} icon={leadingAction.icon ?? 'chevron.left'} edge="left" />
          ) : <View />}
          {trailingAction ? <NavIcon {...trailingAction} edge="right" /> : null}
        </View>
      ) : null}
      <ThemedText
        variant="headlineLarge"
        accessibilityRole="header"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        style={{ marginTop: 4 }}>
        {title}
      </ThemedText>
    </View>
  );
}

function NavIcon({
  icon,
  accessibilityLabel,
  onPress,
  edge,
}: {
  icon: SFSymbol;
  accessibilityLabel: string;
  onPress: () => void;
  edge: 'left' | 'right';
}) {
  const c = useThemeColors();
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={SCALE.icon}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      containerStyle={edge === 'left' ? { marginLeft: -12 } : { marginRight: -12 }}
      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <SfIcon name={icon} size={20} color={c.text1} />
    </PressableScale>
  );
}
