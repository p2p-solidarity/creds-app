/**
 * The Page tab: the finished Page, full screen, as visitors see it. Editing has
 * its own screen (`/me/page`). A Page with nothing on it is one full scene with
 * two ways to start.
 */
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { useNetworkState } from 'expo-network';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MarkerText } from '@/components/common/MarkerText';
import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { ThemedButton, ThemedText } from '@/components/themed';
import { Colors } from '@/constants/Colors';
import { TAB_BAR, TAB_BAR_CLEARANCE } from '@/constants/layout';
import { Radius } from '@/constants/radius';
import { haptic } from '@/feedback/haptics';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import { useTabSurface } from '@/navigation/tabSurface';
import { useStatusBarStyle } from '@/navigation/useStatusBarStyle';
import { useMarker } from '@/page/marker';
import { usePageDesignStore } from '@/page/pageDesignStore';
import { ownProofValue, usePassportSummary, type PassportProofKind } from '@/passport/usePassportSummary';
import { usePreferences } from '@/settings/preferences';
import { startLinkCheck } from '@/socialProof/checkJobs';
import type { ProfileLink } from '@solidarity/shared';

import { LinkVerificationSheet, useOpenLink } from './LinkSheet';
import { displayProfileShareUrl, pageAddressCopyUrl, pageAddressLine } from './meProfileModel';
import { OwnAvatar } from './OwnAvatar';
import { PageAddSheet } from './PageAddSheet';
import { PageHeaderAction } from './PageHeaderAction';
import { PageGround } from './PageLivePreview';
import { PageSectionHeading, PageThemeProvider, linkRowText, pageFontStyle, pageStatusBarStyle, pageThemeOf, usePageTheme } from './PageParts';
import { PageStateLine, type PageState } from './PageStateLine';
import { PageView } from './PageView';
import { ProfileShareSurface } from './ProfileShareSurface';
import { useRefreshBindingCaches } from './ProfileBadgeChips';
import { useLapsedCheck } from './useLapsedCheck';
import { useLinkVerification, type LinkVerification } from './useLinkVerification';
import type { OwnPage } from './useOwnPage';
import { usePagePublish } from './usePagePublish';
import { useProfileShareSelection } from './useProfileShareSelection';

export function PageHome({ page, addressLive }: { readonly page: OwnPage; readonly addressLive: boolean }): ReactNode {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const design = usePageDesignStore((state) => state.design);
  useStatusBarStyle(pageStatusBarStyle(design.appearance));
  const verification = useLinkVerification(page.record, page.jws);
  const openLink = useOpenLink();
  const [detail, setDetail] = useState<{ readonly link: ProfileLink; readonly verification: LinkVerification } | null>(null);
  useRefreshBindingCaches(page.record, page.publicRecord, addressLive);

  const selection = useProfileShareSelection(page.shareRecord, page.shareJws, addressLive, 0, page.publicPage);
  const address = selection.kind === 'ready' ? selection.selected : null;
  const displayAddress = address === null ? null : displayProfileShareUrl(address);
  const state = usePageHomeState(page, addressLive, displayAddress, verification.of, verification.targetFor);
  const chosenName = usePreferences((s) => s.publicPageUsername);
  const addressLine = pageAddressLine(chosenName, address);
  const copyUrl = pageAddressCopyUrl(
    chosenName,
    selection.kind === 'ready' ? selection.selected.url : null,
    selection.kind === 'unpublished' ? selection.offline.url : null,
  );

  const edit = () => { router.push('/me/page'); };
  // Nothing at all to show, card-only links included: those need the editor.
  const empty = page.record.links.length === 0 && design.blocks.every((block) => block.type === 'links');
  const onDark = pageThemeOf(design.appearance).onDark;
  // The Page keeps its owner's palette in either app theme; the edit button
  // and the tab bar over it follow the palette. The empty scene is daylight.
  const surface = empty || !onDark ? 'light' : 'dark';
  useTabSurface('me/index', surface);
  if (empty) {
    return <EmptyPage name={page.record.displayName} avatar={page.record.avatar} address={addressLine} onEdit={edit} />;
  }

  return (
    <PageThemeProvider appearance={design.appearance}>
      <PageGround appearance={design.appearance} fill>
        <ScrollView contentContainerStyle={{ paddingBottom: TAB_BAR_CLEARANCE + (state === null ? 0 : 60) }} indicatorStyle={onDark ? 'white' : 'black'}>
          <PageView
            record={page.publicRecord}
            blocks={design.blocks}
            appearance={design.appearance}
            address={addressLine}
            avatar={<OwnAvatar avatar={page.record.avatar} displayName={page.record.displayName} size={92} square={design.appearance.avatarShape === 'square'} />}
            addressActions={addressLine === null || copyUrl === null ? null : (
              <AddressActions url={copyUrl} page={page} addressLive={addressLive} />
            )}
            isVerified={(link) => verification.of(link)?.state === 'verified'}
            onPressLink={(link) => {
              const result = verification.of(link);
              if (result?.state === 'verified') setDetail({ link, verification: result });
              else openLink(link);
            }}>
            <OwnProofs />
          </PageView>
        </ScrollView>
        <View style={{ position: 'absolute', top: insets.top + 8, right: 16 }}>
          <PageHeaderAction icon="pencil" label={t('mePage.edit')} text scheme={surface} onPress={edit} />
        </View>
        {state !== null ? (
          <View style={{ position: 'absolute', left: 20, right: 20, bottom: Math.max(TAB_BAR.bottom, insets.bottom - 12) + TAB_BAR.height + 14, alignItems: 'center' }}>
            <View style={{ width: '100%', maxWidth: TAB_BAR.width }}>
              <PageStateLine state={state} floating />
            </View>
          </View>
        ) : null}
        <LinkVerificationSheet shown={detail} onClose={() => { setDetail(null); }} />
      </PageGround>
    </PageThemeProvider>
  );
}

