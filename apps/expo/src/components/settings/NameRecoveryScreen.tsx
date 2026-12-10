/**
 * Settings › Name recovery. Two jobs on one screen:
 *
 *   Protect   while this phone holds `creds.id/<name>`, enroll a domain whose
 *             `_did` TXT points at this Page's did. Losing the key later, the
 *             owner of that domain's DNS can move the name to a new key.
 *   Recover   on a new identity, take a lost name back: point the enrolled
 *             domain's `_did` TXT at this Page's did, then ask creds.id.
 *
 * Every remote read renders loading / ready / error (Rule 8); nothing is
 * assumed while creds.id or DNS is unreachable.
 */
import * as Clipboard from 'expo-clipboard';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { SettingsEnter } from '@/components/settings/SettingsBlocks';
import { ThemedButton, ThemedSurface, ThemedText, ThemedTextInput } from '@/components/themed';
import { PressableScale } from '@/components/common/PressableScale';
import { Colors } from '@/constants/Colors';
import { confirmDialog } from '@/feedback/confirmDialog';
import { haptic } from '@/feedback/haptics';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import {
  checkDomainPointsAt,
  didTxtRecord,
  enrollRecovery,
  loadRecoveryStatus,
  recoverName,
  revokeRecovery,
  type DomainCheck,
} from '@/nip05/recovery';
import { normalizePublicPageUsernameInput, validatePublicPageUsername } from '@/onboarding/publicPageUsername';
import { useProfileStore } from '@/profile/store';
import { usePreferences } from '@/settings/preferences';
import { recoveryBinding, type RecoveryStatus } from '@solidarity/shared';

type Load<T> = { readonly kind: 'loading' } | { readonly kind: 'ready'; readonly value: T } | { readonly kind: 'error' };

function useFailureText(): (code: string) => string {
  const { t } = useTranslation();
  return (code) => {
    switch (code) {
      case 'binding_not_transferred':
      case 'binding_not_claimed':
        return t('nameRecovery.err.txt');
      case 'binding_unreachable':
      case 'unreachable':
        return t('nameRecovery.err.unreachable');
      case 'not_enrolled':
        return t('nameRecovery.err.notEnrolled');
      case 'signDenied':
        return t('nameRecovery.err.signDenied');
      case 'state_changed':
        return t('nameRecovery.err.stateChanged');
      case 'rate_limited':
        return t('nameRecovery.err.rateLimited');
      case 'not_holder':
      case 'name_not_found':
        return t('nameRecovery.err.notHolder');
      default:
        return t('nameRecovery.err.generic', { code });
    }
  };
}

/** The TXT record to add, with a copy button for the value. */
function TxtRecord({ domain, did }: { readonly domain: string; readonly did: string }): ReactNode {
  const { t } = useTranslation();
  const record = didTxtRecord(domain, did);
  return (
    <ThemedSurface variant="inset" padded className="gap-2 rounded-card">
      <ThemedText variant="caption" tone="secondary">{t('nameRecovery.txtType')}</ThemedText>
      <ThemedText variant="caption" tone="secondary">{t('nameRecovery.txtHost')}</ThemedText>
      <ThemedText variant="bodySmall" selectable>{record.host}</ThemedText>
      <ThemedText variant="caption" tone="secondary">{t('nameRecovery.txtValue')}</ThemedText>
      <PressableScale
        haptic="tap"
        accessibilityRole="button"
        accessibilityLabel={t('nameRecovery.copyValue')}
        onPress={() => {
          void Clipboard.setStringAsync(record.value).then(() => { pushToast(t('nameRecovery.copied'), 'success'); });
        }}>
        <ThemedText variant="bodySmall" selectable style={{ color: Colors.primaryBlue }}>{record.value}</ThemedText>
      </PressableScale>
    </ThemedSurface>
  );
}

function CheckLine({ check }: { readonly check: Load<DomainCheck> | null }): ReactNode {
  const { t } = useTranslation();
  if (check === null) return null;
  if (check.kind === 'loading') {
    return (
      <View className="flex-row items-center gap-2">
        <ActivityIndicator size="small" color={Colors.text3} />
        <ThemedText variant="bodySmall" tone="secondary">{t('nameRecovery.checking')}</ThemedText>
      </View>
    );
  }
  if (check.kind === 'error') return <ThemedText variant="bodySmall" tone="error">{t('nameRecovery.err.unreachable')}</ThemedText>;
  switch (check.value.status) {
    case 'match':
      return <ThemedText variant="bodySmall" style={{ color: Colors.terminalGreen }}>✓ {t('nameRecovery.check.match')}</ThemedText>;
    case 'missing':
      return <ThemedText variant="bodySmall" tone="error">{t('nameRecovery.check.missing')}</ThemedText>;
    case 'otherDid':
      return <ThemedText variant="bodySmall" tone="error">{t('nameRecovery.check.otherDid')}</ThemedText>;
    case 'unreachable':
      return <ThemedText variant="bodySmall" tone="error">{t('nameRecovery.err.unreachable')}</ThemedText>;
  }
}

