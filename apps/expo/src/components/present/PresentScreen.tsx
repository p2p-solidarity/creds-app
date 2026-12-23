/**
 * Present tab (HANDOFF 2026-12 §13): one QR on one background. The QR is the
 * Page itself, in one of two forms:
 *
 *   online   the claimed name (`creds.id/name`), else a verified handle or the
 *            nostr short URL — always the latest Page.
 *   offline  the signed fragment URL — works with no network on either side,
 *            but only carries the name, the links and the did. It switches on
 *            by itself without a connection or before the first publish.
 */
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useNetworkState } from 'expo-network';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Platform, Share, useWindowDimensions, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ProfileRecord, ShownClaims, ShownProofKind } from '@solidarity/shared';

import { generateQrPng } from '@/cards/qrCodeManager';
import { MeProfileGate } from '@/components/me/MeProfileGate';
import {
  displayProfileShareUrl,
  profileShareQrUrl,
  publicNameUrl,
  type ProfileShareUrlCandidate,
  type PublicPageShareSource,
} from '@/components/me/meProfileModel';
import { OwnAvatar } from '@/components/me/OwnAvatar';
import { PageGround } from '@/components/me/PageLivePreview';
import { COVER_ART } from '@/components/me/PageParts';
import { paletteFor } from '@/components/me/pagePreviewTheme';
import { PageHeaderAction } from '@/components/me/PageHeaderAction';
import { useProfileShareSelection } from '@/components/me/useProfileShareSelection';
import { SfIcon } from '@/components/icons/SfIcon';
import { CardFaceBackground, finishPalette } from '@/components/present/cardFinish';
import { PresentMoreSheet } from '@/components/present/PresentMoreSheet';
import { ProofRow } from '@/components/shownProof/ProofRow';
import { ON_DARK, ON_LIGHT, ThemedButton, ThemedText } from '@/components/themed';
import { Colors, type ThemeScheme } from '@/constants/Colors';
import { TAB_BAR_CLEARANCE } from '@/constants/layout';
import { Radius } from '@/constants/radius';
import { haptic } from '@/feedback/haptics';
import { DURATION, zoomFadeIn } from '@/feedback/motion';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import { surfaceSchemeForInk, useTabSurface } from '@/navigation/tabSurface';
import { useStatusBarStyle } from '@/navigation/useStatusBarStyle';
import { validatePublicPageUsername } from '@/onboarding/publicPageUsername';
import { isAdultAt, readPassportPrivateClaims, type PassportPrivateClaims } from '@/passport/privateClaims';
import { useMarker } from '@/page/marker';
import type { PageAppearance } from '@/page/pageDesign';
import { usePageDesignStore } from '@/page/pageDesignStore';
import { capabilities } from '@/platform/distribution';
import type { PresentBackground } from '@/present/presentModel';
import { linkDisplay } from '@/profile/linkPresentation';
import { useProfileStore } from '@/profile/store';
import { usePageAddressLive } from '@/profile/usePageAddressLive';
import { usePreferences } from '@/settings/preferences';
import { shownResultLabels } from '@/shownProof/labels';
import { shownProofsAvailable, unlockShownProofs } from '@/shownProof/showProof';
import { SHOWN_PROOF_SHOW_SECONDS, useShownProofCode, type ShownProofCodeState } from '@/shownProof/useShownProofCode';

export function PresentScreen(): ReactNode {
  const insets = useSafeAreaInsets();
  const record = useProfileStore((state) => state.record);
  const status = useProfileStore((state) => state.status);
  const shared = useProfileStore((state) => state.shared);
  const jws = useProfileStore((state) => state.jws);
  const published = useProfileStore((state) => state.published);
  const shareRecord = shared?.record ?? record;
  const shareJws = shared?.jws ?? jws;
  const nostrShortUrlReady = usePageAddressLive();

  if (status !== 'ready' || !shareRecord || !shareJws) {
    return (
      <View className="flex-1 bg-pageBg" style={{ paddingTop: insets.top }}>
        <MeProfileGate
          onCreatePage={() => { router.push('/me/edit'); }}
          onSetUpIdentity={() => { router.push('/onboarding?replay=1'); }}
        />
      </View>
    );
  }
  return (
    <PresentPage
      ownerName={record?.displayName.trim() ?? ''}
      avatar={record?.avatar ?? null}
      shareRecord={shareRecord}
      shareJws={shareJws}
      publicPage={published ? { record: published.record, jws: published.jws } : null}
      nostrShortUrlReady={nostrShortUrlReady}
    />
  );
}

