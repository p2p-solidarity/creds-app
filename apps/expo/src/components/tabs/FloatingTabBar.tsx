/**
 * FloatingTabBar — a glass capsule over the content (HANDOFF 2026-12 §1). The
 * current tab carries the owner's marker colour behind its icon and label;
 * system tab bars cannot draw that, so the bar is ours on every OS version.
 *
 * Tab order and fallback labels come from `primaryTabs`, so the bar cannot
 * drift from the Expo Router layout.
 */
import { BlurView } from 'expo-blur';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useEffect, useRef, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { PressableScale } from '@/components/common/PressableScale';
import { useReduceTransparency } from '@/components/common/useReduceTransparency';
import { ThemedText } from '@/components/themed';
import { Colors, colorFor, type ThemeScheme } from '@/constants/Colors';
import { TAB_BAR } from '@/constants/layout';
import { Radius, shadow } from '@/constants/radius';
import { useThemeColors } from '@/constants/useThemeColors';
import { tabBarScheme, useTabSurfaceStore } from '@/navigation/tabSurface';
import { haptic } from '@/feedback/haptics';
import { DURATION, EASE_OUT, SCALE, SPRING, TIMING } from '@/feedback/motion';
import { primaryTabForRoute, type PrimaryTabIcon } from '@/navigation/primaryTabs';
import { useMarker } from '@/page/marker';

interface TabRoute {
  readonly key: string;
  readonly name: string;
}

type TabDescriptors = Readonly<Record<string, {
  readonly options: {
    readonly title?: string;
    /** `{ display: 'none' }` while a screen needs the bottom edge itself. */
    readonly tabBarStyle?: unknown;
  };
}>>;

// expo-router 58's `tabBar` gets `emitter` + `navigateToTab`, not `navigation`
// (its own BottomTabBar does the same). Keep this shape assignable from the
// router's props with no cast, so the next contract change fails typecheck
// instead of crashing on the first tab tap.
interface TabEmitterLike {
  readonly emit: (event: { type: 'tabPress'; target: string; canPreventDefault: true }) => {
    readonly defaultPrevented: boolean;
  };
}

interface TabStateLike {
  readonly index: number;
  readonly routes: readonly TabRoute[];
}

export interface FloatingTabBarProps {
  readonly state: TabStateLike;
  readonly descriptors: TabDescriptors;
  readonly emitter: TabEmitterLike;
  readonly navigateToTab: (routeKey: string) => void;
}

