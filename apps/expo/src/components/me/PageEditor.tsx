/**
 * The Page editor (HANDOFF 2026-12 §3): close, state and Publish on top, the
 * Page itself in the middle — tap any part to edit it — Style and Add below.
 * Block and style changes are a draft kept on this phone until Publish; name,
 * bio and links are signed as each sheet closes.
 */
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { ThemedButton, ThemedText } from '@/components/themed';
import { Radius } from '@/constants/radius';
import type { ThemeScheme } from '@/constants/Colors';
import { themeColorsFor, useThemeColors } from '@/constants/useThemeColors';
import { useTranslation } from '@/i18n';
import { safeBack } from '@/navigation/safeBack';
import { useStatusBarStyle } from '@/navigation/useStatusBarStyle';
import { usePageDesignStore } from '@/page/pageDesignStore';
import { visibilityAt } from '@/profile/projection';
import { usePreferences } from '@/settings/preferences';

import { LinkEditSheet, type EditedLink } from './LinkSheet';
import { displayProfileShareUrl, pageAddressLine } from './meProfileModel';
import { OwnAvatar } from './OwnAvatar';
import { PageAddSheet } from './PageAddSheet';
import { PageAppearanceSheet } from './PageAppearanceSheet';
import { PageBasicsSheet } from './PageBasicsSheet';
import { PageGround } from './PageLivePreview';
import { PageCoverSheet } from './PageCoverSheet';
import { PAGE_AVATAR_TOP, PageCover, PageIdentity, PageMainButton, PageSectionHeading, PageThemeProvider, pageColumn, pageThemeOf, usePageTheme } from './PageParts';
import { PageStateLine, type PageState } from './PageStateLine';
import { ProfileBadgeChips } from './ProfileBadgeChips';
import { ProfileLinksList } from './ProfileLinksList';
import { ProfileSectionsList } from './ProfileSectionsList';
import { PublishedScreen } from './PublishedScreen';
import { useLinkVerification } from './useLinkVerification';
import type { OwnPage } from './useOwnPage';
import { usePagePublish, type PagePublish } from './usePagePublish';
import { useProfileShareSelection } from './useProfileShareSelection';

type OpenSheet = 'basics' | 'style' | 'add' | 'cover' | null;

