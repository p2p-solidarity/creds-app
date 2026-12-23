/**
 * Someone else's signed Page, full screen, exactly as visitors see it, with
 * what this phone checked underneath. A fresh scan and a saved person both draw
 * it, so the two cannot drift; they differ only in the top bar and the footer.
 */
import * as Clipboard from 'expo-clipboard';
import { useMemo, useState, type ReactNode } from 'react';
import { Platform, ScrollView, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { useOpenLink } from '@/components/me/LinkSheet';
import { buildProfileShareModel } from '@/components/me/meProfileModel';
import { PageGround } from '@/components/me/PageLivePreview';
import { PageThemeProvider, pageColumn, pageStatusBarStyle, pageThemeOf } from '@/components/me/PageParts';
import { PageView } from '@/components/me/PageView';
import { PageAvatar } from '@/components/people/PageAvatar';
import { PageChecksCard } from '@/components/scan/PageChecksCard';
import { haptic } from '@/feedback/haptics';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import { useStatusBarStyle } from '@/navigation/useStatusBarStyle';
import { counterMarker, markerFor, markerForName } from '@/page/marker';
import { createInitialPageDesign } from '@/page/pageDesign';
import type { VerifiedHandleBinding } from '@/scan/verifiedPageHandler';
import { pageSocialClaim, socialTargetForLink, type ProfileLink, type ProfileRecord } from '@solidarity/shared';

export interface PersonPageProps {
  readonly record: ProfileRecord;
  readonly jws: string;
  /** Their creds.id name, only once this phone checked it both ways. */
  readonly username: string | null;
  /** The address line beside the avatar; `null` hides it. */
  readonly address: string | null;
  readonly handleBinding?: VerifiedHandleBinding | undefined;
  /** Floats over the cover. */
  readonly topBar: ReactNode;
  readonly footer: ReactNode;
}

export function PersonPage({ record, jws, username, address, handleBinding, topBar, footer }: PersonPageProps): ReactNode {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const openLink = useOpenLink();
  const design = useMemo(() => record.page ?? createInitialPageDesign(), [record.page]);
  useStatusBarStyle(pageStatusBarStyle(design.appearance));
  const [found, setFound] = useState<readonly string[]>([]);

  // The checked creds.id name gives the short link; otherwise the Page's
  // self-contained signed fragment. Not the `#nostr:` pointer: a Page that
  // arrived by QR gives no proof the owner ever published it.
  const pageUrl = (): string => {
    const model = buildProfileShareModel(record, jws, username ?? '');
    return model.usernameUrl ?? model.offlineUrl;
  };
  const onShare = (): void => {
    const url = pageUrl();
    // iOS: url only — with a message too the sheet counts the same link twice.
    const content = Platform.OS === 'ios' ? { url } : { message: url };
    void Share.share({ title: record.displayName, ...content }).catch(() => {
      haptic('error');
      pushToast(t('personDetail.shareFailed'), 'error');
    });
  };
  const onCopy = (): void => {
    void Clipboard.setStringAsync(pageUrl())
      .then(() => {
        haptic('success');
        pushToast(t('meHome.pageUrlCopied'), 'success');
      })
      .catch(() => { pushToast(t('meHome.pageUrlCopyFailed'), 'error'); });
  };
  const isVerified = (link: ProfileLink): boolean => {
    const target = socialTargetForLink(link.url);
    return target !== null && found.includes(pageSocialClaim(target.platform, target.handle));
  };

  const theme = pageThemeOf(design.appearance);
  const marker = markerFor(design.appearance);
  const disc = markerForName(record.displayName);
  return (
    <PageThemeProvider appearance={design.appearance}>
      <PageGround appearance={design.appearance} fill>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 28 }} indicatorStyle={theme.onDark ? 'white' : 'black'}>
          <PageView
            record={record}
            blocks={design.blocks}
            appearance={design.appearance}
            address={address}
            avatar={
              <PageAvatar
                avatar={record.avatar ?? null}
                displayName={record.displayName}
                size={92}
                square={design.appearance.avatarShape === 'square'}
                tint={disc === marker ? counterMarker(marker) : disc}
              />
            }
            addressActions={
              <>
                <InkAction icon="doc.on.doc" label={t('present.copyLink')} ink={theme.ink} onPress={onCopy} />
                <InkAction icon="square.and.arrow.up" label={t('personDetail.share')} ink={theme.ink} onPress={onShare} />
              </>
            }
            isVerified={isVerified}
            onPressLink={openLink}
          />
          <View style={pageColumn}>
            <PageChecksCard record={record} handleBinding={handleBinding} onFound={setFound} />
          </View>
        </ScrollView>
        {footer}
        <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16 }}>
          {topBar}
        </View>
      </PageGround>
    </PageThemeProvider>
  );
}

function InkAction({ icon, label, ink, onPress }: { readonly icon: 'doc.on.doc' | 'square.and.arrow.up'; readonly label: string; readonly ink: string; readonly onPress: () => void }): ReactNode {
  return (
    <PressableScale
      haptic="tap"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <SfIcon name={icon} size={17} color={ink} fixedColor />
    </PressableScale>
  );
}
