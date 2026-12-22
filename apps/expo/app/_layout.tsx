/**
 * Root layout — Expo Router stack + global providers + MMKV bootstrap +
 * global ToastOverlay + deep-link routing.
 *
 * The `react-native-get-random-values` polyfill MUST be imported before
 * anything that touches @noble/curves or @noble/ciphers (they call
 * `crypto.getRandomValues` synchronously at module top). RN doesn't ship
 * Web Crypto by default.
 *
 * Boot order (Path A — manifest-first, sub-50 ms cold launch):
 *   1. install crypto polyfill (top-of-file import)
 *   2. await initMmkv()                  — Keychain hop + MMKV open
 *   2b. await warmNostrKeyMirror()       — resident already; warms the
 *                                          userKey.ts sync-mirror cache
 *   3. sync seed all feature manifests   — zero await, frame-1 ready
 *      (cards, contacts, groups, credentials, issuers)
 *   4. await installI18n + preferences   — cheap, on-the-spot
 *   5. setReady(true) → splash hides     — UI paints from manifests
 *   6. fire-and-forget bulk hydrate      — per-record decrypt in background;
 *                                          fills the `details` maps and
 *                                          rebuilds the manifest if it was
 *                                          missing (migration path).
 *
 * Splash hides as soon as manifests are seeded so warm-start render isn't
 * empty. The bulk hydrate runs while the user is already looking at the
 * Me / People / Share tabs and silently swaps placeholder rows for full
 * data the moment each store's `details` map populates.
 */
import 'react-native-get-random-values';

// Below the polyfill on purpose: both modules pull in @solidarity/shared and
// @noble/*, which the header above requires to evaluate AFTER crypto exists.
import { startAutoBackup } from '@/backup/autoBackupScheduler';
import { startCloudSync } from '@/backup/cloudSync';
import { recoverPortableCommit } from '@/backup/portableStorage';
import 'react-native-gesture-handler';
import '../global.css';

import { useEffect, useState } from 'react';
import { Appearance, AppState, useColorScheme, View } from 'react-native';
import { router, Stack } from 'expo-router';
import * as Linking from 'expo-linking';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useCardStore } from '@/cards/cardManager';
import { useReceivedCard } from '@/cards/receivedCard';
import { ReceivedCardSheet } from '@/components/cards/ReceivedCardSheet';
import { LaunchSplash } from '@/components/brand/LaunchSplash';
import { VerifiedPageResultSheet } from '@/components/scan/VerifiedPageResultSheet';
import { useContactStore } from '@/contacts/repository';
import { useCredentialStore } from '@/credentials/store';
import { useIssuerMetadataStore } from '@/credentials/issuerStore';
import { handleDeepLink } from '@/deeplink/router';
import { AppAlertOverlay, appAlert } from '@/feedback/appAlert';
import { confirmDialog, ConfirmDialogOverlay } from '@/feedback/confirmDialog';
import { ToastOverlay } from '@/feedback/toast';
import { prepareLeaveCards } from '@/contacts/leaveCardInbox';
import { prepareRecentUpdates } from '@/contacts/recentUpdates';
import { useIdentityData } from '@/identity';
import { installI18n } from '@/i18n';
import { hydrateSensitiveActionPolicy } from '@/keychain';
import { warmBadgeStatusCache } from '@/badges/badgeStatusCache';
import {
  keepPendingNostrKey,
  onNostrKeyPending,
  pendingNostrKeyNpub,
  replacePendingNostrKey,
  warmNostrKeyMirror,
} from '@/nostr/userKey';
import { maybeRefreshVerifiedContacts } from '@/people/contactAutoRefresh';
import { hydrateProfileSnapshots } from '@/people/profileSnapshots';
import { prepareProEntitlement } from '@/pro/entitlementStore';
import { initProPurchases } from '@/pro/purchases';
import { capabilities } from '@/platform/distribution';
import { hydrateProfile, useProfileStore } from '@/profile/store';
import { pushToast } from '@/feedback/toast';
import { translate } from '@/i18n';
import { renewDueProofs } from '@/socialProof/flow';
import { renewPassportStatement } from '@/passport/npubBinding';
import { dropRetiredPassportZkData } from '@/passport/retiredZkData';
import { ensureOwnDmRelays } from '@/privateExchange/relays';
import { DEFAULT_RELAYS } from '@/nostr/publish';
import { hydrateSocialProofs } from '@/socialProof/store';
import { retryPendingPublicPagePublish } from '@/nip05/backgroundPublish';
import { refreshAttestationStatus } from '@/witness/deviceTrust';
import { hydratePreferences, usePreferences } from '@/settings/preferences';
import { runLegacyWipeOnce } from '@/settings/legacyWipe';
import { initMmkv, ManifestStorage } from '@/storage';
import { PRIMARY_TAB_HREFS } from '@/navigation/primaryTabs';
import { themeRefreshLayout } from '@/navigation/themeRefresh';

