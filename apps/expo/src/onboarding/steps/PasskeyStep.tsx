import { Platform, View } from 'react-native';
import { useRef, useState, type ReactNode } from 'react';

import { SfIcon } from '@/components/icons/SfIcon';
import { ThemedButton, ThemedSurface, ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { Radius } from '@/constants/radius';
import { showError } from '@/feedback/appAlert';
import { confirmDialog } from '@/feedback/confirmDialog';
import { haptic } from '@/feedback/haptics';
import { useTranslation } from '@/i18n';
import { capabilities } from '@/platform/distribution';
import {
  createFromFreshMnemonic,
  enableICloudBackup,
  hasRootKey,
  restoreRootKeyFromICloud,
} from '@/identity';
import { readMnemonicForPasskeyConnection, type RootKeyError } from '@/identity/rootKey';
import { connectRootIdentityWithNativePasskey } from '@/identity/rootVaultSync';
import { setRootVaultSyncState } from '@/identity/rootVaultSyncState';
import { ensureSigningKey } from '@/keychain';
import { usePreferences } from '@/settings/preferences';

import {
  runOptionalPasskeySetup,
  type OptionalPasskeyChoice,
} from './optionalPasskeySetup';
import { V2OnboardingScaffold } from './V2OnboardingScaffold';

/**
 * Keep the native keychain status in the error report (it is what told a
 * Nitro promise race apart from a real keychain failure). Phrase-validation
 * text is left out: the report is emailed and must never echo mnemonic words.
 */
function rootKeyFailure(error: RootKeyError): Error {
  return new Error(error.kind === 'storageFailed' ? `${error.kind}: ${error.message}` : error.kind);
}

async function saveRecoveryCopy(t: (key: string) => string): Promise<boolean> {
  for (;;) {
    const backedUp = await enableICloudBackup();
    if (backedUp.ok) return true;
    const retry = await confirmDialog({
      title: t('ob.passkey.copyFailed.title'),
      message: t('ob.passkey.copyFailed.message'),
      confirmLabel: t('ob.passkey.copyFailed.retry'),
      cancelLabel: t('ob.passkey.copyFailed.skip'),
    });
    if (!retry) return false;
  }
}

export function PasskeyStep({
  onBack,
  onCreated,
}: {
  readonly onBack: () => void;
  readonly onCreated: () => void;
}): ReactNode {
  const { t } = useTranslation();
  const setPref = usePreferences((state) => state.set);
  const [working, setWorking] = useState(false);
  // `working` is the render-time value, so a second tap before the re-render
  // would start a second identity setup (two fresh mnemonics on a new install).
  const inFlight = useRef(false);

  const completeIdentitySetup = async (
    choice: OptionalPasskeyChoice,
  ): Promise<void> => {
    if (inFlight.current) return;
    inFlight.current = true;
    setWorking(true);
    try {
      const outcome = await runOptionalPasskeySetup(choice, {
        prepareLocalIdentity: async () => {
          let rootExists = await hasRootKey();
          if (!rootExists && Platform.OS === 'ios') {
            const restored = await restoreRootKeyFromICloud();
            if (!restored.ok) throw rootKeyFailure(restored.error);
            rootExists = restored.value.kind !== 'notFound';
          }

          if (!rootExists) {
            const created = await createFromFreshMnemonic();
            // createFromFreshMnemonic also derives the Nostr key while the
            // phrase is in hand, so the first publish needs no reveal prompt.
            if (!created.ok) throw rootKeyFailure(created.error);
          }

          // A failed iCloud copy must not trap the user here: they retry, or go on knowing the phrase is theirs to save.
          if (Platform.OS === 'ios') {
            if (await saveRecoveryCopy(t)) setPref('rootKeySyncChoice', 'icloud');
          }

          await ensureSigningKey();
        },
        connectWeb: async () => {
          const mnemonic = await readMnemonicForPasskeyConnection();
          if (!mnemonic.ok) throw new Error(mnemonic.error.kind);
          return connectRootIdentityWithNativePasskey({
            mnemonic: mnemonic.value,
            userName: 'creds.id',
          });
        },
      });

      if (outcome.kind === 'skipped') {
        setRootVaultSyncState('deferred');
        onCreated();
        return;
      }
      if (outcome.kind === 'failed') {
        setRootVaultSyncState('deferred');
        if (outcome.error.kind !== 'cancelled') {
          showError({
            title: t('rootVault.failed.title'),
            context: 'Onboarding › Web Editing › Passkey',
            summary: t('ob.passkey.connectLater'),
            code: outcome.error.kind,
            error: outcome.error.detail,
          });
        }
        onCreated();
        return;
      }
      setRootVaultSyncState('connected', outcome.binding);
      haptic('success');
      onCreated();
    } catch (error) {
      haptic('error');
      showError({
        context: 'Onboarding › Web Editing',
        summary: t('ob.passkey.setupFailed'),
        error,
      });
    } finally {
      inFlight.current = false;
      setWorking(false);
    }
  };

  // No passkeys in this build (F-Droid): the step only sets up the identity
  // on this phone; the recovery phrase in Settings is the backup.
  if (!capabilities.passkeys) {
    return (
      <V2OnboardingScaffold
        stepIndex={2}
        title={t('ob.done.passkey')}
        onBack={onBack}
        footer={
          <ThemedButton
            label={working ? t('ob.passkey.working') : t('ob.passkey.create')}
            variant="primary"
            fullWidth
            loading={working}
            onPress={() => {
              void completeIdentitySetup('skip');
            }}
          />
        }>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 }}>
          <ThemedSurface
            variant="elevated"
            className="h-28 w-28 items-center justify-center rounded-pill">
            <SfIcon name="key.fill" size={44} color={Colors.primaryMauve} />
          </ThemedSurface>
          <ThemedText variant="caption" tone="tertiary" style={{ textAlign: 'center' }}>
            {t('ob.passkey.backup.device')}
          </ThemedText>
        </View>
      </V2OnboardingScaffold>
    );
  }

  return (
    <V2OnboardingScaffold
      stepIndex={2}
      title={t('ob.passkey.title')}
      onBack={onBack}
      footer={
        <View style={{ gap: 10 }}>
          <ThemedButton
            label={working ? t('ob.passkey.working') : t('ob.passkey.btn')}
            variant="primary"
            fullWidth
            loading={working}
            onPress={() => {
              void completeIdentitySetup('connect');
            }}
          />
          <ThemedButton
            label={t('ob.passkey.later')}
            variant="secondary"
            fullWidth
            disabled={working}
            onPress={() => {
              void completeIdentitySetup('skip');
            }}
          />
        </View>
      }>
      {/* Picture, not paragraph: this phone → a passkey → your computer. The
          title says what it is and "Not Now" says it is optional; the one
          caption is where the recovery copy lives, because that happens
          whichever button is pressed. */}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 }}>
        <PhoneToComputerGlyph />
        <ThemedText variant="caption" tone="tertiary" style={{ textAlign: 'center' }}>
          {t(Platform.OS === 'ios' ? 'ob.passkey.backup.ios' : 'ob.passkey.backup.device')}
        </ThemedText>
      </View>
    </V2OnboardingScaffold>
  );
}

/** Decorative: phone ··· key ··· computer. Hidden from screen readers — the
 *  title carries the meaning. */
function PhoneToComputerGlyph(): ReactNode {
  const dots = (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {[0, 1, 2].map((i) => (
        <View
          key={i}
          style={{ width: 4, height: 4, borderRadius: Radius.pill, backgroundColor: Colors.text3 }}
        />
      ))}
    </View>
  );
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <ThemedSurface
        variant="elevated"
        className="h-20 w-20 items-center justify-center rounded-pill">
        <SfIcon name="iphone" size={34} color={Colors.text2} />
      </ThemedSurface>
      {dots}
      <SfIcon name="key.fill" size={18} color={Colors.primaryMauve} />
      {dots}
      <ThemedSurface
        variant="elevated"
        className="h-28 w-28 items-center justify-center rounded-pill">
        <SfIcon name="desktopcomputer" size={52} color={Colors.primaryMauve} />
      </ThemedSurface>
    </View>
  );
}
