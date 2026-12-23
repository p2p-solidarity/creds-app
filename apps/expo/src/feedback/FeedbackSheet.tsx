/**
 * The bottom panel every app-wide popup sits in: confirmations, notices and the
 * error report (HANDOFF 2026-12: sheet corners 16, an edge line on top, no
 * floating card or shadow). Title left, one text action right, then the body.
 *
 * It lives inside `WindowOverlay`, not `BottomSheet`: these popups must show
 * above a native sheet that is already presented.
 */
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/common/PressableScale';
import { ThemedText } from '@/components/themed';
import { ContentWidth } from '@/constants/layout';
import { Radius } from '@/constants/radius';
import { useThemeColors } from '@/constants/useThemeColors';
import { TIMING } from '@/feedback/motion';

/** Sheet travel on entrance; dropped under Reduce Motion (the fade stays). */
const RISE_PX = 24;

/** Absorbs taps on the panel so they do not reach the dismiss backdrop. */
const absorbPress = (): void => undefined;

export interface FeedbackSheetProps {
  readonly title: string;
  /** The right-hand text action: the way out that changes nothing. */
  readonly action: { readonly label: string; readonly onPress: () => void };
  /** A tap on the backdrop. */
  readonly onDismiss: () => void;
  readonly children: ReactNode;
}

export function FeedbackSheet({ title, action, onDismiss, children }: FeedbackSheetProps): ReactNode {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const rise = useSharedValue(reduceMotion ? 0 : RISE_PX);
  const opacity = useSharedValue(0);

  useEffect(() => {
    rise.value = withTiming(0, TIMING.enter);
    opacity.value = withTiming(1, TIMING.enter);
  }, [opacity, rise]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const panelStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: rise.value }],
  }));

  return (
    <View style={styles.root}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.overlayBg }, backdropStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onDismiss} accessibilityLabel={action.label} />
      </Animated.View>
      <Animated.View style={[styles.column, panelStyle]}>
        <Pressable
          onPress={absorbPress}
          accessibilityViewIsModal
          style={{
            borderTopLeftRadius: Radius.sheet,
            borderTopRightRadius: Radius.sheet,
            borderTopWidth: 1,
            borderTopColor: c.primaryBlue,
            backgroundColor: c.pageBg,
            paddingHorizontal: 20,
            paddingTop: 14,
            paddingBottom: Math.max(insets.bottom, 16) + 12,
            gap: 12,
          }}>
          <View style={styles.header}>
            <ThemedText variant="titleLarge" accessibilityRole="header" style={styles.title}>
              {title}
            </ThemedText>
            <PressableScale
              haptic="tap"
              onPress={action.onPress}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              style={styles.action}>
              <ThemedText variant="bodyMedium" style={{ color: c.primaryBlue, fontWeight: '600' }}>
                {action.label}
              </ThemedText>
            </PressableScale>
          </View>
          {children}
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  column: { width: '100%', maxWidth: ContentWidth.page, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1 },
  action: { minHeight: 44, minWidth: 44, alignItems: 'flex-end', justifyContent: 'center' },
});