function PresentPage({
  ownerName,
  avatar,
  shareRecord,
  shareJws,
  publicPage,
  nostrShortUrlReady,
}: {
  readonly ownerName: string;
  readonly avatar: string | null;
  readonly shareRecord: ProfileRecord;
  readonly shareJws: string;
  readonly publicPage: PublicPageShareSource | null;
  readonly nostrShortUrlReady: boolean;
}): ReactNode {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const appearance = usePageDesignStore((state) => state.design.appearance);
  const savedBackground = usePreferences((state) => state.presentBackground ?? 'plain');
  // A Page whose cover went back to colour only has no cover to show.
  const background = savedBackground === 'cover' && appearance.cover === undefined ? 'plain' : savedBackground;
  // Metal and the night sky are dark in either app theme; the floating chrome
  // (header buttons, the button below, the tab bar) is drawn for that. On a
  // cover the top follows the illustration and the bottom the Page's palette.
  const { ink, groundInk, surface, groundSurface } = backgroundLook(background, appearance);
  // On a cover the status bar follows the illustration: a light one is faded
  // into the Page's ground under the bar, a dark one keeps its own sky.
  useStatusBarStyle(surface === 'dark' ? 'light' : 'dark');
  useTabSurface('verify/index', groundSurface);
  const [moreOpen, setMoreOpen] = useState(false);
  const [offlineChosen, setOfflineChosen] = useState(false);
  const deviceOffline = useDeviceOffline();
  const registeredName = useRegisteredName();
  const developerMode = usePreferences((state) => state.developerMode);

  // Proofs from the saved passport (handoff §14). Leaving the tab goes back to
  // the Page, so nothing is signed out of sight and coming back asks again.
  const passport = useSavedPassportClaims();
  const [chosen, setChosen] = useState<readonly ShownProofKind[]>([]);
  const focused = useIsFocused();
  useEffect(() => { if (!focused) setChosen([]); }, [focused]);
  const available = passport === null ? NO_PROOFS : shownProofsAvailable(passport, Math.floor(Date.now() / 1000));
  const proof = useShownProofCode(chosen, developerMode);
  const showingProof = chosen.length > 0 && passport !== null;
  const toggleProof = (kind: ShownProofKind) => {
    if (!available.has(kind)) {
      pushToast(t('shownProof.rescan'), 'warning');
      return;
    }
    if (chosen.includes(kind)) {
      setChosen(chosen.filter((k) => k !== kind));
      return;
    }
    if (chosen.length > 0) {
      setChosen([...chosen, kind]);
      return;
    }
    void unlockShownProofs().then((unlocked) => { if (unlocked) setChosen([kind]); });
  };
  const results = showingProof ? shownResultLabels(pickedClaims(passport, chosen), t, i18n.language) : [];

  const selection = useProfileShareSelection(shareRecord, shareJws, nostrShortUrlReady, 0, publicPage);
  const candidates = selection.kind === 'error' ? [] : selection.candidates;
  const online = onlineCandidate(candidates);
  const offline = candidates.find((candidate) => candidate.kind === 'offline') ?? null;
  const onlineAvailable = online !== null && !deviceOffline;
  const showOnline = onlineAvailable && !offlineChosen;
  const active = showOnline ? online : offline;

  // A name this phone registered is the address even while its binding waits
  // to publish: the screen never prints an npub over it.
  const address =
    online?.kind === 'username'
      ? displayProfileShareUrl(online)
      : registeredName !== null
        ? linkDisplay('', publicNameUrl(registeredName)).text
        : online
          ? displayProfileShareUrl(online)
          : null;
  const line = online === null
    ? t('present.unpublished')
    : showOnline || address === null ? address ?? '' : `${address} · ${t('present.mode.offline')}`;
  const finishName = registeredName !== null && online?.kind !== 'username';

  const copyLink = () => {
    if (active === null) return;
    void Clipboard.setStringAsync(active.url)
      .then(() => {
        haptic('success');
        pushToast(t('meShare.copied'), 'success');
      })
      .catch(() => { pushToast(t('meShare.copyError'), 'error'); });
  };
  const share = () => {
    if (active === null) return;
    const content = Platform.OS === 'ios' ? { url: active.url } : { message: active.url };
    void Share.share({ title: t('meShare.title'), ...content }).catch(() => {
      haptic('error');
      pushToast(t('meShare.shareError'), 'error');
    });
  };

  // Header row, name block, button and tab bar all stay on screen on a small phone.
  const room = height - insets.top - TAB_BAR_CLEARANCE - 260 - (passport === null ? 0 : PROOF_ROW_HEIGHT);
  const onCover = background === 'cover';
  // On a cover the code sits lower so the art shows between the header and the
  // code; a short phone gives up some of that band before it shrinks the code.
  const contentTop = onCover ? Math.min(COVER_BAND, Math.max(COVER_BAND_MIN, room - 220)) : CONTENT_TOP;
  const plate = Math.min(326, width - 64, room - (contentTop - CONTENT_TOP));
  // The art ends behind the top part of the code, so the code covers its lower edge.
  const underCode = Math.round(plate * 0.4);
  const coverHeight = insets.top + HEADER_TOP + HEADER_HEIGHT + contentTop + underCode;
  // The name, or what the picked proofs say: above the code, under it on a cover.
  const nameBlock = showingProof ? (
    <View style={{ alignItems: 'center', gap: 2 }}>
      <ThemedText
        variant="headlineLarge"
        accessibilityRole="header"
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{ color: ink, fontSize: 30, lineHeight: 40, textAlign: 'center' }}>
        {results.map((r) => r.label).join(' · ')}
      </ThemedText>
      <ThemedText variant="bodyMedium" numberOfLines={1} style={{ color: ink }}>
        {results.length > 1 ? t('shownProof.count', { count: results.length }) : ' '}
      </ThemedText>
    </View>
  ) : (
    <View style={{ alignItems: 'center', gap: 2 }}>
      <ThemedText
        variant="headlineLarge"
        accessibilityRole="header"
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{ color: ink, fontSize: 30, lineHeight: 40, textAlign: 'center' }}>
        {ownerName.length > 0 ? ownerName : t('mePage.unnamed')}
      </ThemedText>
      <ThemedText variant="bodyMedium" numberOfLines={1} ellipsizeMode="middle" style={{ color: ink }}>{line}</ThemedText>
    </View>
  );

  return (
    <PresentGround background={background} coverHeight={coverHeight} fadeHeight={underCode} statusBarHeight={insets.top}>
      <View className="flex-row" style={{ paddingTop: insets.top + HEADER_TOP, paddingHorizontal: 16, gap: 8 }}>
        <PageHeaderAction icon="ellipsis" label={t('present.more')} scheme={surface} onPress={() => { setMoreOpen(true); }} />
        {showingProof ? null : <PageHeaderAction icon="square.and.arrow.up" label={t('mePage.share')} scheme={surface} onPress={share} />}
        <View style={{ flex: 1 }} />
        {capabilities.qrScanner ? (
          <PageHeaderAction icon="qrcode.viewfinder" label={t('present.scan')} text scheme={surface} onPress={() => { router.push('/scan'); }} />
        ) : null}
      </View>

      <View style={{ flex: 1, alignItems: 'center', paddingTop: contentTop, gap: onCover ? 24 : 20, paddingHorizontal: 20 }}>
        {onCover ? null : nameBlock}
        {showingProof ? (
          <ProofCode state={proof.state} remaining={proof.remaining} size={plate} ink={groundInk} />
        ) : (
          <QrPlate
            key={showOnline ? 'online' : 'offline'}
            value={active === null ? null : profileShareQrUrl(active)}
            size={plate}
            avatar={showOnline ? { url: avatar, name: ownerName } : null}
          />
        )}
        {/* On a cover the name sits on the ground under the code, never on the art. */}
        {onCover ? nameBlock : null}
      </View>

      {!showingProof && (online === null || finishName) ? (
        <View style={{ width: '100%', maxWidth: 366, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: passport === null ? TAB_BAR_CLEARANCE - 6 : 12 }}>
          <ThemedButton
            label={t(finishName ? 'present.finishName' : 'present.publishPage')}
            size="lg"
            arrow
            fullWidth
            scheme={groundSurface}
            onPress={() => { router.push(finishName ? '/settings/username' : '/me/page'); }}
          />
        </View>
      ) : null}

      {passport === null ? null : (
        <View style={{ paddingBottom: TAB_BAR_CLEARANCE - 6 }}>
          <ProofRow
            avatar={avatar}
            ownerName={ownerName}
            chosen={showingProof ? chosen : []}
            available={available}
            ink={groundInk}
            onPage={() => { setChosen([]); }}
            onToggle={toggleProof}
          />
        </View>
      )}

      <PresentMoreSheet
        visible={moreOpen}
        onClose={() => { setMoreOpen(false); }}
        offline={!showOnline}
        offlineLocked={!onlineAvailable}
        onOfflineChange={setOfflineChosen}
        onCopyLink={copyLink}
        canClaimName={online !== null && registeredName === null}
      />
    </PresentGround>
  );
}

