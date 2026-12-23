/**
 * BottomSheet — the redesign's sheet: the screen stays visible above it, the
 * title sits left and one text action right. Built on `SlideUpSheet`, so it has
 * the same exit animation; the content scrolls once it outgrows `maxHeight` and
 * rises with the keyboard.
 */
import type { ReactNode } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/common/PressableScale';
import { SlideUpSheet, type SheetClose } from '@/components/me/SlideUpSheet';
import { ThemedText } from '@/components/themed';
import { Radius } from '@/constants/radius';
import { useThemeColors } from '@/constants/useThemeColors';
import { useTranslation } from '@/i18n';

export interface BottomSheetProps {
  readonly visible: boolean;
  readonly title: string;
  /** Runs once the sheet has left the screen. */
  readonly onClose: () => void;
  /** The right-hand text action; default 完成, which just closes. */
  readonly actionLabel?: string;
  readonly actionDisabled?: boolean;
  /** Replaces closing: call `close` yourself once the work is done. */
  readonly onAction?: (close: SheetClose) => void;
  /** Share of the window the sheet may fill. */
  readonly maxHeight?: number;
  /** `false` keeps the screen above at full brightness (a live preview). */
  readonly dim?: boolean;
  readonly children: ReactNode | ((close: SheetClose) => ReactNode);
}

export function BottomSheet({
  visible,
  title,
  onClose,
  actionLabel,
  actionDisabled = false,
  onAction,
  maxHeight = 0.86,
  dim = true,
  children,
}: BottomSheetProps): ReactNode {
  return (
    <SlideUpSheet visible={visible} onClose={onClose} dismissOnBackdrop dim={dim}>
      {(close) => (
        <SheetBody
          title={title}
          actionLabel={actionLabel}
          actionDisabled={actionDisabled}
          onAction={() => {
            if (onAction) onAction(close);
            else close();
          }}
          maxHeight={maxHeight}>
          {typeof children === 'function' ? children(close) : children}
        </SheetBody>
      )}
    </SlideUpSheet>
  );
}

function SheetBody({
  title,
  actionLabel,
  actionDisabled,
  onAction,
  maxHeight,
  children,
}: {
  readonly title: string;
  readonly actionLabel: string | undefined;
  readonly actionDisabled: boolean;
  readonly onAction: () => void;
  readonly maxHeight: number;
  readonly children: ReactNode;
}): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const keyboard = useReanimatedKeyboardAnimation();
  const bottom = Math.max(insets.bottom, 16);
  const lift = useAnimatedStyle(() => ({ paddingBottom: Math.max(-keyboard.height.value, 0) }));
  const label = actionLabel ?? t('common.done');

  return (
    <Animated.View
      style={[
        {
          maxHeight: windowHeight * maxHeight,
          borderTopLeftRadius: Radius.sheet,
          borderTopRightRadius: Radius.sheet,
          borderTopWidth: 1,
          borderTopColor: c.primaryBlue,
          backgroundColor: c.pageBg,
          overflow: 'hidden',
        },
        lift,
      ]}>
      <View className="flex-row items-center justify-between" style={{ paddingHorizontal: 20, paddingTop: 14 }}>
        <ThemedText variant="titleLarge" accessibilityRole="header" numberOfLines={1} style={{ flex: 1 }}>
          {title}
        </ThemedText>
        <PressableScale
          haptic="tap"
          onPress={onAction}
          disabled={actionDisabled}
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ disabled: actionDisabled }}
          style={{ minHeight: 44, minWidth: 44, alignItems: 'flex-end', justifyContent: 'center', opacity: actionDisabled ? 0.4 : 1 }}>
          <ThemedText variant="bodyMedium" style={{ color: c.primaryBlue, fontWeight: '600' }}>{label}</ThemedText>
        </PressableScale>
      </View>
      <ScrollView
        style={{ flexGrow: 0 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: bottom + 12, gap: 18 }}>
        {children}
      </ScrollView>
    </Animated.View>
  );
}