import { CARDS_MANIFEST_SCOPE } from '@/cards/cardManifest';
import { CONTACTS_MANIFEST_SCOPE } from '@/contacts/contactManifest';
import { CREDENTIALS_MANIFEST_SCOPE } from '@/credentials/credentialManifest';
import { ISSUERS_MANIFEST_SCOPE } from '@/credentials/issuerManifest';

// App-wide JS error boundary (wraps <Stack> below so it gets the React
// component stack of any render throw) + global uncaught-JS handler (installed
// as a side effect of this import). NATIVE crashes are out of its reach — those
// self-identify in the crash report via MrzInstallCrashDiagnostics. See
// src/feedback/RootErrorBoundary.tsx and the CLAUDE.md "Error handling" section.
import { AppErrorBoundary } from '@/feedback/RootErrorBoundary';

/**
 * Migration check — on first launch after the manifest-pattern upgrade,
 * none of the per-store manifests exist yet but the encrypted records do.
 * Block the splash briefly that one time so the user sees populated lists
 * instead of a blank frame followed by a pop-in. After this runs once,
 * every store has written its manifest (even an empty `[]`), so the
 * `exists()` check returns true on every subsequent boot and we skip the
 * await entirely.
 */
const MIGRATION_SCOPES = [
  CARDS_MANIFEST_SCOPE,
  CONTACTS_MANIFEST_SCOPE,
  CREDENTIALS_MANIFEST_SCOPE,
  ISSUERS_MANIFEST_SCOPE,
] as const;

void SplashScreen.preventAutoHideAsync();

const BOOT_TIMEOUT_MS = 8000;
const BOOT_LOG_PREFIX = '[solidarity:boot]';

function logBoot(message: string, payload?: unknown): void {
  if (payload === undefined) {
    console.info(`${BOOT_LOG_PREFIX} ${message}`);
    return;
  }
  console.info(`${BOOT_LOG_PREFIX} ${message}`, payload);
}

function warnBoot(message: string, error?: unknown): void {
  if (error === undefined) {
    console.warn(`${BOOT_LOG_PREFIX} ${message}`);
    return;
  }
  console.warn(`${BOOT_LOG_PREFIX} ${message}`, error);
}

let decidingPendingKey = false;

