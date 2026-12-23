/**
 * Toast manager.
 *
 * Zustand-backed queue; toasts stack at the top of the screen and slide
 * down on enter / up on exit. Each toast auto-dismisses after `ms`
 * (default 3000). Slide + fade transitions are Reanimated 4 worklets to
 * keep animation off the JS thread when many toasts fire in quick
 * succession. Motion: `TIMING.enter` in, the faster `TIMING.exit` out, both
 * on the app's ease-out; Reduce Motion keeps the fade and drops the slide.
 *
 * Identical consecutive messages are deduped: re-pushing the same
 * (message, tone) within the live window resets its timer instead of
 * stacking a second copy. Prevents the "press a stub button twice and
 * suddenly two toasts look like text inputs" UX bug.
 *
 * Visual (HANDOFF 2026-12 §6, the Page's state line): one flat line with
 * button corners and no shadow. Pink = something failed, butter = heads-up,
 * ink = done / plain news. First line is the message, any further lines the
 * detail; the trailing x closes it early.
 */
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FullWindowOverlay } from 'react-native-screens';
import { create } from 'zustand';

import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { ContentWidth } from '@/constants/layout';
import { Radius } from '@/constants/radius';
import { useThemeColors, type ThemeColors } from '@/constants/useThemeColors';
import { DURATION, SCALE, TIMING } from '@/feedback/motion';
import { useTranslation } from '@/i18n';

export type ToastTone = 'info' | 'success' | 'warning' | 'error';

interface Toast {
  readonly id: number;
  readonly message: string;
  readonly tone: ToastTone;
  readonly ms: number;
}

interface ToastStore {
  readonly toasts: readonly Toast[];
  readonly push: (message: string, tone?: ToastTone, ms?: number) => void;
  readonly pop: (id: number) => void;
}

let nextId = 1;

const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  push: (message, tone = 'info', ms = 3000) => {
    set((s) => {
      const last = s.toasts[s.toasts.length - 1];
      if (last && last.message === message && last.tone === tone) {
        const refreshed: Toast = { id: nextId++, message, tone, ms };
        return { toasts: [...s.toasts.slice(0, -1), refreshed] };
      }
      return { toasts: [...s.toasts, { id: nextId++, message, tone, ms }] };
    });
  },
  pop: (id) => { set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })); },
}));

export function pushToast(
  message: string,
  tone: ToastTone = 'info',
  ms = 3000
): void {
  useToastStore.getState().push(message, tone, ms);
}

interface ToneStyle {
  /** Only "done" carries a mark; pink and butter already say what kind of news it is. */
  readonly icon: 'checkmark' | null;
  readonly ground: string;
  readonly ink: string;
}

function toneStyle(tone: ToastTone, c: ThemeColors): ToneStyle {
  switch (tone) {
    case 'success':
      return { icon: 'checkmark', ground: c.invertedButtonBg, ink: c.invertedButtonText };
    case 'error':
      return { icon: null, ground: Colors.markerPink, ink: Colors.markerInk };
    case 'warning':
      return { icon: null, ground: Colors.markerButter, ink: Colors.markerInk };
    default:
      return { icon: null, ground: c.invertedButtonBg, ink: c.invertedButtonText };
  }
}

function splitTitleBody(message: string): { title: string; body: string | null } {
  const newlineIndex = message.indexOf('\n');
  if (newlineIndex === -1) return { title: message, body: null };
  return {
    title: message.slice(0, newlineIndex).trim(),
    body: message.slice(newlineIndex + 1).trim(),
  };
}

/** How far a toast travels in / out. Small: the fade does the talking. */
const TOAST_TRAVEL_PX = 12;

function ToastItem({ toast }: { readonly toast: Toast }): ReactNode {
  const pop = useToastStore((s) => s.pop);
  const { t } = useTranslation();
  const c = useThemeColors();
  const reduceMotion = useReducedMotion();
  const travel = reduceMotion ? 0 : -TOAST_TRAVEL_PX;
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(travel);
  const style = toneStyle(toast.tone, c);
  const { title, body } = splitTitleBody(toast.message);

  useEffect(() => {
    opacity.value = withTiming(1, TIMING.enter);
    translateY.value = withTiming(0, TIMING.enter);
    const timer = setTimeout(() => {
      opacity.value = withTiming(0, TIMING.exit);
      translateY.value = withTiming(travel, TIMING.exit);
      setTimeout(() => { pop(toast.id); }, DURATION.exit);
    }, toast.ms);
    return () => { clearTimeout(timer); };
  }, [opacity, pop, toast.id, toast.ms, translateY, travel]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  const handleClose = () => {
    opacity.value = withTiming(0, TIMING.exit);
    translateY.value = withTiming(travel, TIMING.exit);
    setTimeout(() => { pop(toast.id); }, DURATION.exit);
  };

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[animStyle, styles.line, { backgroundColor: style.ground }]}>
      {style.icon ? <SfIcon name={style.icon} size={13} weight="semibold" color={style.ink} fixedColor /> : null}
      <View style={styles.content}>
        <ThemedText variant="bodyMedium" style={{ color: style.ink, fontWeight: '500' }}>
          {title}
        </ThemedText>
        {body ? (
          <ThemedText variant="caption" style={{ color: style.ink }}>
            {body}
          </ThemedText>
        ) : null}
      </View>
      <PressableScale
        onPress={handleClose}
        haptic={false}
        scaleTo={SCALE.icon}
        accessibilityRole="button"
        accessibilityLabel={t('common.close')}
        style={styles.close}>
        <SfIcon name="xmark" size={13} color={style.ink} fixedColor />
      </PressableScale>
    </Animated.View>
  );
}

/**
 * Mount once near the top of your layout (`_layout.tsx`). On iOS a presented
 * formSheet/pageSheet covers the root view, so the stack lives in a
 * `FullWindowOverlay`; Android sheets are separate dialog windows, so
 * `ModalSheet` and `SlideUpSheet` mount their own copy instead.
 */
export function ToastOverlay(): ReactNode {
  const toasts = useToastStore((s) => s.toasts);
  const insets = useSafeAreaInsets();
  if (toasts.length === 0) return null;
  const stack = (
    <View
      pointerEvents="box-none"
      style={[styles.overlay, { top: insets.top + 4 }]}
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </View>
  );
  return Platform.OS === 'ios' ? <FullWindowOverlay>{stack}</FullWindowOverlay> : stack;
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    gap: 8,
  },
  line: {
    width: '100%',
    maxWidth: ContentWidth.form,
    alignSelf: 'center',
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 16,
    paddingRight: 4,
    borderRadius: Radius.button,
  },
  content: {
    flex: 1,
    gap: 2,
    paddingVertical: 8,
  },
  close: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