const HEADER_TOP = 8;
/** `PageHeaderAction` is 44 high. */
const HEADER_HEIGHT = 44;
const CONTENT_TOP = 20;
/** Header to code on a cover: the art's subject shows in this band. */
const COVER_BAND = 130;
const COVER_BAND_MIN = 56;

const NO_PROOFS: ReadonlySet<ShownProofKind> = new Set();
/** The row's discs and labels, with the gap above them. */
const PROOF_ROW_HEIGHT = 92;

/** Read again on every visit: a scan or a removal elsewhere changes the row. */
function useSavedPassportClaims(): PassportPrivateClaims | null {
  const [claims, setClaims] = useState(readPassportPrivateClaims);
  useFocusEffect(useCallback(() => { setClaims(readPassportPrivateClaims()); }, []));
  return claims;
}

/** What the picked proofs will say, for the line above the code. The signed statement is built separately. */
function pickedClaims(passport: PassportPrivateClaims, chosen: readonly ShownProofKind[]): ShownClaims {
  const adult = isAdultAt(passport, Math.floor(Date.now() / 1000));
  return {
    ...(chosen.includes('human') ? { human: true as const } : {}),
    ...(chosen.includes('over18') && adult !== null ? { over18: adult } : {}),
    ...(chosen.includes('nationality') && passport.nationality !== undefined ? { nationality: passport.nationality } : {}),
    ...(chosen.includes('sex') && passport.sex !== undefined ? { sex: passport.sex } : {}),
    ...(chosen.includes('name') && passport.name !== undefined ? { name: passport.name } : {}),
  };
}

