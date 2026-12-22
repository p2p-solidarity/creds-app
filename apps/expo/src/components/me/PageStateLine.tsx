/**
 * One line that says what state the Page is in and the one thing to do about it
 * (HANDOFF 2026-12 §6). Butter: not finished. Pink: needs fixing. Only the most
 * serious state is ever shown.
 */
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { Radius } from '@/constants/radius';
import { useTranslation } from '@/i18n';

export interface PageState {
  readonly tone: 'unfinished' | 'fix';
  readonly text: string;
  readonly action?: { readonly label: string; readonly onPress: () => void };
  readonly onDismiss?: () => void;
}

export function PageStateLine({ state, floating = false }: { readonly state: PageState; readonly floating?: boolean }): ReactNode {
  const { t } = useTranslation();
  return (
    <View
      accessibilityLiveRegion="polite"
      className="flex-row items-center"
      style={{
        minHeight: 52,
        paddingLeft: floating ? 16 : 20,
        paddingRight: state.onDismiss === undefined ? 20 : 4,
        gap: 12,
        borderRadius: floating ? Radius.button : 0,
        backgroundColor: state.tone === 'fix' ? Colors.markerPink : Colors.markerButter,
      }}>
      <ThemedText variant="bodyMedium" style={{ flex: 1, color: Colors.markerInk, fontWeight: '500', paddingVertical: 8 }}>
        {state.text}
      </ThemedText>
      {state.action ? (
        <PressableScale
          haptic="tap"
          onPress={state.action.onPress}
          accessibilityRole="button"
          accessibilityLabel={state.action.label}
          style={{ minHeight: 44, justifyContent: 'center' }}>
          <ThemedText variant="bodyMedium" style={{ color: Colors.markerInk, fontWeight: '600', textDecorationLine: 'underline' }}>
            {state.action.label}
          </ThemedText>
        </PressableScale>
      ) : null}
      {state.onDismiss ? (
        <PressableScale
          haptic="tap"
          onPress={state.onDismiss}
          accessibilityRole="button"
          accessibilityLabel={t('pageDesign.dismissAlert')}
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <SfIcon name="xmark" size={13} color={Colors.markerInk} />
        </PressableScale>
      ) : null}
    </View>
  );
}