export function PageEditor({
  page,
  addressLive,
  onEditPhoto,
}: {
  readonly page: OwnPage;
  readonly addressLive: boolean;
  readonly onEditPhoto: () => void;
}): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const appearance = usePageDesignStore((state) => state.design.appearance);
  const verification = useLinkVerification(page.record, page.jws);
  const [sheet, setSheet] = useState<OpenSheet>(null);
  const [editedLink, setEditedLink] = useState<EditedLink | null>(null);
  const selection = useProfileShareSelection(page.shareRecord, page.shareJws, addressLive, 0, page.publicPage);
  const address = selection.kind === 'ready' ? selection.selected : null;
  const displayAddress = address === null ? null : displayProfileShareUrl(address);
  const publish = usePagePublish(displayAddress);
  // The chosen name shows before the first publish too (HANDOFF §3).
  const addressLine = pageAddressLine(usePreferences((s) => s.publicPageUsername), address);
  const state = editorState(publish, t);
  const close = () => { setSheet(null); };
  // The bars above and below follow the Page's palette, like the Page tab's
  // Edit button: a night Page gets dark bars in either app theme.
  const scheme: ThemeScheme = pageThemeOf(appearance).onDark ? 'dark' : 'light';
  const chrome = themeColorsFor(scheme);
  useStatusBarStyle(scheme === 'dark' ? 'light' : 'dark');

  // The Style sheet covers the lower half: bring the photo, name and bio up
  // into the half left open, so the sheet's edge never cuts through them.
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollY = useRef(0);
  useEffect(() => {
    if (sheet !== 'style' || scrollY.current >= STYLE_SCROLL_TO) return;
    // After the commit that adds the bottom room the scroll needs.
    const frame = requestAnimationFrame(() => { scroll.current?.scrollTo({ y: STYLE_SCROLL_TO, animated: true }); });
    return () => { cancelAnimationFrame(frame); };
  }, [sheet]);

  const editLink = (index: number) => {
    const link = page.record.links[index];
    if (link === undefined) return;
    setEditedLink({
      index,
      link,
      visibility: visibilityAt(page.linkVisibility, index),
      verification: verification.of(link),
      target: verification.targetFor(link),
    });
  };

  return (
    <View className="flex-1" style={{ paddingTop: insets.top, backgroundColor: chrome.pageBg }}>
      <EditorHeader publish={publish} scheme={scheme} />
      {state !== null ? <PageStateLine state={state} /> : null}
      {/* Clipped, so nothing scrolled up under the header can draw or take a
          tap there: the header's close button always gets it. */}
      <View style={{ flex: 1, overflow: 'hidden' }}>
        <PageThemeProvider appearance={appearance}>
          <PageGround appearance={appearance} fill>
            {/* Room for the half-height style sheet, so the Page can scroll above it. */}
            <ScrollView
              ref={scroll}
              scrollEventThrottle={32}
              onScroll={(event) => { scrollY.current = event.nativeEvent.contentOffset.y; }}
              contentContainerStyle={{ paddingBottom: sheet === 'style' ? 420 : 40 }}>
              <PageCover>
                <View style={{ position: 'absolute', right: 16, bottom: 56 }}>
                  <ThemedButton label={t('pageCover.change')} icon="photo" variant="secondary" size="sm" onPress={() => { setSheet('cover'); }} />
                </View>
              </PageCover>
              <View style={pageColumn}>
                <PageIdentity
                  avatar={(
                    <PressableScale haptic="tap" onPress={onEditPhoto} accessibilityRole="button" accessibilityLabel={t('meHome.editPhoto')}>
                      <OwnAvatar avatar={page.record.avatar} displayName={page.record.displayName} size={92} square={appearance.avatarShape === 'square'} />
                      <View
                        style={{
                          position: 'absolute',
                          right: -4,
                          bottom: -4,
                          width: 32,
                          height: 32,
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderWidth: 1,
                          borderRadius: Radius.button,
                          borderColor: c.primaryBlue,
                          backgroundColor: c.pageBg,
                        }}>
                        <SfIcon name="camera" size={14} color={c.primaryBlue} />
                      </View>
                    </PressableScale>
                  )}
                  name={page.record.displayName}
                  bio={page.record.bio}
                  address={addressLine}
                  nameAction={<EditIcon label={t('pageBasics.edit')} onPress={() => { setSheet('basics'); }} />}
                />
                <PageMainButton onPress={() => { setSheet('basics'); }} />
                <ProfileLinksList
                  links={page.record.links}
                  linkVisibility={page.linkVisibility}
                  verification={verification}
                  onEditLink={editLink}
                />
                <View style={{ gap: 10 }}>
                  <PageSectionHeading title={t('mePage.attestations')} />
                  <ProfileBadgeChips
                    record={page.record}
                    publicRecord={page.publicRecord}
                    jws={page.jws}
                    nostrUploaded={addressLive}
                    onCreateProof={() => { router.push('/passport'); }}
                  />
                </View>
                <ProfileSectionsList previewRecord={page.publicRecord} />
              </View>
            </ScrollView>
          </PageGround>
        </PageThemeProvider>
      </View>
      <View style={{ borderTopWidth: 1, borderTopColor: chrome.divider, paddingTop: 12, paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 12) }}>
        <View className="flex-row" style={{ gap: 10, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          <View style={{ flex: 1 }}>
            <ThemedButton label={t('pageDesign.style.sheet')} icon="circle.lefthalf.filled" variant="secondary" size="lg" fullWidth scheme={scheme} onPress={() => { setSheet('style'); }} />
          </View>
          <View style={{ flex: 1 }}>
            <ThemedButton label={t('mePage.add')} size="lg" haptic="tap" fullWidth scheme={scheme} onPress={() => { setSheet('add'); }} />
          </View>
        </View>
      </View>

      <PageBasicsSheet
        visible={sheet === 'basics'}
        displayName={page.record.displayName}
        bio={page.record.bio}
        onClose={close}
      />
      <PageCoverSheet visible={sheet === 'cover'} onClose={close} />
      <LinkEditSheet edited={editedLink} onClose={() => { setEditedLink(null); }} />
      <PageAppearanceSheet visible={sheet === 'style'} displayName={page.record.displayName} onClose={close} />
      <PageAddSheet
        visible={sheet === 'add'}
        onClose={close}
        onImportLinks={() => { router.push({ pathname: '/me/edit', params: { importLinks: '1' } }); }}
        onAddProof={() => { router.push('/passport'); }}
      />
      <PublishedScreen
        result={publish.cardState.kind === 'done' && publish.showCard ? publish.cardState : null}
        url={address?.url ?? null}
        onDone={() => {
          publish.dismiss();
          safeBack('/(tabs)/me');
        }}
      />
    </View>
  );
}