/** The proof code with the time it has left. It is replaced before the line runs out. */
function ProofCode({
  state,
  remaining,
  size,
  ink,
}: {
  readonly state: ShownProofCodeState;
  readonly remaining: number;
  readonly size: number;
  readonly ink: string;
}): ReactNode {
  const { t } = useTranslation();
  if (state.kind === 'error') {
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 }}>
        <ThemedText variant="bodyLarge" style={{ color: ink, textAlign: 'center' }}>{t(PROOF_ERROR[state.reason])}</ThemedText>
      </View>
    );
  }
  return (
    <View style={{ alignItems: 'center', gap: 14 }}>
      <QrPlate key={state.kind === 'ready' ? state.url : 'signing'} value={state.kind === 'ready' ? state.url : undefined} size={size} avatar={null} label={t('shownProof.qrLabel')} />
      <View style={{ width: size, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: state.kind === 'ready' ? 1 : 0 }}>
        <View style={{ flex: 1, height: 2 }}>
          <View style={{ position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: ink, opacity: 0.25 }} />
          <View style={{ width: `${(remaining / SHOWN_PROOF_SHOW_SECONDS) * 100}%`, height: 2, backgroundColor: ink }} />
        </View>
        <ThemedText variant="bodyMedium" style={{ color: ink, fontVariant: ['tabular-nums'] }}>{`0:${String(remaining).padStart(2, '0')}`}</ThemedText>
      </View>
      {state.kind === 'ready' && !state.signed ? (
        <ThemedText variant="bodySmall" style={{ color: ink }}>{t('shownProof.unsignedNote')}</ThemedText>
      ) : null}
    </View>
  );
}

