/**
 * A website asks one question (handoff §16, docs/ref/19 A): over 18, a
 * nationality, or human. The visitor sees the site, the question, what goes
 * and what does not, and approves with Face ID or declines. Only yes / no /
 * declined leaves the phone; the site's own tab opens itself.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { parseSiteRequest, SITE_REQUEST_URL, type SiteRequest } from '@solidarity/shared';

import { PassportHeader, PassportMessageScreen } from '@/components/passport/PassportScreens';
import { MarkerText } from '@/components/common/MarkerText';
import { ThemedButton, ThemedText } from '@/components/themed';
import { useThemeColors } from '@/constants/useThemeColors';
import { haptic } from '@/feedback/haptics';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import { countryName } from '@/i18n/countryName';
import { safeBack } from '@/navigation/safeBack';
import { useMarker } from '@/page/marker';
import { sendSiteAnswer, siteAnswerFor, type SiteSendFailure } from '@/siteVerify/answerSiteRequest';

type Phase = { readonly kind: 'review' } | { readonly kind: 'sending'; readonly decision: 'approve' | 'decline' } | { readonly kind: 'sent'; readonly declined: boolean };

export default function SiteVerifyScreen(): ReactNode {
  const { t } = useTranslation();
  // Only the `req` value travels as a param: the router drops anything after a `#`.
  const { req } = useLocalSearchParams<{ req?: string }>();
  const parsed = useMemo(() => parseSiteRequest(`${SITE_REQUEST_URL}#req=${req ?? ''}`, Math.floor(Date.now() / 1000)), [req]);
  const close = () => { safeBack(); };

  if (!parsed.ok) {
    return (
      <PassportMessageScreen
        title={t(parsed.error === 'expired' ? 'siteVerify.expired' : 'siteVerify.unreadable')}
        body={t('siteVerify.tryAgainOnSite')}
        primary={{ label: t('common.done'), onPress: close }}
        onClose={close}
      />
    );
  }
  return <Review request={parsed.value} onClose={close} />;
}

function Review({ request, onClose }: { readonly request: SiteRequest; readonly onClose: () => void }): ReactNode {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const marker = useMarker();
  const [phase, setPhase] = useState<Phase>({ kind: 'review' });
  const state = siteAnswerFor(request, Math.floor(Date.now() / 1000));
  const host = request.origin.replace(/^https?:\/\//u, '');
  const question = questionLabel(request, t, i18n.language);

  const send = (decision: 'approve' | 'decline') => {
    setPhase({ kind: 'sending', decision });
    void sendSiteAnswer(request, decision).then((result) => {
      if (result.ok) {
        haptic('success');
        setPhase({ kind: 'sent', declined: result.value.answer === 'declined' });
        return;
      }
      setPhase({ kind: 'review' });
      if (result.error !== 'faceIdDenied') pushToast(t(FAILURE[result.error]), 'error');
    });
  };

  if (phase.kind === 'sent') {
    return (
      <PassportMessageScreen
        title={t(phase.declined ? 'siteVerify.declinedTitle' : 'siteVerify.sentTitle')}
        body={t('siteVerify.backTo', { host })}
        primary={{ label: t('common.done'), onPress: onClose }}
        onClose={onClose}
      />
    );
  }
  if (state.kind === 'noPassport' || state.kind === 'needsRescan') {
    return (
      <PassportMessageScreen
        title={t(state.kind === 'noPassport' ? 'siteVerify.noPassport' : 'siteVerify.rescan')}
        body={t('siteVerify.asks', { host, question })}
        primary={{ label: t(state.kind === 'noPassport' ? 'siteVerify.scanPassport' : 'passportHub.rescan'), onPress: () => { router.push('/passport'); } }}
        secondary={{ label: t('siteVerify.decline'), onPress: () => { send('decline'); } }}
        onClose={onClose}
      />
    );
  }

  const sending = phase.kind === 'sending';
  return (
    <View className="flex-1 bg-pageBg" style={{ paddingTop: insets.top, paddingBottom: insets.bottom + 10 }}>
      <PassportHeader onClose={onClose} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 12, gap: 28 }}>
        <View style={{ gap: 10 }}>
          <View style={{ alignSelf: 'flex-start' }}>
            <MarkerText marker={marker} variant="headlineMedium">{host}</MarkerText>
          </View>
          <ThemedText variant="titleLarge" accessibilityRole="header">{question}</ThemedText>
        </View>
        <Facts title={t('siteVerify.gives')} rows={[t('siteVerify.givesAnswer', { answer: t(state.answer === 'yes' ? 'siteVerify.yes' : 'siteVerify.no') })]} line={c.divider} />
        <Facts title={t('siteVerify.notGiven')} rows={[t('siteVerify.notName'), t('siteVerify.notBirth'), t('siteVerify.notNumber'), t('siteVerify.notAccount')]} line={c.divider} />
        <ThemedText variant="bodySmall" tone="secondary">{t('siteVerify.signedByPhone')}</ThemedText>
      </ScrollView>
      <View style={{ paddingHorizontal: 24, paddingTop: 12, gap: 10 }}>
        <ThemedButton
          label={t('siteVerify.approve')}
          size="lg"
          fullWidth
          loading={sending && phase.decision === 'approve'}
          disabled={sending}
          onPress={() => { send('approve'); }}
        />
        <ThemedButton label={t('siteVerify.decline')} variant="secondary" size="lg" fullWidth disabled={sending} onPress={() => { send('decline'); }} />
      </View>
    </View>
  );
}

function Facts({ title, rows, line }: { readonly title: string; readonly rows: readonly string[]; readonly line: string }): ReactNode {
  return (
    <View style={{ gap: 6 }}>
      <ThemedText variant="label" tone="secondary">{title}</ThemedText>
      <View style={{ borderTopWidth: 1, borderTopColor: line }}>
        {rows.map((row) => (
          <View key={row} style={{ minHeight: 48, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: line }}>
            <ThemedText variant="bodyLarge">{row}</ThemedText>
          </View>
        ))}
      </View>
    </View>
  );
}

function questionLabel(request: SiteRequest, t: (key: string, options?: Record<string, string>) => string, language: string): string {
  if (request.q === 'over18') return t('siteVerify.q.over18');
  if (request.q === 'human') return t('siteVerify.q.human');
  return t('siteVerify.q.nationality', { country: countryName(request.q.slice('nationality:'.length), language) });
}

const FAILURE: Readonly<Record<Exclude<SiteSendFailure, 'faceIdDenied'>, string>> = {
  expired: 'siteVerify.expired',
  deviceSignFailed: 'siteVerify.signFailed',
  notAnswerable: 'siteVerify.rescan',
  relays: 'siteVerify.sendFailed',
};
