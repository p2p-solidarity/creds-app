/**
 * Scan screen: the camera behind a two-arc frame, always on the night ground.
 * A code that cannot be read keeps the camera running and says so on screen.
 *
 * Capture feedback: the arcs pulse and the screen flashes, then the code is
 * routed after ~280ms so the user sees the "got it" moment.
 *
 * Decoded payload is routed by `classifyPayload`:
 *   - `openid4vp://present?…` and similar request URLs → ProofPresentationFlowSheet
 *   - `openid4vp://verify?…` (vp_token in the URL) → VerifierResultSheet
 *   - unrecognised payloads resume scanning with a concise error; their raw
 *     diagnostic view is available only in Developer Mode.
 */
import { Redirect, router } from 'expo-router';
import { isShownProofUrl } from '@solidarity/shared';
import type { TFunction } from 'i18next';
import { PRIMARY_TAB_HREFS } from '@/navigation/primaryTabs';
import { safeBack } from '@/navigation/safeBack';
import { useStatusBarStyle } from '@/navigation/useStatusBarStyle';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { MarkerText } from '@/components/common/MarkerText';
import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { EASE_OUT } from '@/feedback/motion';
import { ProofPresentationFlowSheet } from '@/components/scan/ProofPresentationFlowSheet';
import { ScanFrame } from '@/components/scan/ScanFrame';
import {
  VerifierResultSheet,
  type VerifierResult,
} from '@/components/scan/VerifierResultSheet';
import { ON_DARK, ThemedButton, ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { presentReceivedCard } from '@/cards/receivedCard';
import { handleDeepLink, parseDeepLink } from '@/deeplink/router';
import { haptic } from '@/feedback/haptics';
import { resolveProfileByHandle } from '@/handles/resolveProfile';
import { resolveProfileByNpub } from '@/nostr/resolveProfile';
import { QrScanner } from '@/scan/QrScanner';
import { credentialOfferRouteFromScan } from '@/scan/credentialOfferRoute';
import { handleScannedPayload } from '@/scan/envelopeHandler';
import { classifyVerifiedPagePayload, verifyFragment } from '@/scan/verifiedPageHandler';
import { pageAddressOf, shortNpub } from '@/scan/pageAddress';
import { useCameraPermission } from '@/scan/useCameraPermission';
import { presentVerifiedPageResult, resolveVerifiedPage } from '@/scan/verifiedPageResult';
import { presentWebSignEntry } from '@/websign/pendingRequest';
import { classifyWebSignScan } from '@/websign/transport';
import { verifyVpToken } from '@/oidc';
import { useTranslation } from '@/i18n';
import { capabilities } from '@/platform/distribution';
import { usePreferences } from '@/settings/preferences';
import { isDeveloperOnlyScanPayload } from '@/scan/technicalFlowGate';
import { MONO } from '@/constants/fonts';

/** Long enough to read, short enough not to outlive the next try. */
const ERROR_MS = 4000;

type ScanRoute =
  | { kind: 'proof'; payload: string }
  | { kind: 'verifier'; result: VerifierResult; developerOnly?: boolean }
  | { kind: 'raw'; payload: string };

/** No in-app QR scanner in this build (F-Droid): its decoder is ML Kit. */
export default function ScanEntry() {
  if (!capabilities.qrScanner) return <Redirect href="/" />;
  return <ScanScreen />;
}

function ScanScreen() {
  const { t } = useTranslation();
  const developerMode = usePreferences((state) => state.developerMode);
  const insets = useSafeAreaInsets();
  const [route, setRoute] = useState<ScanRoute | null>(null);
  const [progress, setProgress] = useState<{ received: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [facing, setFacing] = useState<'front' | 'back'>('back');
  const [cameraFailed, setCameraFailed] = useState(false);
  const permission = useCameraPermission();
  useStatusBarStyle('light');

  // Capture animation lives on the UI thread; both stay put until a code is read.
  const frameScale = useSharedValue(1);
  const flashOpacity = useSharedValue(0);
  const capturing = useRef(false);

  const flashStyle = useAnimatedStyle(() => ({ opacity: flashOpacity.value }));

  const reset = useCallback(() => {
    setRoute(null);
    capturing.current = false;
  }, []);

  useEffect(() => {
    if (error === null) return;
    const timer = setTimeout(() => { setError(null); }, ERROR_MS);
    return () => { clearTimeout(timer); };
  }, [error]);

  // `finalize` keeps normal users out of the raw route, but keep this guard
  // at the state boundary too. A future scanner path must not turn an
  // unrecognised URL, token, or arbitrary text into a visible diagnostic.
  useEffect(() => {
    if (!developerMode && route?.kind === 'raw') {
      setError(t('scan.couldNotRead'));
      reset();
    }
  }, [developerMode, reset, route?.kind, t]);

  const finalize = useCallback((payload: string) => {
    setProgress(null);
    setError(null);
    capturing.current = false;

    // Protocol QR codes launch proof, issuance, or web-sign ceremonies. They
    // are a Developer Options surface, not part of the ordinary Scan flow.
    // Treat them exactly like every other unreadable QR for regular users so
    // no pairwise identifier, signed token, or proof sheet can be mounted.
    if (!developerMode && isDeveloperOnlyScanPayload(payload)) {
      setError(t('scan.couldNotRead'));
      setRoute(null);
      return;
    }

    // App↔Web per-action signing request (research §4, G3) — an explicit
    // `solidarity://websign?req=` / `/websign#req=` wrapper only, tried BEFORE
    // the envelope handler so a request JWS is never mis-parsed as a card
    // credential. Routes to the consent review screen (verify + per-field diff
    // + Face ID); the web session signature does NOT prove origin.
    const webSignReq = classifyWebSignScan(payload);
    if (webSignReq !== null) {
      presentWebSignEntry(webSignReq);
      router.push('/websign/review');
      return;
    }

    // OID4VCI offers have their own issuance ceremony. Keep the scanned wire
    // byte-for-byte in `q`: the offer screen accepts the full URI and parses
    // its `credential_offer` payload there.
    const credentialOfferRoute = credentialOfferRouteFromScan(payload);
    if (credentialOfferRoute !== null) {
      router.push(credentialOfferRoute);
      return;
    }

    // A proof shown in person (handoff §14): its own result screen, in place of the camera.
    if (isShownProofUrl(payload)) {
      router.replace({ pathname: '/scan/proof', params: { code: payload.slice(payload.indexOf('#show=') + '#show='.length) } });
      return;
    }

    // Verified Page fragment QR — tried first as a
    // cheap, self-contained format sniff. Returns `null` for anything that
    // isn't a verified-page payload at all (old exchange-QR wire formats,
    // OIDC URLs, ...), so every existing format below is completely
    // unaffected. A non-null result (verified OR a structured invalid
    // reason) opens `./page.tsx`.
    const verifiedPageForm = classifyVerifiedPagePayload(payload, {
      // Dev mode admits DEV_PRODUCT_HOSTS for the /@handle URL form
      // (05-spec §8-B mechanism for pre-launch domains).
      devProductHosts: developerMode,
    });
    if (verifiedPageForm !== null) {
      if (verifiedPageForm.kind === 'fragment') {
        // Self-contained offline blob — verified locally in this tick.
        presentVerifiedPageResult(verifyFragment(verifiedPageForm.fragment), true);
      } else if (verifiedPageForm.kind === 'pointer') {
        const { npub } = verifiedPageForm;
        resolveVerifiedPage({ address: shortNpub(npub), scanned: true }, (onInterim) => resolveProfileByNpub(npub, { onInterim }));
      } else {
        const { handle } = verifiedPageForm;
        resolveVerifiedPage({ address: pageAddressOf(handle), scanned: true }, (onInterim) => resolveProfileByHandle(handle, { onInterim }));
      }
      return;
    }

    // Our OWN deep links, printed as QR (05-spec §8-D ruling, 2026-08-25):
    // a scanned `solidarity://card|group/…` or
    // `https://<product-host>/c/…` must route exactly like tapping it —
    // not die as 「無法讀取」. `parseDeepLink` is pure; ONLY the two kinds
    // that were previously dead in the scanner are handed to the deeplink
    // router (webSign / offers / OID4VP keep their dedicated scan ceremonies
    // above and below — routing `oidc` here would bypass the dev verifier
    // sheet). Placed AFTER the Verified Page classifier so fragment/pointer/
    // handle URLs keep their existing scan presentation.
    const deepLinkRoute = parseDeepLink(payload, { devProductHosts: developerMode });
    if (deepLinkRoute.kind === 'card' || deepLinkRoute.kind === 'groupInvite') {
      handleDeepLink(payload);
      safeBack();
      return;
    }

    // Try the envelope pipeline next — plaintext / zkProof / didSigned
    // payloads open `./card.tsx`.
    // Everything else (OIDC URLs, raw JWTs that aren't cards) falls through
    // to the legacy `classifyPayload` router.
    void (async () => {
      const outcome = await handleScannedPayload(payload);
      if (outcome.kind === 'card' && outcome.card) {
        if (outcome.verificationStatus === undefined) {
          setError(t('scan.couldNotRead'));
              return;
        }
        presentReceivedCard({
          card: outcome.card,
          verificationStatus: outcome.verificationStatus,
          source: 'QR Code',
          sealedRoute: outcome.sealedRoute,
          notes: outcome.notes,
          nostrPointer: outcome.nostrPointer,
        });
        return;
      }
      if (outcome.kind === 'error') {
        setError(t(outcome.errorKey ?? 'scan.couldNotRead'));
        setRoute(null);
          return;
      }
      const classifiedRoute = await classifyPayload(payload, t);
      if (!developerMode && classifiedRoute.kind === 'raw') {
        setError(t('scan.couldNotRead'));
        setRoute(null);
          return;
      }
      setRoute(classifiedRoute);
    })();
  }, [developerMode, t]);

  const onResult = useCallback(
    (payload: string) => {
      if (capturing.current) return;
      capturing.current = true;
      // Tactile "got it" the instant a code resolves — fires with the bracket
      // pulse + shutter flash so the capture lands on three senses at once.
      haptic('success');
      // An occasional "got it" may carry a little delight, but stays a pulse:
      // a small lift on the app's ease-out curve, back before the flash ends.
      frameScale.value = withSequence(
        withTiming(1.1, { duration: 140, easing: EASE_OUT }),
        withTiming(1, { duration: 120, easing: EASE_OUT }),
      );
      flashOpacity.value = withSequence(
        withTiming(1, { duration: 80 }),
        withTiming(0, { duration: 180 }, (finished) => {
          'worklet';
          if (finished) scheduleOnRN(finalize, payload);
        }),
      );
    },
    [frameScale, flashOpacity, finalize],
  );

  const onProgress = useCallback((received: number, total: number) => {
    setProgress({ received, total });
  }, []);

  // The arcs sit where the design puts them (226 of 844), clear of the footer on short screens.
  const { width, height } = useWindowDimensions();
  const frame = Math.min(300, width - 90, height * 0.38);
  const centerY = height * 0.445;
  const live = permission === 'granted' && !cameraFailed;

  if (developerMode && route?.kind === 'raw') {
    return <ScannedResultView result={route.payload} onClear={reset} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.pageBgDark }}>
      {live ? (
        <>
          <View style={StyleSheet.absoluteFill}>
            <QrScanner facing={facing} onResult={onResult} onProgress={onProgress} onUnavailable={() => { setCameraFailed(true); }} />
          </View>
          <ScanFrame width={width} height={height} size={frame} centerY={centerY} scale={frameScale} />
        </>
      ) : null}

      <View className="flex-row items-center justify-between" style={{ paddingTop: insets.top + 6, paddingLeft: 20, paddingRight: 10 }}>
        <ThemedText variant="headlineMedium" accessibilityRole="header" style={{ color: ON_DARK, fontSize: 28 }}>{t('scan.heading')}</ThemedText>
        <PressableScale
          haptic="tap"
          onPress={() => { safeBack(); }}
          accessibilityRole="button"
          accessibilityLabel={t('scan.close')}
          style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
          <SfIcon name="xmark" size={20} color={ON_DARK} />
        </PressableScale>
      </View>

      {live ? (
        <PressableScale
          haptic="tap"
          onPress={() => { setFacing((now) => (now === 'back' ? 'front' : 'back')); }}
          accessibilityRole="button"
          className="flex-row items-center"
          style={{ position: 'absolute', top: centerY + frame / 2 + 28, alignSelf: 'center', minHeight: 48, paddingHorizontal: 16, gap: 9 }}>
          <SfIcon name="arrow.triangle.2.circlepath" size={17} color={ON_DARK} />
          <ThemedText variant="bodyMedium" style={{ color: ON_DARK, fontWeight: '500' }}>
            {t(facing === 'back' ? 'scan.frontCamera' : 'scan.backCamera')}
          </ThemedText>
        </PressableScale>
      ) : null}

      <View className="flex-1 items-center justify-center px-5">
        {cameraFailed || permission === 'denied' ? (
          <ThemedText variant="titleLarge" accessibilityRole="header" style={{ color: ON_DARK, fontSize: 24, lineHeight: 34, textAlign: 'center' }}>
            {t(cameraFailed ? 'scan.cameraFailed' : 'scan.cameraOff')}
          </ThemedText>
        ) : null}
      </View>

      <View style={{ paddingBottom: insets.bottom + 10, paddingHorizontal: 20, gap: 10 }}>
        {progress !== null ? (
          <ThemedText variant="bodyMedium" tabularNums accessibilityLiveRegion="polite" style={{ color: ON_DARK, textAlign: 'center' }}>
            {t('scan.receiving', { received: progress.received, total: progress.total })}
          </ThemedText>
        ) : error !== null ? (
          <View accessibilityLiveRegion="polite" className="items-center">
            <View><MarkerText marker={Colors.markerPink} variant="bodyMedium" numberOfLines={3} style={{ fontWeight: '600', textAlign: 'center' }}>{error}</MarkerText></View>
          </View>
        ) : null}
        {permission === 'denied' ? (
          <ThemedButton size="lg" fullWidth variant="inverted" label={t('scan.permission.openSettings')} onPress={() => { void Linking.openSettings(); }} />
        ) : null}
        <ThemedButton
          size="lg"
          fullWidth
          variant={permission === 'denied' ? 'invertedOutline' : 'inverted'}
          label={t('scan.showQr')}
          onPress={() => { router.dismissTo(PRIMARY_TAB_HREFS.present); }}
        />
      </View>

      {developerMode ? (
        <ProofPresentationFlowSheet
          visible={route?.kind === 'proof'}
          requestPayload={route?.kind === 'proof' ? route.payload : ''}
          onClose={reset}
        />
      ) : null}

      <VerifierResultSheet
        visible={
          route?.kind === 'verifier' && (developerMode || !route.developerOnly)
        }
        result={route?.kind === 'verifier' ? route.result : null}
        onClose={reset}
      />

      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: Colors.scanFlash },
          flashStyle,
        ]}
      />
    </View>
  );
}