const PROOF_ERROR = {
  noPassport: 'shownProof.rescan',
  needsRescan: 'shownProof.rescan',
  noAccount: 'shownProof.error.sign',
  deviceSignFailed: 'shownProof.error.sign',
  cannotAttest: 'shownProof.error.cannotAttest',
} as const;

interface BackgroundLook {
  /** The name and address: above the code, or under it on a cover. */
  readonly ink: string;
  /** The proof row and the countdown, below a cover. */
  readonly groundInk: string;
  /** Under the header and the name. */
  readonly surface: ThemeScheme;
  /** Under the button and the tab bar. */
  readonly groundSurface: ThemeScheme;
}

/** Dark ink on a marker colour, the finish's own lettering colour on metal.
 *  On a cover the header follows the illustration and the name, under the
 *  code, the Page's own text colour. */
function backgroundLook(background: PresentBackground, appearance: PageAppearance): BackgroundLook {
  if (background === 'cover') {
    const darkArt = appearance.cover !== undefined && COVER_ART[appearance.cover.art].dark === true;
    // The name and the proof row both sit on the Page's ground under the code.
    const ink = paletteFor(appearance).text;
    return { ink, groundInk: ink, surface: darkArt ? 'dark' : 'light', groundSurface: surfaceSchemeForInk(ink) };
  }
  const ink = background === 'plain' ? Colors.markerInk : finishPalette(background).ink.color;
  const surface = surfaceSchemeForInk(ink);
  return { ink, groundInk: ink, surface, groundSurface: surface };
}

function PresentGround({
  background,
  coverHeight,
  fadeHeight,
  statusBarHeight,
  children,
}: {
  readonly background: PresentBackground;
  readonly coverHeight: number;
  /** The art under the code: the fade into the ground happens there. */
  readonly fadeHeight: number;
  readonly statusBarHeight: number;
  readonly children: ReactNode;
}): ReactNode {
  const marker = useMarker();
  const appearance = usePageDesignStore((state) => state.design.appearance);
  if (background === 'plain') return <View style={{ flex: 1, backgroundColor: marker }}>{children}</View>;
  if (background === 'cover') {
    const art = appearance.cover === undefined ? null : COVER_ART[appearance.cover.art];
    const ground = paletteFor(appearance).stops[0];
    const fades = ground !== undefined && OPAQUE_HEX.test(ground);
    return (
      <PageGround appearance={appearance} fill>
        {art !== null ? (
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: coverHeight }}>
            <Image source={art.source} contentFit="cover" contentPosition={art.position} style={{ flex: 1 }} accessibilityIgnoresInvertColors />
            {/* Under the status bar: a light illustration fades into the Page's
                ground so dark icons stay readable; a dark one keeps its sky and
                only darkens a little under the light icons. */}
            {art.dark === true ? (
              <LinearGradient
                colors={[`${ON_LIGHT}47`, `${ON_LIGHT}00`]}
                style={{ position: 'absolute', left: 0, right: 0, top: 0, height: statusBarHeight + 24 }}
              />
            ) : fades ? (
              <LinearGradient
                colors={[ground, `${ground}E6`, `${ground}00`]}
                style={{ position: 'absolute', left: 0, right: 0, top: 0, height: statusBarHeight + 24 }}
              />
            ) : null}
            {/* The lower edge fades into the ground behind the code, eased so a
                dark sky meets a light ground without a band of haze. */}
            {fades ? (
              <LinearGradient
                colors={[`${ground}00`, `${ground}26`, `${ground}99`, `${ground}E6`, ground]}
                locations={[0, 0.3, 0.6, 0.82, 1]}
                style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: fadeHeight + (art.dark === true ? 12 : 48) }}
              />
            ) : null}
          </View>
        ) : null}
        {children}
      </PageGround>
    );
  }
  return <CardFaceBackground finish={background} side="front">{children}</CardFaceBackground>;
}