/** The most serious thing first; one line at a time. */
function usePageHomeState(
  page: OwnPage,
  addressLive: boolean,
  address: string | null,
  stateOf: (link: ProfileLink) => LinkVerification | null,
  targetFor: ReturnType<typeof useLinkVerification>['targetFor'],
): PageState | null {
  const { t } = useTranslation();
  const publish = usePagePublish(address);
  const network = useNetworkState();
  const lapsed = useLapsedCheck(page.record, addressLive);
  const edit = { label: t('pageState.open'), onPress: () => { router.push('/me/page'); } };

  if (publish.cardState.kind === 'blocked' && publish.showCard) return { tone: 'fix', text: publish.cardState.problem, action: { ...edit, label: t('pageState.fix') } };
  if (lapsed !== null) return lapsed;
  const stale = page.record.links.find((link) => stateOf(link)?.state === 'needsRecheck');
  if (stale !== undefined) {
    const target = targetFor(stale);
    return {
      tone: 'fix',
      text: t('pageState.lapsed', { names: linkRowText(stale).title }),
      ...(target === null ? {} : { action: { label: t('pageState.verifyAgain'), onPress: () => { void startLinkCheck(target); } } }),
    };
  }
  if (network.isConnected === false) return { tone: 'unfinished', text: t('pageState.offline') };
  if (publish.needsPublish) return { tone: 'unfinished', text: t(addressLive ? 'pageState.unpublishedChanges' : 'present.unpublished'), action: edit };
  return null;
}

function AddressActions({ url, page, addressLive }: { readonly url: string; readonly page: OwnPage; readonly addressLive: boolean }): ReactNode {
  const { t } = useTranslation();
  const theme = usePageTheme();
  return (
    <>
      <PressableScale
        haptic={false}
        onPress={() => {
          void Clipboard.setStringAsync(url)
            .then(() => {
              haptic('success');
              pushToast(t('meHome.pageUrlCopied'), 'success');
            })
            .catch(() => { pushToast(t('meHome.pageUrlCopyFailed'), 'error'); });
        }}
        accessibilityRole="button"
        accessibilityLabel={t('present.copyLink')}
        style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
        <SfIcon name="doc.on.doc" size={17} color={theme.ink} fixedColor />
      </PressableScale>
      <ProfileShareSurface
        record={page.shareRecord}
        jws={page.shareJws}
        publicPage={page.publicPage}
        nostrShortUrlReady={addressLive}
        trigger={(open) => (
          <PressableScale
            haptic="tap"
            onPress={open}
            accessibilityRole="button"
            accessibilityLabel={t('mePage.share')}
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <SfIcon name="square.and.arrow.up" size={17} color={theme.ink} fixedColor />
          </PressableScale>
        )}
      />
    </>
  );
}

/** The owner's passport proofs with what the chip said. Owner only: visitors
 *  get one when the owner shows or approves it. */