export function FloatingTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
}: FloatingTabBarProps): ReactNode {
  const insets = useSafeAreaInsets();
  const app = useThemeColors().scheme;
  const marker = useMarker();
  const current = state.routes[state.index];
  // Over a Page or a metal ground the bar takes that surface's lightness, so
  // it neither glows grey-violet on a cream Page nor vanishes on dark steel.
  const surface = useTabSurfaceStore((s) => (current === undefined ? undefined : s.byRoute[current.name]));
  const scheme = tabBarScheme(surface, app);
  if (current && isHidden(descriptors[current.key]?.options.tabBarStyle)) return null;

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        // The home indicator sits inside the 22pt gap; Android's 3-button bar
        // is taller than that and pushes the capsule up.
        bottom: Math.max(TAB_BAR.bottom, insets.bottom - 12),
        alignItems: 'center',
        paddingHorizontal: 16,
      }}>
      <View
        accessibilityRole="tablist"
        style={{ width: '100%', maxWidth: TAB_BAR.width, height: TAB_BAR.height, borderRadius: Radius.pill, ...shadow('tab') }}>
        <TabBarMaterial scheme={scheme} />
        <View style={{ flex: 1, flexDirection: 'row', padding: 4 }}>
          {state.routes.map((route, index) => {
            const isSelected = state.index === index;
            const tab = primaryTabForRoute(route.name);
            const label = descriptors[route.key]?.options.title ?? tab?.fallbackLabel ?? route.name;
            return (
              <TabButton
                key={route.key}
                label={label}
                icon={tab?.icon}
                isSelected={isSelected}
                marker={marker}
                ink={colorFor('text1', scheme)}
                onPress={() => {
                  if (isSelected) return;
                  haptic('tap');
                  const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                  if (!event.defaultPrevented) navigateToTab(route.key);
                }}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

function isHidden(style: unknown): boolean {
  return typeof style === 'object' && style !== null && 'display' in style && style.display === 'none';
}

/** System glass on iOS 26+, a blur under a thin fill on older iOS, and a
 *  near-solid fill on Android or with Reduce Transparency on. */
function TabBarMaterial({ scheme }: { readonly scheme: ThemeScheme }): ReactNode {
  const reduceTransparency = useReduceTransparency();
  const box = [StyleSheet.absoluteFill, { borderRadius: Radius.pill, overflow: 'hidden' as const }];
  if (Platform.OS !== 'ios' || reduceTransparency) {
    return <View style={[box, { backgroundColor: colorFor('tabSolid', scheme), borderWidth: 1, borderColor: colorFor('tabEdge', scheme) }]} />;
  }
  if (GLASS_AVAILABLE) {
    return (
      <View style={box}>
        <GlassView glassEffectStyle="regular" colorScheme={scheme} style={[StyleSheet.absoluteFill, { borderRadius: Radius.pill }]} />
        {/* Bare glass takes on a light Page and washes out the white labels. */}
        {scheme === 'dark' ? <View style={[StyleSheet.absoluteFill, { backgroundColor: Colors.tabGlassDark }]} /> : null}
      </View>
    );
  }
  return (
    <View style={[box, { borderWidth: 1, borderColor: colorFor('tabEdge', scheme) }]}>
      <BlurView intensity={40} tint={scheme} style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colorFor('tabGlass', scheme) }]} />
    </View>
  );
}

/** Some iOS 26 betas report the look but lack the API; both must hold. */
const GLASS_AVAILABLE = Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

function TabButton({
  label,
  icon,
  isSelected,
  marker,
  ink,
  onPress,
}: {
  readonly label: string;
  readonly icon?: PrimaryTabIcon;
  readonly isSelected: boolean;
  readonly marker: string;
  readonly ink: string;
  readonly onPress: () => void;
}): ReactNode {
  const tint = isSelected ? Colors.markerInk : ink;
  const reduceMotion = useReducedMotion();
  // The marker fades in behind the new tab and its icon lifts a hair, then
  // settles with the over-damped press spring. Only a real switch animates.
  const shown = useSharedValue(isSelected ? 1 : 0);
  const lift = useSharedValue(1);
  const wasSelected = useRef(isSelected);
  useEffect(() => {
    const becameSelected = isSelected && !wasSelected.current;
    wasSelected.current = isSelected;
    shown.value = reduceMotion ? (isSelected ? 1 : 0) : withTiming(isSelected ? 1 : 0, TIMING.fast);
    if (becameSelected && !reduceMotion) {
      lift.value = withSequence(withTiming(TAB_SELECT_LIFT, { duration: DURATION.press, easing: EASE_OUT }), withSpring(1, SPRING.press));
    }
  }, [isSelected, reduceMotion, shown, lift]);
  const markerStyle = useAnimatedStyle(() => ({ opacity: shown.value }));
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: lift.value }] }));
  return (
    <PressableScale
      fill
      haptic={false}
      scaleTo={SCALE.icon}
      accessibilityRole="tab"
      accessibilityState={{ selected: isSelected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        borderRadius: Radius.pill,
      }}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: Radius.pill, backgroundColor: marker }, markerStyle]} />
      <Animated.View style={iconStyle}>
        {icon ? <PrimaryTabGlyph name={icon} size={22} color={tint} /> : null}
      </Animated.View>
      <ThemedText variant="caption" numberOfLines={1} style={{ color: tint, fontSize: 11, lineHeight: 14 }}>
        {label}
      </ThemedText>
    </PressableScale>
  );
}

/** Barely there: tabs are switched dozens of times a day. */
const TAB_SELECT_LIFT = 1.04;

/** Exact Figma paths from creds-design/design/figma/icons. Keeping these
 * local to the tab renderer preserves the shared icon system's name→glyph
 * boundary without falling back to SF Symbols on either platform. */
