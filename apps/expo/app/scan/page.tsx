/**
 * A scanned or linked Page, full screen: the Page itself once its signature
 * checks out, or a full-screen failure. Never a partial render of something
 * that did not verify. Opened by `ScanResultRoutes` whenever the store fills.
 */
import { Redirect, router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { VerifiedArcs } from '@/components/brand/VerifiedArcs';
import { MarkerText } from '@/components/common/MarkerText';
import { PageHeaderAction } from '@/components/me/PageHeaderAction';
import { PersonPage } from '@/components/people/PersonPage';
import { ThemedButton, ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { useThemeColors } from '@/constants/useThemeColors';
import { haptic } from '@/feedback/haptics';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import { safeBack } from '@/navigation/safeBack';
import { publicPagePath } from '@/onboarding/publicPageUsername';
import { useProfileSnapshot, useProfileSnapshotStore } from '@/people/profileSnapshots';
import { snapshotMergeToast } from '@/people/snapshotMergeCopy';
import { capabilities } from '@/platform/distribution';
import { pageAddressOf } from '@/scan/pageAddress';
import type { VerifiedPageErrorReason, VerifiedPageResult } from '@/scan/verifiedPageHandler';
import { useVerifiedPageResult } from '@/scan/verifiedPageResult';

type VerifiedPage = Extract<VerifiedPageResult, { readonly kind: 'verified' }>;

export default function ScannedPageScreen(): ReactNode {
  const { result, source, retry, dismiss } = useVerifiedPageResult();
  // However the screen goes away (button, swipe, replaced), a late answer must not reopen it.
  useEffect(() => dismiss, [dismiss]);
  const onClose = (): void => { safeBack(); };

  if (source === null) return <Redirect href="/" />;
  if (result === null) return <LoadingPage address={source.address} onClose={onClose} />;
  if (result.kind === 'verified') return <FoundPage page={result} onClose={onClose} />;
  return (
    <FailedPage
      reason={result.reason}
      address={source.address}
      onRetry={result.reason === 'unreachable' ? retry : null}
      onRescan={source.scanned && capabilities.qrScanner ? () => { router.replace('/scan'); } : null}
      onClose={onClose}
    />
  );
}

function FoundPage({ page, onClose }: { readonly page: VerifiedPage; readonly onClose: () => void }): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const { record, jws, handleBinding } = page;
  const saved = useProfileSnapshot(record.did);
  const mergeVerified = useProfileSnapshotStore((s) => s.mergeVerified);
  const setHandle = useProfileSnapshotStore((s) => s.setHandle);
  const [leaving, setLeaving] = useState(false);
  // The strip says what was signed for, so a name that is only claimed, stale
  // or still being checked stays out of it.
  const checked = handleBinding?.state === 'verified' ? handleBinding : null;
  const username = checked?.scheme === 'nip05' ? checked.handle : null;
  const address = username !== null ? publicPagePath(username) : checked !== null ? pageAddressOf(checked.handle) : null;

  const onSave = (): void => {
    if (leaving) return;
    setLeaving(true);
    const toast = snapshotMergeToast(mergeVerified(record, jws).kind);
    if (toast.tone !== 'error' && username !== null) setHandle(record.did, username);
    pushToast(t(toast.i18nKey), toast.tone);
    haptic(toast.tone === 'error' ? 'error' : 'success');
    // Their saved Page is the same screen with the note bar, so the reader stays put.
    if (toast.tone === 'error') onClose();
    else router.replace({ pathname: '/people/profile/[did]', params: { did: record.did } });
  };

  return (
    <PersonPage
      record={record}
      jws={jws}
      username={username}
      address={address}
      handleBinding={handleBinding}
      topBar={
        <View className="flex-row justify-end">
          <PageHeaderAction icon="xmark" label={t('common.close')} onPress={onClose} />
        </View>
      }
      footer={
        <View
          style={{
            gap: 12,
            paddingHorizontal: 20,
            paddingTop: 14,
            paddingBottom: Math.max(insets.bottom, 16),
            borderTopWidth: 1,
            borderTopColor: c.primaryBlue,
            backgroundColor: c.pageBg,
          }}>
          <View className="flex-row items-center" style={{ gap: 8 }}>
            <VerifiedArcs size={20} stroke={4.5} />
            <ThemedText variant="bodyMedium" style={{ fontWeight: '500' }}>{t('scanFound.signed')}</ThemedText>
            <ThemedText variant="bodySmall" tone="secondary" numberOfLines={1} style={{ flex: 1, textAlign: 'right' }}>
              {address ?? `…${record.did.slice(-6)}`}
            </ThemedText>
          </View>
          <ThemedButton
            size="lg"
            fullWidth
            disabled={leaving}
            label={t(saved ? 'scanFound.update' : 'scanFound.add')}
            onPress={onSave}
          />
        </View>
      }
    />
  );
}

function FailedPage({
  reason,
  address,
  onRetry,
  onRescan,
  onClose,
}: {
  readonly reason: VerifiedPageErrorReason;
  readonly address: string | null;
  readonly onRetry: (() => void) | null;
  readonly onRescan: (() => void) | null;
  readonly onClose: () => void;
}): ReactNode {
  const { t } = useTranslation();
  const title =
    reason === 'unreachable' ? t('scanFound.offline')
    : reason === 'notFound' ? t('scanFound.notFound')
    : t('verifiedPage.invalidTitle');
  // The titles above already say it; the other reasons differ enough to name.
  const detail = reason === 'unreachable' || reason === 'notFound' ? null : t(`verifiedPage.reason.${reason}`);
  const first = onRetry !== null ? { label: t('scanFound.retry'), run: onRetry } : null;
  const second = onRescan !== null ? { label: t('scanFound.rescan'), run: onRescan } : { label: t('common.close'), run: onClose };
  return (
    <ResultFrame
      onClose={onClose}
      footer={
        <>
          {first === null ? null : <ThemedButton size="lg" fullWidth label={first.label} onPress={first.run} />}
          <ThemedButton size="lg" fullWidth variant={first === null ? 'primary' : 'secondary'} label={second.label} onPress={second.run} />
        </>
      }>
      <View><MarkerText marker={Colors.markerPink} variant="headlineLarge" style={{ fontSize: 28 }} header>{title}</MarkerText></View>
      {detail === null ? null : <ThemedText variant="bodyMedium" tone="secondary" style={{ textAlign: 'center' }}>{detail}</ThemedText>}
      {address === null ? null : <ThemedText variant="bodyMedium" tone="secondary">{address}</ThemedText>}
    </ResultFrame>
  );
}

function LoadingPage({ address, onClose }: { readonly address: string | null; readonly onClose: () => void }): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  return (
    <ResultFrame onClose={onClose}>
      <ActivityIndicator color={c.text2} accessibilityLabel={t('verifiedPage.resolving')} />
      {address === null ? null : <ThemedText variant="bodyMedium" tone="secondary">{address}</ThemedText>}
    </ResultFrame>
  );
}

function ResultFrame({ children, footer, onClose }: { readonly children: ReactNode; readonly footer?: ReactNode; readonly onClose: () => void }): ReactNode {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-pageBg" style={{ paddingTop: insets.top + 8, paddingHorizontal: 20, paddingBottom: insets.bottom + 12 }}>
      <View className="flex-row justify-end">
        <PageHeaderAction icon="xmark" label={t('common.close')} onPress={onClose} />
      </View>
      <View className="flex-1 items-center justify-center" style={{ gap: 10 }}>{children}</View>
      <View style={{ gap: 10 }}>{footer}</View>
    </View>
  );
}
