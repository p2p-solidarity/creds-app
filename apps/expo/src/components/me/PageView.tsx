/**
 * PageView — a finished Page as its visitors see it: cover, identity, one list
 * of accounts, the owner's blocks, footer. Draws no app chrome; the caller owns
 * the scroll view, floating buttons and what a tap on a link does.
 */
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed';
import { fadeUpIn } from '@/feedback/motion';
import { useTranslation } from '@/i18n';
import type { PageAppearance, PageBlock } from '@/page/pageDesign';
import type { ProfileLink, ProfileRecord } from '@solidarity/shared';

import { PageLivePreview } from './PageLivePreview';
import {
  PageBrandFooter,
  PageCover,
  PageIdentity,
  PageLinkRow,
  PageMainButton,
  PageSectionHeading,
  pageColumn,
  usePageTheme,
} from './PageParts';

export interface PageViewProps {
  /** The public projection: only links a visitor gets. */
  readonly record: ProfileRecord;
  readonly blocks: readonly PageBlock[];
  readonly appearance: PageAppearance;
  readonly address: string | null;
  readonly avatar: ReactNode;
  readonly addressActions?: ReactNode;
  readonly isVerified: (link: ProfileLink) => boolean;
  readonly onPressLink: (link: ProfileLink) => void;
  /** Between the accounts and the blocks (the owner's proofs). */
  readonly children?: ReactNode;
}

/** Must sit inside a `PageThemeProvider` for the same `appearance`. */
export function PageView({
  record,
  blocks,
  appearance,
  address,
  avatar,
  addressActions,
  isVerified,
  onPressLink,
  children,
}: PageViewProps): ReactNode {
  const { t } = useTranslation();
  const theme = usePageTheme();
  const linksVisible = blocks.find((block) => block.type === 'links')?.visible ?? true;
  const links = linksVisible ? record.links : [];
  // The Page settles in from the top, one part after another, like 2.0.3's Page and person screens did.
  const reduceMotion = useReducedMotion();
  const enter = (step: number) => fadeUpIn(step, reduceMotion);
  return (
    <View>
      <PageCover />
      <View style={pageColumn}>
        <Animated.View entering={enter(0)}>
          <PageIdentity
            avatar={avatar}
            name={record.displayName}
            bio={record.bio}
            address={address}
            addressActions={addressActions}
          />
        </Animated.View>
        {appearance.button === undefined ? null : (
          <Animated.View entering={enter(1)}>
            <PageMainButton />
          </Animated.View>
        )}
        {links.length > 0 ? (
          <Animated.View entering={enter(2)} style={{ gap: 10 }}>
            <PageSectionHeading title={t('mePage.accounts')} verified={links.filter(isVerified).length} />
            <View style={{ borderBottomWidth: 1, borderBottomColor: theme.line }}>
              {links.map((link, index) => (
                <PageLinkRow
                  key={`${String(index)}-${link.url}`}
                  link={link}
                  verified={isVerified(link)}
                  onPress={() => { onPressLink(link); }}
                />
              ))}
            </View>
          </Animated.View>
        ) : null}
        {children}
        <Animated.View entering={enter(3)}>
          <PageLivePreview record={record} blocks={blocks} appearance={appearance} variant="public" blocksOnly />
        </Animated.View>
        {appearance.footerText.length > 0 ? (
          <ThemedText variant="bodySmall" style={{ textAlign: 'center', color: theme.subtle }}>{appearance.footerText}</ThemedText>
        ) : null}
        {appearance.showBrand ? <PageBrandFooter /> : null}
      </View>
    </View>
  );
}
