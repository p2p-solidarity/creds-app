/**
 * Passport setup (handoff 2026-12 §12): scan the photo page, read the chip,
 * done. State machine in @/passport/pipeline.
 *
 * The NFC read path is chosen by `selectNfcReadStrategy`:
 *   - `real`        — Nitro bridge linked and NFC available. No fallback.
 *   - `simulated`   — developer mode AND the `simulateNfc` flag, both.
 *   - `unavailable` — the "no NFC" screen.
 *
 * Saving publishes nothing (docs/ref/17). L3 = passive auth passed and this
 * phone's attested device key signed the read; L2 = passive auth only; L1 =
 * passive auth failed or a developer-mode simulation.
 */
import { useLocalSearchParams } from 'expo-router';
import { safeBack } from '@/navigation/safeBack';
import { useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import Animated, { FadeIn, FadeInRight, FadeOut, useReducedMotion } from 'react-native-reanimated';
import { Platform, useColorScheme, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PassportMrzStep } from '@/components/passport/PassportMrzStep';
import {
  PassportHeader,
  PassportMessageScreen,
  PassportNfcScreen,
} from '@/components/passport/PassportScreens';
import { confirmDialog } from '@/feedback/confirmDialog';
import { appAlert, showError } from '@/feedback/appAlert';
import { pushToast } from '@/feedback/toast';
import { DURATION, EASE_OUT } from '@/feedback/motion';
import { useTranslation } from '@/i18n';
import { ThemedText } from '@/components/themed';
import { capabilities } from '@/platform/distribution';
import {
  MRZCameraStep,
  type PassportMRZDraft as MrzScannedDraft,
} from '@/onboarding/steps/MRZCameraStep';
import {
  chipFromNitro,
  derivePassportPublicSignals,
  initialPassportPipelineState,
  isExpired,
  mrzDate,
  passportPipelineReducer,
  selectNfcReadStrategy,
  simulatedChipSnapshot,
  validateMrzDraft,
  type PassportChipSnapshot,
  type PassportMRZDraft,
} from '@/passport/pipeline';
import { derivePassportFingerprint, passportFingerprintTag } from '@/passport/persistence';
import { buildPassportProvableClaims } from '@/passport/presentationClaims';
import {
  buildPassportErrorDetail,
  type PassportErrorPhase,
} from '@/passport/diagnostics';
import { didKeyForCurrentIdentity, requireSensitiveAction } from '@/keychain';
import { usePreferences } from '@/settings/preferences';
import { useCredentialStore, type TrustLevel } from '@/credentials/store';
import { removeCredentialAndClaims } from '@/credentials/removeCredential';
import { isRetiredPassportCredential } from '@/credentials/trustDisplay';
import { useActiveDid, useIdentityData } from '@/identity';
import type { PassportReadResult } from '@solidarity/nitro-attest';
import { uuid } from '@solidarity/shared';
import { loadPassportNitroModules } from '@/passport/nitroModules';
import { preloadPassportStatement, recordPassportStatement } from '@/passport/npubBinding';
import { removeSavedPassport } from '@/passport/removeSavedPassport';
import { usePassportSummary } from '@/passport/usePassportSummary';
import { recordPassportPrivateClaims } from '@/passport/privateClaims';
import { DEFAULT_RELAYS } from '@/nostr/publish';
import { hasNostrKeySync } from '@/nostr/userKey';
import { deviceAttestSupported } from '@/witness/deviceKey';
import { formatDateUtc } from '@/i18n/dateFormat';

/**
 * A saved record of the same passport blocks a second save — unless it was
 * saved by the retired ZK path (docs/ref/11 P2): those are the records the
 * user is asked to rescan, so the rescan replaces them.
 */
async function findSavedPassport(fingerprint: string) {
  await useCredentialStore.getState().hydrate();
  await useIdentityData.getState().hydrate();
  const tag = passportFingerprintTag(fingerprint);
  const records = [
    ...useIdentityData.getState().identityCards,
    ...useCredentialStore.getState().details.values(),
  ].filter((r) => r.type === 'passport' && r.metadataTags.includes(tag));
  return {
    duplicate: records.find((r) => !isRetiredPassportCredential(r)) ?? null,
    retiredIds: [...new Set(records.filter((r) => isRetiredPassportCredential(r)).map((r) => r.id))],
  };
}

export default function PassportSetup() {
  // Not remounted on a Light / Dark switch (themeRefresh: KEEP_STATE_ROUTES) so a
  // half-done scan survives it; reading the scheme here repaints the steps instead.
  useColorScheme();
  const params = useLocalSearchParams<{ manual?: string }>();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const activeDid = useActiveDid();
  const [state, dispatch] = useReducer(passportPipelineReducer, initialPassportPipelineState);
  // The camera is the first step; typing is the way round it.
  const [manual, setManual] = useState(params.manual === '1' || !capabilities.passportScan);
  const [expiredOn, setExpiredOn] = useState<string | null>(null);
  const saved = usePassportSummary();

  const nitro = useMemo(() => loadPassportNitroModules(), []);
  const developerMode = usePreferences((s) => s.developerMode);
  const simulateNfc = usePreferences((s) => s.simulateNfc);
  // Mirrors Swift `PassportPipelineService.shouldSimulateNFC` — pick `real`,
  // `simulated` (developer-mode only), or `unavailable` (production w/o a
  // working bridge). No silent mock substitution — `unavailable` surfaces a
  // typed message to the toast bar instead of returning fake chip data.
  const nfcStrategy = useMemo(
    () =>
      selectNfcReadStrategy({
        nitroLinked: nitro.nfc !== null,
        hardwareAvailable: nitro.nfc?.isAvailable() ?? false,
        developerMode,
        simulateNfc,
      }),
    [nitro.nfc, developerMode, simulateNfc]
  );
  useEffect(() => {
    if (state.errorMessage) {
      pushToast(state.errorMessage, 'error');
      dispatch({ type: 'setError', message: null });
    }
  }, [state.errorMessage]);

  /** Scanned or typed details → the chip read, the expired screen, or the form to fix them. */
  const acceptDraft = (draft: PassportMRZDraft) => {
    if (isExpired(draft.expiryDate)) {
      setExpiredOn(draft.expiryDate);
      return;
    }
    const err = validateMrzDraft(draft);
    if (err) {
      setManual(true);
      dispatch({
        type: 'setError',
        message: developerMode ? err.message : t('passportSetup.error.details'),
      });
      return;
    }
    dispatch({ type: 'gotoStep', step: 'nfc' });
  };

  const rescan = () => {
    setExpiredOn(null);
    setManual(!capabilities.passportScan);
    dispatch({ type: 'setNfcProgressEvent', phase: 'idle', percent: 0, message: '' });
    dispatch({ type: 'gotoStep', step: 'mrz' });
  };

  const removeSaved = async () => {
    const ok = await confirmDialog({
      title: t('passportHub.removeTitle'),
      message: t('passportHub.removeMessage'),
      confirmLabel: t('passportHub.remove'),
      destructive: true,
    });
    if (!ok) return;
    try {
      await removeSavedPassport();
      pushToast(t('passportHub.removed'), 'success');
      safeBack();
    } catch (error) {
      showError({ context: 'Passport › Remove', summary: t('advanced.resetAppData.failed'), error });
    }
  };

  const onReadNfc = async () => {
    if (nfcStrategy.kind === 'unavailable') return;
    dispatch({ type: 'setLoading', value: true });
    dispatch({
      type: 'setNfcProgressEvent',
      phase: nfcStrategy.kind === 'simulated' ? 'connecting' : 'connecting',
      percent: 0,
      message:
        nfcStrategy.kind === 'simulated'
          ? 'Simulating chip read (developer mode)...'
          : 'Hold passport near device...',
    });
    let diagnosticResult: PassportReadResult | null = null;
    try {
      let chip: PassportChipSnapshot;
      if (nfcStrategy.kind === 'simulated') {
        chip = await simulateNfcRead(state.draft);
      } else {
        // Production path — talk to the real chip via Nitro. No fallback:
        // any error (cancellation, tag-lost, BAC/PACE failure) bubbles up
        // unchanged so the user sees the underlying NFCPassportReader
        // failure, not a faked green-checkmark snapshot.
        const nfcReader = nitro.nfc;
        if (nfcReader === null) {
          throw new Error(
            'NFC passport reader is not linked. Rebuild with `pod install`.'
          );
        }
        const result = await nfcReader.read(
          {
            documentNumber: state.draft.passportNumber,
            dateOfBirth: state.draft.dateOfBirth,
            dateOfExpiry: state.draft.expiryDate,
          },
          {
            // The JS pipeline only consumes DG1 today — dropping DG2 (the
            // ~15-30KB face JPEG) halves typical read time (~5-8s → ~2-3s).
            // Flip back to false when face matching ships.
            skipFaceImage: true,
            onProgress: (event) => {
              dispatch({
                type: 'setNfcProgressEvent',
                phase: event.phase,
                percent: event.percent,
                message: event.message ?? '',
              });
            },
          },
        );
        diagnosticResult = result;
        chip = chipFromNitro(
          result,
          state.draft.nationalityCode,
          state.draft.passportNumber
        );
      }
      dispatch({
        type: 'setNfcProgressEvent',
        phase: 'done',
        percent: 100,
        message: 'Read complete.',
      });
      dispatch({ type: 'setChip', chip });
    } catch (err) {
      dispatch({
        type: 'setNfcProgressEvent',
        phase: 'error',
        percent: 0,
        message: 'Passport NFC read failed.',
      });
      // The "read failed" screen says what to do; developers also get the trace.
      if (developerMode) {
        reportPassportError({
          developerMode,
          title: t('passportSetup.error.title'),
          context: 'Passport › NFC Read',
          phase: 'nfc-read',
          summary: 'Could not read the passport NFC chip.',
          error: err,
          chip: diagnosticResult,
        });
      }
    } finally {
      dispatch({ type: 'setLoading', value: false });
    }
  };

  // `isLoading` only turns on after the Face ID gate, so a second tap on Save
  // (or one inside the biometric grace window, where the gate returns at
  // once) ran a second save that also found no saved passport — two
  // credentials, two statements, 4 + 4 claims. This ref closes that window
  // synchronously.
  const persisting = useRef(false);
  const statementSod = state.chip?.dataGroups?.sod;
  const canSignStatement = state.chip !== null && !state.chip.isSimulated && state.chip.passiveAuthValid &&
    (statementSod?.byteLength ?? 0) > 0 && hasNostrKeySync() && deviceAttestSupported();
  useEffect(() => { if (state.step === 'persist' && canSignStatement) void preloadPassportStatement(); }, [state.step, canSignStatement]);
  const onPersist = async () => {
    if (persisting.current) return;
    persisting.current = true;
    try {
      await persist();
    } finally {
      persisting.current = false;
    }
  };

  const persist = async () => {
    if (!state.draft || !state.chip) {
      pushToast(
        developerMode ? 'Passport flow not complete' : t('passportSetup.error.details'),
        'warning'
      );
      return;
    }
    // CLAUDE.md Sec rule: Face ID is required for passport save.
    const gate = await requireSensitiveAction(
      'issueCredential',
      t('security.prompt.issueCredential')
    );
    if (!gate.success) {
      pushToast(
        developerMode
          ? 'Face ID is required to save your passport credential.'
          : t('passportSetup.error.faceId'),
        'warning'
      );
      return;
    }
    dispatch({ type: 'setLoading', value: true });
    try {
      const draft = state.draft;
      const chip = state.chip;
      const passportFingerprint = derivePassportFingerprint(draft);
      const saved = await findSavedPassport(passportFingerprint);
      if (saved.duplicate) {
        // Rescan from Settings lands here: replacing is what the user asked for, but it
        // withdraws a published statement too, so say so before anything is removed.
        const replace = await confirmDialog({
          title: t('passportReplace.title'),
          message: t('passportReplace.message'),
          confirmLabel: t('passportReplace.confirm'),
          destructive: true,
        });
        if (!replace) return;
        await removeSavedPassport();
      }
      for (const id of saved.retiredIds) await removeCredentialAndClaims(id);
      const cardId = uuid();
      const now = new Date();
      const issuerType = chip.isSimulated ? 'selfIssued' : 'government';
      const issuerDid = chip.isSimulated
        ? `did:self:passport:${cardId}`
        : `did:gov:passport:${draft.nationalityCode}`;
      // FAIL CLOSED on the holder binding: if the master signing key has not
      // resolved yet (e.g. iCloud Keychain not synced), NEVER fabricate a
      // `did:key:${cardId}` placeholder — it would look valid but bind to no
      // key. Resolve the real signing-key DID and abort if it is unavailable.
      let holderDid = activeDid;
      if (holderDid == null || holderDid.length === 0) {
        try {
          holderDid = await didKeyForCurrentIdentity();
        } catch {
          holderDid = null;
        }
      }
      if (holderDid == null || holderDid.length === 0) {
        pushToast(
          developerMode
            ? 'Identity key not ready — wait for iCloud Keychain sync, then retry.'
            : t('passportSetup.error.identityUnavailable'),
          'error'
        );
        return;
      }
      const expiry = mrzDate(draft.expiryDate, 'expiry');
      const chipVerified = !chip.isSimulated && chip.passiveAuthValid;

      // Device-attested passport statement (docs/ref/11 §6.1): only for a real
      // chip that passed passive auth, on a phone that can attest its key.
      // Whether it was signed decides L3 vs L2, so it is awaited here.
      let statementSigned = false;
      const sod = chip.dataGroups?.sod;
      if (canSignStatement && sod !== undefined) {
        const { ageOver18 } = derivePassportPublicSignals({
          dg1MRZData: chip.dg1MRZData,
          fallbackNationality: draft.nationalityCode,
          currentDateYyMmDd: now.toISOString().slice(2, 10).replaceAll('-', ''),
        });
        // Signs on this phone only; "count me" in Settings is what publishes.
        const statement = await recordPassportStatement(
          { sod, ageOver18, readAt: chip.readAt, passportExpiresAt: expiry, credentialId: cardId },
          DEFAULT_RELAYS,
        );
        statementSigned = statement.ok;
        if (!statement.ok) console.warn(`[passport] statement not signed — ${statement.error}`);
      }
      const trustLevel: TrustLevel = !chipVerified ? 'L1' : statementSigned ? 'L3' : 'L2';

      const metadataTags: string[] = [passportFingerprintTag(passportFingerprint)];
      if (chipVerified) metadataTags.push('passport-passive-auth');
      if (statementSigned) metadataTags.push('passport-statement');
      if (chip.isSimulated) metadataTags.push('simulated');
      if (!chipVerified) metadataTags.push('fallback');

      // No proof bytes exist any more; the record only says what was checked.
      const rawJwt = JSON.stringify({
        passiveAuth: chipVerified,
        statement: statementSigned,
        readAt: chip.readAt.toISOString(),
      });

      await useCredentialStore.getState().add({
        id: cardId,
        type: 'passport',
        title: chip.isSimulated ? 'Passport (dev-mode)' : 'Passport',
        issuerDid,
        holderDid,
        trustLevel,
        rawJwt,
        issuedAt: now,
        ...(expiry ? { expiresAt: expiry } : {}),
        metadataTags,
      });

      // Before the card: screens showing the passport redraw when the card arrives, and read this record then.
      recordPassportPrivateClaims({ credentialId: cardId, chip, draft, chipVerified, expiry, now });

      await useIdentityData.getState().upsertIdentityCard({
        id: cardId,
        type: 'passport',
        issuerType,
        trustLevel,
        title: chip.isSimulated ? 'Passport (dev-mode)' : 'Passport',
        issuerDid,
        holderDid,
        issuedAt: now,
        ...(expiry ? { expiresAt: expiry } : {}),
        status: chip.isSimulated ? 'simulated' : chipVerified ? 'verified' : 'fallback',
        sourceReference: chip.isSimulated ? 'MRZ+NFC(simulated)' : 'MRZ+NFC',
        rawCredentialJWT: rawJwt,
        metadataTags,
        createdAt: now,
        updatedAt: now,
      });

      const claims = buildPassportProvableClaims({
        cardId,
        proofType: statementSigned ? 'passport-statement' : chipVerified ? 'passport-passive-auth' : 'unverified',
        issuerType,
        trustLevel,
        nationalityCode: draft.nationalityCode,
        isSimulated: chip.isSimulated,
        now,
        uuid,
      });
      for (const c of claims) {
        await useIdentityData.getState().upsertProvableClaim(c);
      }

      pushToast(
        developerMode && chip.isSimulated
          ? 'Mock passport credential issued (demo only)'
          : !chipVerified
            ? t('passportSetup.savedUnverified')
            : statementSigned
              ? t('passportSetup.saved')
              : t('passportSetup.savedLocalOnly'),
        chipVerified ? 'success' : 'warning',
      );
      safeBack();
    } catch (err) {
      const technicalSummary = (err instanceof Error ? err.message : String(err)).split('\n')[0];
      reportPassportError({
        developerMode,
        title: t('passportSetup.error.title'),
        context: 'Passport › Save Credential',
        phase: 'persist',
        summary: developerMode
          ? technicalSummary ?? 'Failed to save passport credential'
          : t('passportSetup.error.save'),
        error: err,
        chip: state.chip,
      });
    } finally {
      dispatch({ type: 'setLoading', value: false });
    }
  };

  const close = () => { safeBack(); };

  // A phone that cannot read chips should not ask for the photo page first.
  if (nfcStrategy.kind === 'unavailable') {
    return (
      <StepFade key="nonfc">
      <PassportMessageScreen
        title={t(Platform.OS === 'android' ? 'passportNfc.offAndroid' : 'passportNfc.unsupported')}
        body={t('passportNfc.cannotRead')}
        primary={{ label: t('common.done'), onPress: close }}
        onClose={close}
      />
      </StepFade>
    );
  }

  if (expiredOn !== null) {
    const date = ((day) => (day === null ? '' : formatDateUtc(day)))(mrzDate(expiredOn, 'expiry'));
    return (
      <StepFade key="expired">
      <PassportMessageScreen
        title={t('passportExpired.title')}
        body={t('passportExpired.date', { date })}
        primary={{ label: t('passportExpired.scanNew'), onPress: rescan }}
        secondary={
          saved.kind === 'saved'
            ? { label: t('passportHub.remove'), onPress: () => { void removeSaved(); } }
            : undefined
        }
        onClose={close}
      />
      </StepFade>
    );
  }

  if (state.step === 'mrz') {
    if (!manual) {
      return (
        <StepFade key="camera">
        <MRZCameraStep
          developerMode={developerMode}
          onScanned={(scanned) => {
            applyScannedDraft(scanned, dispatch);
            acceptDraft(scanned);
          }}
          onCancel={close}
          onSwitchToManual={() => { setManual(true); }}
        />
        </StepFade>
      );
    }
    return (
      <StepFade key="manual">
      <View className="bg-pageBg flex-1" style={{ paddingTop: insets.top }}>
        <PassportHeader title={t('passportSetup.camera.title')} onClose={close} />
        <KeyboardAwareScrollView
          keyboardShouldPersistTaps="handled"
          bottomOffset={16}
          contentContainerStyle={{ padding: 20, paddingBottom: 80, gap: 12 }}>
          {/* F-Droid ships without ML Kit: say so instead of silently dropping the scan. */}
          {capabilities.passportScan ? null : (
            <ThemedText variant="bodySmall" tone="secondary">
              {t('passportSetup.details.noScanInBuild')}
            </ThemedText>
          )}
          <PassportMrzStep
            draft={state.draft}
            patch={(patch) => { dispatch({ type: 'patchDraft', patch }); }}
            onContinue={() => { acceptDraft(state.draft); }}
            canScan={capabilities.passportScan}
            onScanPressed={() => { setManual(false); }}
          />
        </KeyboardAwareScrollView>
      </View>
      </StepFade>
    );
  }

  if (state.step === 'nfc') {
    const failed = state.nfcProgressPhase === 'error' && !state.isLoading;
    return (
      <StepFade key={failed ? 'nfc-failed' : 'nfc'}>
      <PassportNfcScreen
        failed={failed}
        note={nfcStrategy.kind === 'simulated' ? 'Simulated chip' : undefined}
        primary={{
          label: t(failed ? 'passportNfc.retry' : 'passportNfc.read'),
          loading: state.isLoading,
          onPress: () => { void onReadNfc(); },
        }}
        secondary={failed ? { label: t('passportNfc.rescan'), onPress: rescan } : undefined}
        onClose={close}
      />
      </StepFade>
    );
  }

  // Only a real chip whose SOD verified against the bundled CSCAs counts.
  const verified = state.chip !== null && !state.chip.isSimulated && state.chip.passiveAuthValid;
  return (
    <StepFade key="done">
      <PassportMessageScreen
        title={t(verified ? 'passportDone.verified' : 'passportDone.unverified')}
        body={verified ? undefined : t('passportSetup.persist.fallback')}
        primary={{
          label: t(verified ? 'passportSetup.persist.save' : 'passportSetup.persist.saveFallback'),
          loading: state.isLoading,
          onPress: () => { void onPersist(); },
        }}
        onClose={close}
      />
    </StepFade>
  );
}

/** Each passport step arrives from the side and fades; the one before fades out. */
function StepFade({ children }: { readonly children: ReactNode }): ReactNode {
  const reduceMotion = useReducedMotion();
  return (
    <Animated.View style={{ flex: 1 }} entering={reduceMotion ? FadeIn.duration(DURATION.enter) : FadeInRight.duration(DURATION.enter).easing(EASE_OUT)} exiting={FadeOut.duration(DURATION.exit)}>
      {children}
    </Animated.View>
  );
}

async function simulateNfcRead(draft: PassportMRZDraft): Promise<PassportChipSnapshot> {
  await new Promise<void>((r) => setTimeout(r, 800));
  return simulatedChipSnapshot(draft);
}

function reportPassportError(args: {
  readonly developerMode: boolean;
  readonly title: string;
  readonly context: string;
  readonly phase: PassportErrorPhase;
  readonly summary: string;
  readonly error: unknown;
  readonly chip?: PassportReadResult | PassportChipSnapshot | null;
}): void {
  if (!args.developerMode) {
    appAlert({ title: args.title, message: args.summary });
    return;
  }

  showError({
    context: args.context,
    summary: args.summary,
    error: buildPassportErrorDetail({
      phase: args.phase,
      error: args.error,
      chip: args.chip,
    }),
  });
}

function applyScannedDraft(
  scanned: MrzScannedDraft,
  dispatch: (action: { type: 'patchDraft'; patch: Partial<PassportMRZDraft> }) => void
) {
  dispatch({
    type: 'patchDraft',
    patch: {
      passportNumber: scanned.passportNumber,
      nationalityCode: scanned.nationalityCode,
      dateOfBirth: scanned.dateOfBirth,
      expiryDate: scanned.expiryDate,
    },
  });
}
