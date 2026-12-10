import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { CredsMark } from '@/components/brand/CredsMark';
import { ThemedButton, ThemedSurface, ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { fadeUpIn } from '@/feedback/motion';
import { useTranslation } from '@/i18n';
import { getRootDid } from '@/identity/rootKey';
import { recoverOwnPage } from '@/profile/recoverOwnPage';
import { useProfileStore } from '@/profile/store';

type GateState = 'loading' | 'createPage' | 'needsIdentity' | 'error';

export interface MeProfileGateProps {
  readonly onCreatePage: () => void;
  readonly onSetUpIdentity: () => void;
}

export function MeProfileGate({ onCreatePage, onSetUpIdentity }: MeProfileGateProps): ReactNode {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const [state, setState] = useState<GateState>('loading');
  const unreadable = useProfileStore((profile) => profile.status === 'unreadable');
  const [restoring, setRestoring] = useState(false);
  const [restoreFailed, setRestoreFailed] = useState(false);

  const restore = (): void => {
    setRestoring(true);
    setRestoreFailed(false);
    void recoverOwnPage()
      .catch(() => undefined)
      .then(() => {
        if (useProfileStore.getState().status !== 'ready') setRestoreFailed(true);
      })
      .finally(() => { setRestoring(false); });
  };
  const requestId = useRef(0);

  const checkIdentity = useCallback((): void => {
    const currentRequest = ++requestId.current;
    setState('loading');
    void getRootDid()
      .then((result) => {
        if (currentRequest !== requestId.current) return;
        if (result.ok) setState('createPage');
        else if (result.error.kind === 'notProvisioned') setState('needsIdentity');
        else setState('error');
      })
      .catch(() => {
        if (currentRequest === requestId.current) setState('error');
      });
  }, []);

  useEffect(() => {
    checkIdentity();
    return () => {
      requestId.current += 1;
    };
  }, [checkIdentity]);

  return (
    <View className="flex-1 justify-center px-4 pb-24">
      <Animated.View entering={fadeUpIn(0, reduceMotion)}>
        <ThemedSurface variant="outlined" className="gap-4 px-5 py-6">
          {state === 'loading' ? (
            <View className="items-center gap-3 py-2">
              <ActivityIndicator size="small" color={Colors.text3} />
              <ThemedText variant="bodySmall" tone="tertiary">
                {t('mePage.loading')}
              </ThemedText>
            </View>
          ) : unreadable ? (
            // A saved Page exists but can't be read (it is kept aside): never
            // offer "Create Page" as if there were nothing (audit D1).
            <>
              <ThemedText variant="titleMedium">{t('mePage.unreadableTitle')}</ThemedText>
              <ThemedText variant="bodyMedium" tone="secondary">
                {t(restoreFailed ? 'mePage.unreadableRestoreFailed' : 'mePage.unreadableMessage')}
              </ThemedText>
              <ThemedButton
                label={t('mePage.unreadableRestore')}
                variant="primary"
                fullWidth
                loading={restoring}
                onPress={restore}
              />
              <ThemedButton label={t('mePage.unreadableNew')} variant="secondary" fullWidth onPress={onCreatePage} />
            </>
          ) : state === 'error' ? (
            <>
              <ThemedText variant="titleMedium">{t('mePage.loadErrorTitle')}</ThemedText>
              <ThemedText variant="bodyMedium" tone="secondary">
                {t('mePage.loadErrorMessage')}
              </ThemedText>
              <ThemedButton label={t('mePage.retry')} variant="secondary" onPress={checkIdentity} />
            </>
          ) : (
            <>
              {/* The art carries the "your page" idea; the line stays short. */}
              <View className="items-center">
                <CredsMark size={64} />
              </View>
              <ThemedText variant="titleLarge" style={{ textAlign: 'center' }}>
                {t(
                  state === 'createPage'
                    ? 'meHome.createPagePromise'
                    : 'meHome.needsIdentityPromise'
                )}
              </ThemedText>
              <ThemedButton
                label={t(
                  state === 'createPage'
                    ? 'meHome.createPageCta'
                    : 'meHome.needsIdentityCta'
                )}
                variant="primary"
                fullWidth
                onPress={state === 'createPage' ? onCreatePage : onSetUpIdentity}
              />
            </>
          )}
        </ThemedSurface>
      </Animated.View>
    </View>
  );
}