function ScannedResultView({
  result,
  onClear,
}: {
  result: string;
  onClear: () => void;
}) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <View
      className="flex-1 bg-pageBg p-6 justify-between"
      style={{ paddingTop: insets.top + 16 }}
    >
      <View>
        <Text className="text-text1 text-[24px] font-medium">{t('scan.resultTitle')}</Text>
        <View className="mt-4 rounded-group bg-mutedSurface p-4">
          <Text
            selectable
            numberOfLines={6}
            className="text-text2 text-[13px]"
            style={{ fontFamily: MONO }}
          >
            {result}
          </Text>
        </View>
      </View>
      <View className="gap-2" style={{ paddingBottom: insets.bottom }}>
        <ThemedButton label={t('scan.scanAnother')} fullWidth onPress={onClear} />
        <ThemedButton variant="secondary" label={t('scan.close')} fullWidth onPress={() => { safeBack(); }} />
      </View>
    </View>
  );
}

async function classifyPayload(payload: string, t: TFunction): Promise<ScanRoute> {
  let url: URL;
  try {
    url = new URL(payload);
  } catch {
    return { kind: 'raw', payload };
  }

  const isOidc = url.protocol === 'openid4vp:' || url.protocol === 'openid-vp:';
  if (!isOidc) return { kind: 'raw', payload };

  const vpToken = url.searchParams.get('vp_token');
  const presentationSubmission = url.searchParams.get('presentation_submission');
  if (vpToken && presentationSubmission) {
    // REAL verification — never rubber-stamp a scanned presentation as valid.
    // verifyVpToken throws unless the holder VP signature, expiry, AND every
    // embedded credential verify (fail closed), matching Swift
    // ProofVerifierService.verifyVpToken.
    try {
      const vp = await verifyVpToken(vpToken);
      return {
        kind: 'verifier',
        result: {
          valid: true,
          title: t('scan.proof.verifiedTitle'),
          reason: t('scan.proof.verifiedSummary', {
            count: vp.credentials.length,
            source: url.host || url.protocol,
          }),
          details: [
            t('scan.proof.presentedBy', { value: vp.holderDid }),
            ...vp.credentials.map(
              (c, i) => t('scan.proof.issuedBy', {
                index: i + 1,
                value: c.issuerDid,
              })
            ),
          ],
        },
        developerOnly: true,
      };
    } catch {
      return {
        kind: 'verifier',
        result: {
          valid: false,
          title: t('scan.proof.failedTitle'),
          reason: t('scan.proof.failedReason'),
          details: [t('scan.proof.failedBody')],
        },
        developerOnly: true,
      };
    }
  }
  return { kind: 'proof', payload };
}