function OwnProofs(): ReactNode {
  const { t, i18n } = useTranslation();
  const theme = usePageTheme();
  const passport = usePassportSummary();
  if (passport.kind !== 'saved' || !passport.verified || passport.proofs.length === 0) return null;
  const rows = passport.proofs.map((kind) => ({
    kind,
    label: t(`proofKind.${kind}`),
    value: ownProofValue(kind, passport.details, t, i18n.language),
  }));
  return (
    <PressableScale
      haptic="tap"
      onPress={() => { router.push('/settings/passport'); }}
      accessibilityRole="button"
      accessibilityLabel={`${t('mePage.attestations')}, ${rows.map(({ label, value }) => (value === undefined ? label : `${label} ${value}`)).join(', ')}. ${t('mePage.ownProofsNote')}`}
      style={{ gap: 10 }}>
      <PageSectionHeading title={t('mePage.attestations')} note={t('mePage.onRequest')} />
      <View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: theme.line, paddingVertical: 8 }}>
        {rows.map(({ kind, label, value }) => (
          <View key={kind} className="flex-row items-center" style={{ minHeight: 52, gap: 12 }}>
            <View style={{ width: 36, height: 36, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.marker }}>
              <ProofGlyph kind={kind} />
            </View>
            <ThemedText variant="bodyMedium" style={{ color: theme.ink, ...pageFontStyle(theme) }}>{label}</ThemedText>
            {value === undefined ? null : (
              <ThemedText variant="bodyMedium" style={{ flex: 1, textAlign: 'right', color: theme.ink, ...pageFontStyle(theme) }}>{value}</ThemedText>
            )}
          </View>
        ))}
      </View>
      <ThemedText variant="caption" style={{ color: theme.subtle }}>{t('mePage.ownProofsNote')}</ThemedText>
    </PressableScale>
  );
}

function ProofGlyph({ kind }: { readonly kind: PassportProofKind }): ReactNode {
  if (kind === 'human') return <SfIcon name="person" size={20} color={Colors.markerInk} fixedColor />;
  if (kind === 'nationality') return <SfIcon name="globe" size={20} color={Colors.markerInk} fixedColor />;
  return <ThemedText variant="titleMedium" style={{ fontSize: 15, color: Colors.markerInk }}>{kind === 'age' ? '18' : 'Aa'}</ThemedText>;
}

function EmptyPage({
  name,
  avatar,
  address,
  onEdit,
}: {
  readonly name: string;
  readonly avatar: string | null;
  readonly address: string | null;
  readonly onEdit: () => void;
}): ReactNode {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  useStatusBarStyle('dark');
  const marker = useMarker();
  const [adding, setAdding] = useState(false);
  const importLinks = () => { router.push({ pathname: '/me/edit', params: { importLinks: '1' } }); };
  return (
    // The scene is a daylight drawing, so this screen stays light in dark mode.
    <View style={{ flex: 1, backgroundColor: Colors.sceneGround }}>
      <Image
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        source={require('../../../assets/illustrations/scene-terrace.jpg') as number}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '62%' }}
        contentFit="cover"
        contentPosition="bottom"
        accessible={false}
      />
      <Image
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        source={require('../../../assets/illustrations/traveller.png') as number}
        style={{ position: 'absolute', alignSelf: 'center', bottom: 84, width: 142, height: 142 }}
        contentFit="contain"
        accessible={false}
      />
      <View className="flex-row justify-end" style={{ paddingTop: insets.top + 8, paddingHorizontal: 16 }}>
        <PageHeaderAction icon="pencil" label={t('mePage.edit')} text scheme="light" onPress={onEdit} />
      </View>
      <View style={{ width: '100%', maxWidth: 480, alignSelf: 'center', padding: 20, gap: 30 }}>
        <View className="flex-row items-center" style={{ gap: 16 }}>
          <OwnAvatar avatar={avatar} displayName={name} size={92} />
          <View style={{ flex: 1, gap: 6 }}>
            <MarkerText marker={marker} variant="headlineLarge" header style={{ fontSize: 30 }}>
              {name.trim().length > 0 ? name : t('mePage.unnamed')}
            </MarkerText>
            {address !== null ? (
              <ThemedText variant="bodySmall" numberOfLines={1} ellipsizeMode="middle" style={{ fontSize: 14, color: Colors.markerInk }}>{address}</ThemedText>
            ) : null}
          </View>
        </View>
        <View style={{ gap: 10 }}>
          <ThemedButton label={t('mePage.addLink')} size="lg" arrow fullWidth scheme="light" onPress={() => { setAdding(true); }} />
          <ThemedButton label={t('mePage.importLinktree')} variant="secondary" size="lg" fullWidth scheme="light" onPress={importLinks} />
        </View>
      </View>
      <PageAddSheet
        visible={adding}
        onClose={() => { setAdding(false); }}
        onImportLinks={importLinks}
        onAddProof={() => { router.push('/passport'); }}
      />
    </View>
  );
}