function EditorHeader({ publish, scheme }: { readonly publish: PagePublish; readonly scheme: ThemeScheme }): ReactNode {
  const { t } = useTranslation();
  const c = themeColorsFor(scheme);
  const publishing = publish.cardState.kind === 'publishing';
  return (
    <View className="flex-row items-center" style={{ minHeight: 60, paddingLeft: 6, paddingRight: 16, borderBottomWidth: 1, borderBottomColor: c.divider }}>
      <View style={{ flex: 1, alignItems: 'flex-start' }}>
        <PressableScale
          haptic="tap"
          onPress={() => { safeBack('/(tabs)/me'); }}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <SfIcon name="xmark" size={18} color={c.text1} fixedColor />
        </PressableScale>
      </View>
      <ThemedText variant="bodySmall" accessibilityLiveRegion="polite" style={{ fontSize: 14, color: c.text2 }}>
        {t(publishing ? 'pageState.publishing' : publish.needsPublish ? 'present.unpublished' : 'pageState.published')}
      </ThemedText>
      <View style={{ flex: 1, alignItems: 'flex-end' }}>
        <ThemedButton
          label={t('pageState.publish')}
          size="sm"
          loading={publishing}
          disabled={!publish.needsPublish || publish.cardState.kind === 'blocked'}
          onPress={publish.publish}
          scheme={scheme}
          hitSlop={8}
        />
      </View>
    </View>
  );
}

function EditIcon({ label, onPress }: { readonly label: string; readonly onPress: () => void }): ReactNode {
  const theme = usePageTheme();
  return (
    <PressableScale
      haptic="tap"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{ width: 44, height: 44, marginRight: -12, alignItems: 'center', justifyContent: 'center' }}>
      <SfIcon name="pencil" size={17} color={theme.subtle} />
    </PressableScale>
  );
}

function editorState(publish: PagePublish, t: ReturnType<typeof useTranslation>['t']): PageState | null {
  const { cardState } = publish;
  if (!publish.showCard) return null;
  if (cardState.kind === 'error') {
    return {
      tone: 'fix',
      text: t(cardState.reason === 'save' ? 'pageDesign.publishError' : 'pageState.publishFailed'),
      action: { label: t('pageState.retry'), onPress: publish.publish },
    };
  }
  // The problem names what to fix; there is no single place to send them.
  if (cardState.kind === 'blocked') return { tone: 'fix', text: cardState.problem };
  return null;
}

/** The avatar's top 16pt under the editor's header. */
const STYLE_SCROLL_TO = PAGE_AVATAR_TOP - 16;