function PrimaryTabGlyph({
  name,
  size,
  color,
}: {
  readonly name: PrimaryTabIcon;
  readonly size: number;
  readonly color: string;
}): ReactNode {
  const glyph = TAB_GLYPHS[name];
  return (
    <Svg width={size} height={size} viewBox={glyph.viewBox} fill="none">
      <Path
        d={glyph.d}
        stroke={color}
        strokeWidth={glyph.strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const TAB_GLYPHS: Readonly<Record<PrimaryTabIcon, {
  readonly viewBox: string;
  readonly strokeWidth: number;
  readonly d: string;
}>> = {
  'tab-page': {
    viewBox: '0 0 24 24',
    strokeWidth: 1.5,
    d: 'M5.3163 19.4384C5.92462 18.0052 7.34492 17 9 17H15C16.6551 17 18.0754 18.0052 18.6837 19.4384M16 9.5C16 11.7091 14.2091 13.5 12 13.5C9.79086 13.5 8 11.7091 8 9.5C8 7.29086 9.79086 5.5 12 5.5C14.2091 5.5 16 7.29086 16 9.5ZM22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z',
  },
  'tab-present': {
    viewBox: '0 0 22 22',
    strokeWidth: 1.5,
    d: 'M19.25 13.75V14.85C19.25 16.3901 19.25 17.1602 18.9503 17.7485C18.6866 18.2659 18.2659 18.6866 17.7485 18.9503C17.1602 19.25 16.3901 19.25 14.85 19.25H7.15C5.60986 19.25 4.83978 19.25 4.25153 18.9503C3.73408 18.6866 3.31338 18.2659 3.04973 17.7485C2.75 17.1602 2.75 16.3901 2.75 14.85V13.75M6.41667 7.33333L11 2.75L15.5833 7.33333M11 2.75V13.75',
  },
  'tab-contacts': {
    viewBox: '0 0 24 24',
    strokeWidth: 1.5,
    d: 'M18 15.8369C19.4559 16.5683 20.7041 17.742 21.6152 19.2096C21.7956 19.5003 21.8858 19.6456 21.917 19.8468C21.9804 20.2558 21.7008 20.7585 21.3199 20.9204C21.1325 21 20.9216 21 20.5 21M16 11.5322C17.4817 10.7959 18.5 9.26686 18.5 7.5C18.5 5.73314 17.4817 4.20411 16 3.46776M14 7.5C14 9.98528 11.9852 12 9.49996 12C7.01468 12 4.99996 9.98528 4.99996 7.5C4.99996 5.01472 7.01468 3 9.49996 3C11.9852 3 14 5.01472 14 7.5ZM2.55919 18.9383C4.1535 16.5446 6.66933 15 9.49996 15C12.3306 15 14.8464 16.5446 16.4407 18.9383C16.79 19.4628 16.9646 19.725 16.9445 20.0599C16.9289 20.3207 16.7579 20.64 16.5495 20.7976C16.2819 21 15.9138 21 15.1776 21H3.82232C3.08613 21 2.71804 21 2.4504 20.7976C2.24201 20.64 2.07105 20.3207 2.05539 20.0599C2.03529 19.725 2.20992 19.4628 2.55919 18.9383Z',
  },
  'tab-settings': {
    viewBox: '0 0 24 24',
    strokeWidth: 1.5,
    d: 'M9.39504 19.3711L9.97949 20.6856C10.1532 21.0768 10.4368 21.4093 10.7957 21.6426C11.1547 21.8759 11.5736 22.0001 12.0017 22C12.4298 22.0001 12.8488 21.8759 13.2077 21.6426C13.5667 21.4093 13.8502 21.0768 14.0239 20.6856L14.6084 19.3711C14.8164 18.9047 15.1664 18.5159 15.6084 18.26C16.0532 18.0034 16.5677 17.8941 17.0784 17.9478L18.5084 18.1C18.934 18.145 19.3636 18.0656 19.7451 17.8713C20.1265 17.6771 20.4434 17.3763 20.6573 17.0056C20.8714 16.635 20.9735 16.2103 20.951 15.7829C20.9285 15.3555 20.7825 14.9438 20.5306 14.5978L19.6839 13.4344C19.3825 13.0171 19.2214 12.5148 19.2239 12C19.2238 11.4866 19.3864 10.9864 19.6884 10.5711L20.535 9.40778C20.7869 9.06175 20.933 8.65007 20.9554 8.22267C20.9779 7.79528 20.8759 7.37054 20.6617 7C20.4478 6.62923 20.1309 6.32849 19.7495 6.13423C19.3681 5.93997 18.9385 5.86053 18.5128 5.90556L17.0828 6.05778C16.5722 6.11141 16.0576 6.00212 15.6128 5.74556C15.1699 5.48825 14.8199 5.09736 14.6128 4.62889L14.0239 3.31444C13.8502 2.92317 13.5667 2.59072 13.2077 2.3574C12.8488 2.12408 12.4298 1.99993 12.0017 2C11.5736 1.99993 11.1547 2.12408 10.7957 2.3574C10.4368 2.59072 10.1532 2.92317 9.97949 3.31444L9.39504 4.62889C9.18797 5.09736 8.83792 5.48825 8.39504 5.74556C7.95026 6.00212 7.43571 6.11141 6.92504 6.05778L5.4906 5.90556C5.06493 5.86053 4.63534 5.93997 4.25391 6.13423C3.87249 6.32849 3.55561 6.62923 3.34171 7C3.12753 7.37054 3.02549 7.79528 3.04798 8.22267C3.07046 8.65007 3.2165 9.06175 3.46838 9.40778L4.31504 10.5711C4.61698 10.9864 4.77958 11.4866 4.77949 12C4.77958 12.5134 4.61698 13.0137 4.31504 13.4289L3.46838 14.5922C3.2165 14.9382 3.07046 15.3499 3.04798 15.7773C3.02549 16.2047 3.12753 16.6295 3.34171 17C3.55582 17.3706 3.87274 17.6712 4.25411 17.8654C4.63548 18.0596 5.06496 18.1392 5.4906 18.0944L6.9206 17.9422C7.43127 17.8886 7.94581 17.9979 8.3906 18.2544C8.83513 18.511 9.18681 18.902 9.39504 19.3711Z M11.9999 15C13.6568 15 14.9999 13.6569 14.9999 12C14.9999 10.3431 13.6568 9 11.9999 9C10.3431 9 8.99992 10.3431 8.99992 12C8.99992 13.6569 10.3431 15 11.9999 15Z',
  },
};
