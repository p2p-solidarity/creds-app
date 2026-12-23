/**
 * PageHeaderAction — the 44pt control that floats over a Page, a cover or the
 * Present ground: page-coloured box, 1px plum edge, 6pt corners. With `text`
 * the label is drawn beside the glyph (編輯, 掃描).
 */
import type { ReactNode } from 'react';
import type { SFSymbol } from 'expo-symbols';

import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { ThemedText } from '@/components/themed';
import { Radius } from '@/constants/radius';
import type { ThemeScheme } from '@/constants/Colors';
import { themeColorsFor, useThemeColors } from '@/constants/useThemeColors';
import { SCALE } from '@/feedback/motion';

export interface PageHeaderActionProps {
  readonly icon: SFSymbol;
  readonly label: string;
  /** Draw the label too. */
  readonly text?: boolean;
  readonly onPress: () => void;
  /** The lightness of the surface under it, when that is not the app's
   *  (a Page palette, a metal Present ground). */
  readonly scheme?: ThemeScheme;
}

export function PageHeaderAction({ icon, label, text = false, onPress, scheme }: PageHeaderActionProps): ReactNode {
  const app = useThemeColors();
  const c = scheme === undefined ? app : themeColorsFor(scheme);
  return (
    <PressableScale
      haptic="tap"
      scaleTo={SCALE.icon}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        height: 44,
        minWidth: 44,
        paddingHorizontal: text ? 14 : 0,
        flexDirection: 'row',
        gap: 7,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderRadius: Radius.button,
        borderColor: c.primaryBlue,
        backgroundColor: c.pageBg,
      }}>
      <SfIcon name={icon} size={17} color={c.primaryBlue} fixedColor={scheme !== undefined} />
      {text ? (
        <ThemedText variant="bodyMedium" style={{ color: c.primaryBlue, fontWeight: '500' }}>{label}</ThemedText>
      ) : null}
    </PressableScale>
  );
}
