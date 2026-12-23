/**
 * A proof someone showed in person (handoff §14): each result, who showed it,
 * the source and the time. Nothing is drawn until the code is checked; an old
 * code, an unsigned one, or one this phone cannot check shows no result.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SHOWN_PROOF_URL, hexToNpub, parseShownProof, type ShownProofCode, type VerifiedShownProof } from '@solidarity/shared';

import { MarkerText } from '@/components/common/MarkerText';
import { PressableScale } from '@/components/common/PressableScale';
import { PassportHeader, PassportMessageScreen } from '@/components/passport/PassportScreens';
import { ProofGlyph } from '@/components/shownProof/ProofGlyph';
import { ThemedButton, ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { Radius } from '@/constants/radius';
import { useThemeColors } from '@/constants/useThemeColors';
import { haptic } from '@/feedback/haptics';
import { useTranslation } from '@/i18n';
import { safeBack } from '@/navigation/safeBack';
import { resolveProfileByNpub } from '@/nostr/resolveProfile';
import { linkDisplay } from '@/profile/linkPresentation';
import { shortNpub } from '@/scan/pageAddress';
import { resolveVerifiedPage } from '@/scan/verifiedPageResult';
import { confirmHolderPage, keptHolderPage } from '@/shownProof/holderPage';
import { shownResultLabels } from '@/shownProof/labels';
import { readShownProof, type ShownProofReadFailure } from '@/shownProof/readShownProof';

type Phase =
  | { readonly kind: 'checking' }
  | { readonly kind: 'shown'; readonly proof: VerifiedShownProof; readonly checkedAt: Date }
  | { readonly kind: 'refused'; readonly reason: ShownProofReadFailure };

export default function ShownProofScreen(): ReactNode {
  const { t } = useTranslation();
  // Only the part after `#show=` travels as a param: the router drops anything after a `#`.
  const { code } = useLocalSearchParams<{ code?: string }>();
  const parsed = useMemo(() => parseShownProof(`${SHOWN_PROOF_URL}#show=${code ?? ''}`), [code]);
  const close = () => { safeBack(); };
  const rescan = () => { router.replace('/scan'); };

  if (!parsed.ok) {
    return <PassportMessageScreen title={t('scan.couldNotRead')} primary={{ label: t('shownProof.scanAgain'), onPress: rescan }} onClose={close} />;
  }
  return <Checked code={parsed.value} onClose={close} onRescan={rescan} />;
}

function Checked({ code, onClose, onRescan }: { readonly code: ShownProofCode; readonly onClose: () => void; readonly onRescan: () => void }): ReactNode {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<Phase>({ kind: 'checking' });

  useEffect(() => {
    let live = true;
    setPhase({ kind: 'checking' });
    void readShownProof(code).then((result) => {
      if (!live) return;
      haptic(result.ok ? 'success' : 'warning');
      setPhase(result.ok ? { kind: 'shown', proof: result.value, checkedAt: new Date() } : { kind: 'refused', reason: result.error });
    });
    return () => { live = false; };
  }, [code, attempt]);

  if (phase.kind === 'checking') {
    return (
      <View className="flex-1 bg-pageBg" style={{ paddingTop: insets.top }}>
        <PassportHeader onClose={onClose} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <ActivityIndicator />
          <ThemedText variant="bodyMedium" tone="secondary">{t('shownProof.checking')}</ThemedText>
        </View>
      </View>
    );
  }
  if (phase.kind === 'refused') {
    const retry = phase.reason === 'unreachable' || phase.reason === 'noDeviceKey';
    const body = REFUSED_BODY[phase.reason];
    return (
      <PassportMessageScreen
        title={t(REFUSED_TITLE[phase.reason])}
        body={body === undefined ? undefined : t(body)}
        primary={retry ? { label: t('shownProof.retry'), onPress: () => { setAttempt((n) => n + 1); } } : { label: t('shownProof.scanAgain'), onPress: onRescan }}
        onClose={onClose}
      />
    );
  }
  return <Results proof={phase.proof} checkedAt={phase.checkedAt} onClose={onClose} />;
}

function Results({ proof, checkedAt, onClose }: { readonly proof: VerifiedShownProof; readonly checkedAt: Date; readonly onClose: () => void }): ReactNode {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const results = shownResultLabels(proof.claims, t, i18n.language);
  // The holder's name is their word until creds.id confirms it; until then the account's own id shows.
  const [page, setPage] = useState(() => keptHolderPage(proof.holderHex, proof.claimedPage));
  useEffect(() => {
    let live = true;
    void confirmHolderPage(proof.holderHex, proof.claimedPage).then((name) => { if (live && name !== null) setPage(name); });
    return () => { live = false; };
  }, [proof.holderHex, proof.claimedPage]);
  const npub = hexToNpub(proof.holderHex);
  const openPage = () => {
    if (!npub.ok) return;
    resolveVerifiedPage({ address: shortNpub(npub.value), scanned: true }, (onInterim) => resolveProfileByNpub(npub.value, { onInterim }));
  };
  return (
    <View className="flex-1 bg-pageBg" style={{ paddingTop: insets.top, paddingBottom: insets.bottom + 10 }}>
      <PassportHeader onClose={onClose} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: 28, gap: 24 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: 20 }}>
          {results.map((result) => (
            <View key={result.kind} style={{ width: '33.3%', minWidth: 104, alignItems: 'center', gap: 10 }}>
              <View style={{ width: 88, height: 88, borderRadius: Radius.pill, borderWidth: 2, borderColor: c.text1, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 72, height: 72, borderRadius: Radius.pill, backgroundColor: Colors.markerBlue, alignItems: 'center', justifyContent: 'center' }}>
                  <ProofGlyph kind={result.kind} size={28} color={Colors.markerInk} />
                </View>
              </View>
              <ThemedText variant="titleMedium" numberOfLines={2} style={{ textAlign: 'center' }}>{result.label}</ThemedText>
            </View>
          ))}
        </View>
        <View style={{ alignItems: 'center' }}>
          <MarkerText marker={proof.verified ? Colors.markerPink : Colors.markerButter} variant="titleMedium">
            {t(proof.verified ? 'shownProof.verified' : 'shownProof.chipUnverified')}
          </MarkerText>
        </View>
        <View style={{ flex: 1 }} />
        <View style={{ borderTopWidth: 1, borderTopColor: c.divider }}>
          <PressableScale onPress={openPage} accessibilityRole="button" accessibilityLabel={t('shownProof.shownBy')}>
            <Row label={t('shownProof.shownBy')} value={page !== null ? linkDisplay('', `https://creds.id/${page}`).text : npub.ok ? shortNpub(npub.value) : ''} line={c.divider} />
          </PressableScale>
          <Row label={t('shownProof.source')} value={t(proof.verified ? 'shownProof.source.chip' : 'shownProof.source.unverified')} line={c.divider} />
          <Row label={t('shownProof.checkedAt')} value={stamp(checkedAt)} line={c.divider} />
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: 20, paddingTop: 12 }}>
        <ThemedButton label={t('common.done')} size="lg" fullWidth onPress={onClose} />
      </View>
    </View>
  );
}

function Row({ label, value, line }: { readonly label: string; readonly value: string; readonly line: string }): ReactNode {
  return (
    <View style={{ minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 16, borderBottomWidth: 1, borderBottomColor: line }}>
      <ThemedText variant="bodyLarge" tone="secondary">{label}</ThemedText>
      <ThemedText variant="bodyLarge" numberOfLines={1} style={{ flex: 1, textAlign: 'right' }}>{value}</ThemedText>
    </View>
  );
}

function stamp(at: Date): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${at.getFullYear()}.${two(at.getMonth() + 1)}.${two(at.getDate())} ${two(at.getHours())}:${two(at.getMinutes())}`;
}

const REFUSED_TITLE: Readonly<Record<ShownProofReadFailure, string>> = {
  expired: 'shownProof.expired',
  notCurrent: 'shownProof.expired',
  malformed: 'scan.couldNotRead',
  unsigned: 'shownProof.refused',
  deviceRejected: 'shownProof.refused',
  noDeviceKey: 'shownProof.refused',
  unreachable: 'shownProof.needsConnection',
};

const REFUSED_BODY: Readonly<Partial<Record<ShownProofReadFailure, string>>> = {
  notCurrent: 'shownProof.clockBody',
  unsigned: 'shownProof.refusedBody',
  deviceRejected: 'shownProof.refusedBody',
  noDeviceKey: 'shownProof.noDeviceKeyBody',
  unreachable: 'shownProof.needsConnectionBody',
};