/** `#RRGGBB`, so `00` appended makes the same colour fully transparent. */
const OPAQUE_HEX = /^#[0-9a-f]{6}$/iu;

function onlineCandidate(candidates: readonly ProfileShareUrlCandidate[]): ProfileShareUrlCandidate | null {
  return (
    candidates.find((c) => c.kind === 'username') ??
    candidates.find((c) => c.kind === 'handle' && c.isVerified) ??
    candidates.find((c) => c.kind === 'short') ??
    null
  );
}

/** `true` only when the OS says so: the first frames, before the native state
 *  arrives, are unknown and not "offline". */
function useDeviceOffline(): boolean {
  const network = useNetworkState();
  return network.isConnected === false || network.isInternetReachable === false;
}

function useRegisteredName(): string | null {
  const name = usePreferences((state) => state.publicPageRegisteredUsername);
  return validatePublicPageUsername(name).kind === 'valid' ? name : null;
}

type QrState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'ready'; readonly uri: string }
  | { readonly kind: 'error' };

function QrPlate({
  value,
  size,
  avatar,
  label,
}: {
  /** `undefined` while the value is still being made. */
  readonly value: string | null | undefined;
  readonly size: number;
  readonly label?: string;
  /** Drawn in the middle of the short online code only: that one is encoded at
   *  level H, the long offline code has no error correction to spare. */
  readonly avatar: { readonly url: string | null; readonly name: string } | null;
}): ReactNode {
  const { t } = useTranslation();
  const [qr, setQr] = useState<QrState>({ kind: 'loading' });
  const level = avatar === null ? 'M' : 'H';
  const code = size - 28;
  useEffect(() => {
    if (value === undefined) {
      setQr({ kind: 'loading' });
      return;
    }
    if (value === null) {
      setQr({ kind: 'error' });
      return;
    }
    let cancelled = false;
    setQr({ kind: 'loading' });
    void generateQrPng(value, { size: code, startingLevel: level })
      .then((uri) => { if (!cancelled) setQr({ kind: 'ready', uri }); })
      .catch(() => { if (!cancelled) setQr({ kind: 'error' }); });
    return () => { cancelled = true; };
  }, [value, code, level]);

  const disc = Math.round(code * 0.18);
  const reduceMotion = useReducedMotion();
  // Keyed by online / offline: a switch brings the other code in with a small settle.
  return (
    <Animated.View
      entering={reduceMotion ? undefined : zoomFadeIn(DURATION.enter)}
      style={{
        width: size,
        height: size,
        borderRadius: Radius.button,
        // The code needs a light quiet zone in dark mode too.
        backgroundColor: ON_DARK,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {qr.kind === 'ready' ? (
        <>
          <Image
            source={{ uri: qr.uri }}
            contentFit="contain"
            accessibilityLabel={label ?? t('present.qrLabel')}
            style={{ width: code, height: code }}
          />
          {avatar !== null ? (
            <View style={{ position: 'absolute', padding: 4, borderRadius: Radius.pill, backgroundColor: ON_DARK }}>
              <OwnAvatar avatar={avatar.url} displayName={avatar.name} size={disc} />
            </View>
          ) : null}
        </>
      ) : qr.kind === 'loading' ? (
        <ActivityIndicator color={Colors.markerInk} />
      ) : (
        <View className="items-center" style={{ gap: 8 }}>
          <SfIcon name="exclamationmark.triangle" size={22} color={Colors.warning} />
          <ThemedText variant="bodySmall" style={{ color: Colors.markerInk, textAlign: 'center' }}>{t('present.qrError')}</ThemedText>
        </View>
      )}
    </Animated.View>
  );
}