/** One keep/replace question at a time; nothing to ask when no key is pending. */
async function decidePendingNostrKey(): Promise<void> {
  if (decidingPendingKey) return;
  decidingPendingKey = true;
  try {
    const npub = await pendingNostrKeyNpub();
    if (npub === null) return;
    const keep = await confirmDialog({
      title: translate('nostrKeyPending.title'),
      message: translate('nostrKeyPending.message').replace('{npub}', `${npub.slice(0, 12)}…${npub.slice(-6)}`),
      confirmLabel: translate('nostrKeyPending.keep'),
      cancelLabel: translate('nostrKeyPending.replace'),
    });
    if (!keep) {
      // Closing the first dialog lands here too: removing the key needs its own yes.
      const replace = await confirmDialog({
        title: translate('nostrKeyPending.replaceTitle'),
        message: translate('nostrKeyPending.replaceMessage'),
        confirmLabel: translate('nostrKeyPending.replace'),
        destructive: true,
      });
      if (!replace) return;
    }
    const done = keep ? await keepPendingNostrKey() : await replacePendingNostrKey();
    if (!done.ok) pushToast(translate('nostrKeyPending.failed'), 'error');
  } finally {
    decidingPendingKey = false;
  }
}

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  // Launch: the logo animates while boot runs; the app mounts under it once
  // both are done, and the splash fades after the app's first layout.
  const [logoSettled, setLogoSettled] = useState(false);
  const [appShown, setAppShown] = useState(false);
  const [splashFinished, setSplashFinished] = useState(false);
  const receivedCard = useReceivedCard((s) => s.card);
  const receivedVerification = useReceivedCard((s) => s.verificationStatus);
  const receivedSource = useReceivedCard((s) => s.source);
  const receivedSealedRoute = useReceivedCard((s) => s.sealedRoute);
  const receivedNotes = useReceivedCard((s) => s.notes);
  const receivedNostrPointer = useReceivedCard((s) => s.nostrPointer);
  const dismissReceived = useReceivedCard((s) => s.dismiss);
  const upsertContact = useContactStore((s) => s.upsert);
  // Swift ThemeManager.applyColorScheme → here we forward the user pref to
  // RN's Appearance. NativeWind reads colorScheme from Appearance on native,
  // so toggling Light/Dark/System in Appearance settings actually flips
  // every `bg-pageBg` / `text-text1` style without a relaunch.
  const appColorScheme = usePreferences((s) => s.appColorScheme);
  const hasCompletedOnboarding = usePreferences((s) => s.hasCompletedOnboarding);
  const backupEnabled = usePreferences((s) => s.backupEnabled);
  useEffect(() => {
    Appearance.setColorScheme(appColorScheme === 'system' ? 'unspecified' : appColorScheme);
  }, [appColorScheme]);
  // Re-render on the scheme RN actually applied (it lands after the pref), so
  // the overlays mounted here repaint too; screens use `themeRefreshLayout`.
  useColorScheme();

  useEffect(() => {
    let cancelled = false;
    let shown = false;

    const showApp = (reason: string): void => {
      if (cancelled || shown) return;
      shown = true;
      logBoot(`show-app:${reason}`);
      setReady(true);
    };

    const hydrateDetailsInBackground = () => {
      void useCardStore.getState().hydrate();
      void useContactStore.getState().hydrate();
      void useCredentialStore.getState().hydrate();
      void useIssuerMetadataStore.getState().hydrate();
      void useIdentityData.getState().hydrate();
    };

    const boot = async () => {
      try {
        logBoot('mmkv:start');
        await initMmkv();
        logBoot('mmkv:done');
        // Recover before any cache or manifest can seed process memory from
        // a half-applied portable-data snapshot.
        recoverPortableCommit();
        // Warm the Nostr sync mirror's MMKV reference NOW so every later
        // `hasNostrKeySync()` call (e.g. the Verify tab's badge-bindings
        // row) is a real synchronous read instead of a cold-cache `false`
        // — see userKey.ts's module doc. Cheap: `@/storage/mmkv` is
        // already resident from `initMmkv()` above.
        await warmNostrKeyMirror();
        // Same pattern for the persisted badge-verification cache, so the
        // Me tab's chips can seed the last known state synchronously on
        // first render (badgeStatusCache doc).
        await warmBadgeStatusCache();
        await Promise.all([prepareRecentUpdates(), prepareLeaveCards()]);
        // Sync, sub-millisecond: each store reads its plaintext manifest
        // from MMKV and seeds the zustand initial state. List/hero views
        // can render on the next frame without any decryption.
        useCardStore.getState().seedFromManifest();
        useContactStore.getState().seedFromManifest();
        useCredentialStore.getState().seedFromManifest();
        useIssuerMetadataStore.getState().seedFromManifest();
        logBoot('manifest-seed:done');

        hydratePreferences();
        hydrateSensitiveActionPolicy();
        hydrateProfile();
        hydrateSocialProofs();
        hydrateProfileSnapshots();
        // Awaited, not fired-and-forgotten: every Pro gate reads this store
        // synchronously, so a late hydration would flash "locked" at someone
        // who has already paid. It is one MMKV read behind an already-warm
        // handle — the same warm-before-first-read pattern as the Nostr mirror.
        await prepareProEntitlement();
        // Deliberately NOT awaited: talking to the store is a network call, and
        // the cached record above is already authoritative enough to paint. A
        // renewal, refund, or purchase made on another device lands whenever
        // this resolves.
        if (capabilities.proPurchase) void initProPurchases();
        logBoot('preferences:done');

        // First-boot migration: if any manifest is missing, block splash
        // for the parallel bulk-decrypt so lists paint on frame 1 instead
        // of flashing empty rows. Runs at most once per device.
        const needsMigration = MIGRATION_SCOPES.some(
          (scope) => !ManifestStorage.exists(scope)
        );
        if (needsMigration) {
          logBoot('migration:start');
          await Promise.all([
            useCardStore.getState().hydrate(),
            useContactStore.getState().hydrate(),
            useCredentialStore.getState().hydrate(),
            useIssuerMetadataStore.getState().hydrate(),
          ]);
          logBoot('migration:done');
        } else {
          logBoot('migration:skip');
        }
        void runLegacyWipeOnce();

        logBoot('i18n:start');
        // Pass the persisted language choice so the user's explicit selection
        // survives relaunch. hydratePreferences() ran above, so the store now
        // holds the MMKV value; an empty string means "follow device locale".
        await installI18n(usePreferences.getState().language);
        logBoot('i18n:done');
        const initial = await Linking.getInitialURL();
        if (initial) {
          logBoot('deeplink:initial', initial);
          handleDeepLink(initial);
        }
        showApp('boot-complete');
      } catch (error) {
        warnBoot('boot-failed-before-first-paint', error);
        showApp('boot-error');
      } finally {
        // Background bulk-decrypt for the steady-state path (manifests
        // already exist). Idempotent — each store's `hydrate()` checks
        // its own `detailsHydrated` flag and bails out cheaply if it's
        // already been called by the migration branch above.
        if (!cancelled) hydrateDetailsInBackground();
      }
    };

    const timeout = setTimeout(() => {
      // Never show screens before i18n: they would render raw keys
      // (`ob.welcome.title`) and not re-render when boot installs it later.
      void installI18n(usePreferences.getState().language)
        .catch((error: unknown) => {
          warnBoot('timeout-i18n-failed', error);
        })
        .finally(() => {
          showApp(`timeout-${BOOT_TIMEOUT_MS}ms`);
        });
    }, BOOT_TIMEOUT_MS);

    void boot().finally(() => {
      clearTimeout(timeout);
    });

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, []);

  useEffect(() => {
    const sub = Linking.addEventListener('url', ({ url }) => {
      handleDeepLink(url);
    });
    return () => { sub.remove(); };
  }, []);

  useEffect(() => {
    if (!ready || !hasCompletedOnboarding || !backupEnabled) return;
    // Sync and the dated-archive schedule share one foreground lifetime: both
    // are foreground-only, and starting them together keeps a single place
    // where cloud work can begin.
    const start = () => {
      const stopSync = startCloudSync();
      const stopBackup = startAutoBackup();
      return () => { stopSync(); stopBackup(); };
    };
    let stop = AppState.currentState === 'active' ? start() : undefined;
    const sub = AppState.addEventListener('change', (state) => {
      stop?.();
      stop = state === 'active' ? start() : undefined;
    });
    return () => { stop?.(); sub.remove(); };
  }, [ready, hasCompletedOnboarding, backupEnabled]);

  // Contact auto-update (CREDS §3.3 訂閱憑據 lane, v1 — 05-spec §3): on boot
  // and every return to foreground, run one THROTTLED sweep that re-resolves
  // saved Verified Pages through their claimed `nostr:<npub>` HEAD (kind
  // 30078) and merges real changes into 「最近更新」. Device-side only — no
  // server, no push. The sweep itself is fire-and-forget and silent.
  useEffect(() => {
    if (!ready || !hasCompletedOnboarding) return;
    maybeRefreshVerifiedContacts();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && usePreferences.getState().hasCompletedOnboarding) {
        maybeRefreshVerifiedContacts();
      }
    });
    return () => {
      sub.remove();
    };
  }, [hasCompletedOnboarding, ready]);

  // zkTLS badges (docs/ref/10 D5): proofs past 30 days are re-proven silently
  // on foreground (npub-signed, no Face ID); a failed renewal is told once.
  useEffect(() => {
    if (!ready || !hasCompletedOnboarding) return;
    dropRetiredPassportZkData();
    const renew = () => {
      void renewDueProofs().then((failed) => {
        if (failed.length > 0) pushToast(translate('socialProof.renewFailed'), 'error');
      });
      void renewPassportStatement(DEFAULT_RELAYS).then((withdrawn) => {
        if (withdrawn) appAlert({ title: translate('passportWithdrawn.title'), message: translate('passportWithdrawn.body') });
      });
      retryPendingPublicPagePublish();
      void refreshAttestationStatus();
      // Others can only send us NIP-17 messages once our kind 10050 is up;
      // waiting for the People tab left people unreachable.
      void ensureOwnDmRelays().catch(() => undefined);
    };
    renew();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') renew();
    });
    return () => {
      sub.remove();
    };
  }, [hasCompletedOnboarding, ready]);

  // A Nostr key imported before keys recorded their identity, that this
  // identity's Page does not claim: it stays unused until the owner picks.
  // Asked at launch and again whenever a root import sets a key aside
  // mid-session (Settings › identity import), not only after a restart.
  useEffect(() => {
    if (!ready || !hasCompletedOnboarding) return;
    void decidePendingNostrKey();
    return onNostrKeyPending(() => { void decidePendingNostrKey(); });
  }, [hasCompletedOnboarding, ready]);

  // A relay-confirmed Page publish reopens an inbox that account deletion
  // closed (empty kind 10050) for this same key; launch alone never does.
  useEffect(
    () =>
      useProfileStore.subscribe((state, prev) => {
        // prev.record null = boot hydration, not a publish.
        if (prev.record !== null && state.nostrPublishedJws !== null && state.nostrPublishedJws !== prev.nostrPublishedJws) {
          void ensureOwnDmRelays({ reopen: true }).catch(() => undefined);
        }
      }),
    []
  );

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {ready && logoSettled ? (
        <View
          style={{ flex: 1 }}
          onLayout={() => {
            setAppShown(true);
          }}>
          <KeyboardProvider>
            <SafeAreaProvider>
              <StatusBar style="auto" />
              <AppErrorBoundary>
                <Stack screenOptions={{ headerShown: false }} screenLayout={themeRefreshLayout} />
              </AppErrorBoundary>
              <ToastOverlay />
              <ConfirmDialogOverlay />
              <AppAlertOverlay />
              <ReceivedCardSheet
                visible={receivedCard !== null}
                card={receivedCard}
                verificationStatus={receivedVerification}
                source={receivedSource}
                sealedRoute={receivedSealedRoute}
                notes={receivedNotes}
                nostrPointer={receivedNostrPointer}
                onSave={async (contact) => {
                  await upsertContact(contact);
                }}
                onShowMine={() => {
                  dismissReceived();
                  router.replace(PRIMARY_TAB_HREFS.present);
                }}
                onDismiss={dismissReceived}
              />
              <VerifiedPageResultSheet />
            </SafeAreaProvider>
          </KeyboardProvider>
        </View>
      ) : null}
      {!splashFinished ? (
        <LaunchSplash
          appShown={appShown}
          onSettled={() => {
            setLogoSettled(true);
          }}
          onFinished={() => {
            setSplashFinished(true);
          }}
          onHideError={(error) => {
            warnBoot('splash-hide-failed', error);
          }}
        />
      ) : null}
    </GestureHandlerRootView>
  );
}