function useDomainCheck(did: string | null): {
  readonly check: Load<DomainCheck> | null;
  readonly run: (domain: string) => Promise<void>;
  readonly reset: () => void;
} {
  const [check, setCheck] = useState<Load<DomainCheck> | null>(null);
  const run = useCallback(async (domain: string) => {
    if (did === null) return;
    setCheck({ kind: 'loading' });
    try {
      setCheck({ kind: 'ready', value: await checkDomainPointsAt(domain, did) });
    } catch {
      setCheck({ kind: 'error' });
    }
  }, [did]);
  return { check, run, reset: () => { setCheck(null); } };
}

function ProtectSection({ name, did }: { readonly name: string; readonly did: string }): ReactNode {
  const { t } = useTranslation();
  const failureText = useFailureText();
  const [status, setStatus] = useState<Load<RecoveryStatus>>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [domain, setDomain] = useState('');
  const [busy, setBusy] = useState(false);
  const { check, run, reset } = useDomainCheck(did);
  const binding = recoveryBinding(domain);
  const normalized = binding?.slice('dns:'.length) ?? null;

  useEffect(() => {
    let live = true;
    setStatus({ kind: 'loading' });
    void loadRecoveryStatus(name).then((value) => {
      if (!live) return;
      setStatus(value.status === 'unreachable' ? { kind: 'error' } : { kind: 'ready', value });
    });
    return () => { live = false; };
  }, [name, attempt]);

  const enroll = async (): Promise<void> => {
    if (normalized === null || busy) return;
    setBusy(true);
    try {
      const result = await enrollRecovery(normalized);
      if (result.ok) {
        haptic('success');
        pushToast(t('nameRecovery.enrolled', { domain: result.value.domain }), 'success');
        setStatus({ kind: 'ready', value: { status: 'enrolled', name, domain: result.value.domain } });
        setDomain('');
        reset();
      } else {
        haptic('error');
        pushToast(failureText(result.error), 'error');
      }
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (enrolledDomain: string): Promise<void> => {
    const confirmed = await confirmDialog({
      title: t('nameRecovery.revokeTitle'),
      message: t('nameRecovery.revokeBody', { domain: enrolledDomain }),
      confirmLabel: t('nameRecovery.revoke'),
      destructive: true,
    });
    if (!confirmed) return;
    setBusy(true);
    try {
      const result = await revokeRecovery();
      if (result.ok) {
        pushToast(t('nameRecovery.revoked'), 'success');
        setStatus({ kind: 'ready', value: { status: 'notEnrolled', name } });
      } else {
        haptic('error');
        pushToast(failureText(result.error), 'error');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <ThemedSurface variant="card" padded className="gap-3 rounded-card">
      <ThemedText variant="titleMedium">{t('nameRecovery.protectTitle', { name })}</ThemedText>
      {status.kind === 'loading' ? (
        <View className="flex-row items-center gap-2">
          <ActivityIndicator size="small" color={Colors.text3} />
          <ThemedText variant="bodySmall" tone="secondary">{t('nameRecovery.loading')}</ThemedText>
        </View>
      ) : status.kind === 'error' ? (
        <View className="gap-2">
          <ThemedText variant="bodySmall" tone="error">{t('nameRecovery.err.unreachable')}</ThemedText>
          <ThemedButton label={t('nameRecovery.retry')} variant="secondary" onPress={() => { setAttempt((n) => n + 1); }} />
        </View>
      ) : status.value.status === 'notFound' ? (
        <ThemedText variant="bodySmall" tone="secondary">{t('nameRecovery.notRegistered')}</ThemedText>
      ) : status.value.status === 'enrolled' ? (
        <View className="gap-3">
          <ThemedText variant="bodySmall" style={{ color: Colors.terminalGreen }}>
            ✓ {t('nameRecovery.enrolledOn', { domain: status.value.domain })}
          </ThemedText>
          <ThemedText variant="bodySmall" tone="secondary">{t('nameRecovery.enrolledWarning')}</ThemedText>
          <ThemedButton
            label={t('nameRecovery.revoke')}
            variant="destructive"
            loading={busy}
            onPress={() => { if (status.value.status === 'enrolled') void revoke(status.value.domain); }}
          />
        </View>
      ) : (
        <View className="gap-3">
          <ThemedText variant="bodySmall" tone="secondary">{t('nameRecovery.protectBody')}</ThemedText>
          <ThemedTextInput
            value={domain}
            kind="url"
            label={t('nameRecovery.domainLabel')}
            placeholder="example.com"
            showClear
            onChangeText={(value) => { setDomain(value); reset(); }}
            error={domain.trim() !== '' && normalized === null ? t('nameRecovery.domainInvalid') : null}
          />
          {normalized !== null ? (
            <>
              <ThemedText variant="bodySmall" tone="secondary">{t('nameRecovery.addTxt')}</ThemedText>
              <TxtRecord domain={normalized} did={did} />
              <CheckLine check={check} />
              <ThemedButton
                label={t('nameRecovery.check')}
                variant="secondary"
                loading={check?.kind === 'loading'}
                onPress={() => { void run(normalized); }}
              />
              <ThemedButton
                label={t('nameRecovery.enroll')}
                variant="primary"
                loading={busy}
                disabled={!(check?.kind === 'ready' && check.value.status === 'match')}
                onPress={() => { void enroll(); }}
              />
              <ThemedText variant="caption" tone="tertiary">{t('nameRecovery.enrollNote')}</ThemedText>
            </>
          ) : null}
        </View>
      )}
    </ThemedSurface>
  );
}

function RecoverSection({ did, currentName }: { readonly did: string; readonly currentName: string }): ReactNode {
  const { t } = useTranslation();
  const failureText = useFailureText();
  const [name, setName] = useState('');
  const [lookup, setLookup] = useState<Load<RecoveryStatus> | null>(null);
  const [busy, setBusy] = useState(false);
  const { check, run, reset } = useDomainCheck(did);
  const valid = validatePublicPageUsername(name).kind === 'valid';

  const find = async (): Promise<void> => {
    reset();
    setLookup({ kind: 'loading' });
    const status = await loadRecoveryStatus(name);
    setLookup(status.status === 'unreachable' ? { kind: 'error' } : { kind: 'ready', value: status });
  };

  const recover = async (domain: string): Promise<void> => {
    const confirmed = await confirmDialog({
      title: t('nameRecovery.recoverConfirmTitle', { name }),
      message: currentName === ''
        ? t('nameRecovery.recoverConfirmBody')
        : t('nameRecovery.recoverConfirmRelease', { current: currentName }),
      confirmLabel: t('nameRecovery.recover'),
    });
    if (!confirmed) return;
    setBusy(true);
    try {
      const result = await recoverName(name, domain, currentName);
      if (result.ok) {
        haptic('success');
        pushToast(t('nameRecovery.recovered', { name: result.value.name }), 'success');
        setName('');
        setLookup(null);
        reset();
      } else {
        haptic('error');
        pushToast(failureText(result.error), 'error');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <ThemedSurface variant="card" padded className="gap-3 rounded-card">
      <ThemedText variant="titleMedium">{t('nameRecovery.recoverTitle')}</ThemedText>
      <ThemedText variant="bodySmall" tone="secondary">{t('nameRecovery.recoverBody')}</ThemedText>
      <ThemedTextInput
        value={name}
        inlinePrefix="creds.id/"
        kind="handle"
        maxLength={30}
        placeholder="name"
        showClear
        onChangeText={(value) => { setName(normalizePublicPageUsernameInput(value)); setLookup(null); reset(); }}
      />
      <ThemedButton
        label={t('nameRecovery.lookUp')}
        variant="secondary"
        disabled={!valid || name === currentName}
        loading={lookup?.kind === 'loading'}
        onPress={() => { void find(); }}
      />
      {lookup === null || lookup.kind === 'loading' ? null : lookup.kind === 'error' ? (
        <ThemedText variant="bodySmall" tone="error">{t('nameRecovery.err.unreachable')}</ThemedText>
      ) : lookup.value.status === 'notFound' ? (
        <ThemedText variant="bodySmall" tone="secondary">{t('nameRecovery.lookupNotFound', { name })}</ThemedText>
      ) : lookup.value.status === 'notEnrolled' ? (
        <ThemedText variant="bodySmall" tone="error">{t('nameRecovery.lookupNotEnrolled', { name })}</ThemedText>
      ) : lookup.value.status === 'enrolled' ? (
        <View className="gap-3">
          <ThemedText variant="bodySmall" tone="secondary">
            {t('nameRecovery.lookupEnrolled', { name, domain: lookup.value.domain })}
          </ThemedText>
          <TxtRecord domain={lookup.value.domain} did={did} />
          <CheckLine check={check} />
          <ThemedButton
            label={t('nameRecovery.check')}
            variant="secondary"
            loading={check?.kind === 'loading'}
            onPress={() => { if (lookup.value.status === 'enrolled') void run(lookup.value.domain); }}
          />
          <ThemedButton
            label={t('nameRecovery.recover')}
            variant="primary"
            loading={busy}
            disabled={!(check?.kind === 'ready' && check.value.status === 'match')}
            onPress={() => { if (lookup.value.status === 'enrolled') void recover(lookup.value.domain); }}
          />
        </View>
      ) : null}
    </ThemedSurface>
  );
}

export function NameRecoveryScreen(): ReactNode {
  const { t } = useTranslation();
  const did = useProfileStore((s) => s.record?.did ?? null);
  const registered = usePreferences((p) => p.publicPageRegisteredUsername);

  if (did === null) {
    return (
      <ThemedSurface variant="card" padded className="rounded-card">
        <ThemedText variant="bodySmall" tone="secondary">{t('nameRecovery.noPage')}</ThemedText>
      </ThemedSurface>
    );
  }
  return (
    <View className="gap-4">
      {registered !== '' ? (
        <SettingsEnter index={0}>
          <ProtectSection name={registered} did={did} />
        </SettingsEnter>
      ) : null}
      <SettingsEnter index={1}>
        <RecoverSection did={did} currentName={registered} />
      </SettingsEnter>
    </View>
  );
}
