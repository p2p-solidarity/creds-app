import { Redirect, router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Platform, View } from 'react-native';

import { CredsMark } from '@/components/brand/CredsMark';
import { PressableScale } from '@/components/common/PressableScale';
import { PageStateLine } from '@/components/me/PageStateLine';
import { SettingsEnter } from '@/components/settings/SettingsBlocks';
import { SettingsPage } from '@/components/settings/SettingsPage';
import { ThemedButton, ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { haptic } from '@/feedback/haptics';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import { capabilities } from '@/platform/distribution';
import { useProEntitlementStore, useProStatus } from '@/pro/entitlementStore';
import {
  loadProYearlyProduct,
  purchaseProYearly,
  restoreProPurchases,
  type ProProductState,
  type ProPurchaseOutcome,
} from '@/pro/purchases';
import { formatDate } from '@/i18n/dateFormat';

type PriceState = { readonly kind: 'loading' } | ProProductState;

/** Where the store sends a subscriber to change or cancel their plan. */
const MANAGE_SUBSCRIPTION_URL = Platform.select({
  ios: 'https://apps.apple.com/account/subscriptions',
  android: 'https://play.google.com/store/account/subscriptions',
  default: 'https://apps.apple.com/account/subscriptions',
});

const FREE_FEATURE_KEYS = [
  'pro.free.verification',
  'pro.free.monitoring',
  'pro.free.exchange',
  'pro.free.theme',
  'pro.free.passport',
  'pro.free.domainIdentity',
] as const;

/**
 * Everything on this list works the moment the purchase clears. Nothing
 * aspirational belongs here: Apple rejects paywalls that sell absent features,
 * and a promise we cannot keep on day one is the wrong way to take money.
 */
const PRO_FEATURE_KEYS = [
  'pro.feature.sections',
  'pro.feature.style',
  'pro.feature.footer',
] as const;

/** No store to buy from in this build (F-Droid): there is no plan to show. */
export default function ProSettingsScreen() {
  if (!capabilities.proPurchase) return <Redirect href="/settings" />;
  return <ProPaywall />;
}

function ProPaywall() {
  const { t } = useTranslation();
  const status = useProStatus();
  const record = useProEntitlementStore((state) => state.record);
  const [busy, setBusy] = useState<'subscribe' | 'restore' | null>(null);
  const [price, setPrice] = useState<PriceState>({ kind: 'loading' });

  const isPro = status !== 'free';
  const displayPrice = price.kind === 'ready' ? price.displayPrice : null;

  const loadPrice = useCallback(async (isAlive: () => boolean = () => true): Promise<void> => {
    setPrice({ kind: 'loading' });
    const next = await loadProYearlyProduct();
    if (isAlive()) setPrice(next);
  }, []);

  useEffect(() => {
    let alive = true;
    void loadPrice(() => alive);
    return () => {
      alive = false;
    };
  }, [loadPrice]);

  const report = useCallback(
    (outcome: ProPurchaseOutcome, restoring: boolean): void => {
      switch (outcome.kind) {
        case 'purchased':
          haptic('success');
          pushToast(restoring ? t('pro.restored') : t('pro.active'), 'success');
          return;
        case 'cancelled':
          pushToast(t('pro.purchaseCancelled'), 'info');
          return;
        case 'pending':
          pushToast(t('pro.purchasePending'), 'info');
          return;
        case 'unavailable':
          if (outcome.reason === 'nothing-to-restore') {
            pushToast(t('pro.nothingToRestore'), 'info');
            return;
          }
          haptic('error');
          pushToast(t('pro.storeUnavailable'), 'error');
          return;
        case 'failed':
          haptic('error');
          pushToast(t('pro.purchaseFailed'), 'error');
      }
    },
    [t]
  );

  const subscribe = useCallback(async (): Promise<void> => {
    if (busy) return;
    setBusy('subscribe');
    try {
      report(await purchaseProYearly(), false);
    } finally {
      setBusy(null);
    }
  }, [busy, report]);

  const restore = useCallback(async (): Promise<void> => {
    if (busy) return;
    setBusy('restore');
    try {
      report(await restoreProPurchases(), true);
    } finally {
      setBusy(null);
    }
  }, [busy, report]);

  const renewalLine =
    record && status === 'pro'
      ? t('pro.activeUntil', {
          date: formatDate(new Date(record.expiresAt)),
        })
      : null;

  return (
    <SettingsPage title={t('pro.title')}>
      <View style={{ paddingHorizontal: 20, gap: 28 }}>
        <SettingsEnter index={0} style={{ gap: 6 }}>
          <View className="flex-row items-center justify-between gap-3">
            <ThemedText variant="headlineMedium" style={{ flex: 1 }}>
              {isPro ? t('pro.active') : t('pro.planName')}
            </ThemedText>
            <CredsMark size={28} />
          </View>
          {/* Apple requires the amount actually billed to be the most
              prominent price on the screen — no per-month breakdown
              competes with it here. */}
          {renewalLine ? (
            <ThemedText variant="titleMedium" tone="secondary">
              {renewalLine}
            </ThemedText>
          ) : displayPrice ? (
            <ThemedText variant="titleMedium" tone="secondary">
              {t('pro.pricePerYear', { price: displayPrice })}
            </ThemedText>
          ) : price.kind === 'loading' ? (
            <ActivityIndicator size="small" color={Colors.text3} style={{ alignSelf: 'flex-start' }} />
          ) : (
            <ThemedText variant="bodySmall" tone="secondary">
              {t('pro.priceUnavailable')}
            </ThemedText>
          )}
          <ThemedText variant="bodyMedium" tone="secondary" style={{ paddingTop: 6 }}>
            {t('pro.promise')}
          </ThemedText>
        </SettingsEnter>

        {status === 'grace' ? (
          <PageStateLine floating state={{ tone: 'unfinished', text: t('pro.graceNotice') }} />
        ) : null}

        <SettingsEnter index={1}>
          <FeatureList title="Pro" featureKeys={PRO_FEATURE_KEYS} />
        </SettingsEnter>
        <SettingsEnter index={2}>
          <FeatureList title={t('pro.free')} featureKeys={FREE_FEATURE_KEYS} />
        </SettingsEnter>

        <View style={{ gap: 12 }}>
          {isPro ? (
            <ThemedButton
              label={t('pro.manage')}
              variant="secondary"
              fullWidth
              onPress={() => { void Linking.openURL(MANAGE_SUBSCRIPTION_URL); }}
            />
          ) : price.kind === 'unavailable' ? (
            <ThemedButton
              label={t('pro.retry')}
              variant="primary"
              fullWidth
              onPress={() => { void loadPrice(); }}
            />
          ) : (
            <ThemedButton
              label={displayPrice ? t('pro.subscribe', { price: displayPrice }) : t('pro.subscribeShort')}
              variant="primary"
              fullWidth
              loading={busy === 'subscribe' || price.kind === 'loading'}
              disabled={displayPrice === null}
              onPress={() => { void subscribe(); }}
            />
          )}

          {/* Mandatory for any auto-renewable subscription, and must keep
              working even for a user who already owns it on another device. */}
          <ThemedButton
            label={t('pro.restore')}
            variant="secondary"
            fullWidth
            loading={busy === 'restore'}
            onPress={() => { void restore(); }}
          />

          {/* The renewal terms need the real billed amount, so they appear once
              the store has told us what it is — which is also the only state in
              which Subscribe can be pressed. App Store auto-renew disclosure:
              it stays ON SCREEN next to the button — never behind an ⓘ. */}
          {displayPrice ? (
            <ThemedText variant="caption" tone="tertiary" style={{ textAlign: 'center' }}>
              {t('pro.autoRenew', { price: displayPrice })}
            </ThemedText>
          ) : null}

          <View className="flex-row items-center justify-center gap-6">
            <LegalLink label={t('pro.terms')} onPress={() => { router.push('/legal/terms'); }} />
            <LegalLink label={t('pro.privacy')} onPress={() => { router.push('/legal/privacy'); }} />
          </View>
        </View>
      </View>
    </SettingsPage>
  );
}

function LegalLink({
  label,
  onPress,
}: {
  readonly label: string;
  readonly onPress: () => void;
}) {
  return (
    <PressableScale
      haptic="tap"
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={label}
      style={{ minHeight: 44, justifyContent: 'center' }}>
      <ThemedText variant="caption" tone="secondary" style={{ textDecorationLine: 'underline' }}>
        {label}
      </ThemedText>
    </PressableScale>
  );
}

/** A heading over plain lines with 1 px dividers (HANDOFF: lists, not cards). */
function FeatureList({ title, featureKeys }: { readonly title: string; readonly featureKeys: readonly string[] }) {
  const { t } = useTranslation();
  return (
    <View>
      <ThemedText variant="titleLarge" accessibilityRole="header" style={{ paddingBottom: 10 }}>
        {title}
      </ThemedText>
      {featureKeys.map((key) => (
        <View key={key} className="border-t border-divider" style={{ minHeight: 48, justifyContent: 'center', paddingVertical: 12 }}>
          <ThemedText variant="bodyMedium">{t(key)}</ThemedText>
        </View>
      ))}
      <View className="border-t border-divider" />
    </View>
  );
}
