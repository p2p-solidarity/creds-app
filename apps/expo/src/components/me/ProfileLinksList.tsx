/**
 * The Page editor's link rows: one 1px-divided line each — grip, icon (two arcs
 * once verified), name, handle, and a quiet 驗證 when this phone can check it. A
 * tap opens the one link sheet; the grip reorders within its group.
 */
import { router } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { PressableScale } from '@/components/common/PressableScale';
import { SfIcon } from '@/components/icons/SfIcon';
import { ThemedButton, ThemedText } from '@/components/themed';
import { FAILURE_KEY } from '@/components/verify/SocialVerifyPanel';
import { Radius } from '@/constants/radius';
import { useThemeColors } from '@/constants/useThemeColors';
import { fadeUpIn } from '@/feedback/motion';
import { pushToast } from '@/feedback/toast';
import { useTranslation } from '@/i18n';
import { visibilityAt, type LinkVisibility } from '@/profile/projection';
import { useProfileStore } from '@/profile/store';
import {
  dismissLinkCheck,
  linkCheckKey,
  runLinkCheck,
  startLinkCheck,
  useLinkChecks,
  type LinkCheckJob,
} from '@/socialProof/checkJobs';
import type { ProfileLink, SocialTarget } from '@solidarity/shared';

import { linkRowText, PageLinkMark, PageLinkText, PageSectionHeading, usePageTheme } from './PageParts';
import { pageLinkSections, type PageLinkEntry } from './pageLinkSections';
import { FIELD_ROW_STRIDE, ROW_GAP, reorderByIndex } from './pageRowStyles';
import { DraggableRow, RowDragHandle, resetRowDrag, useRowDragController } from './rowDrag';
import type { LinkVerifications } from './useLinkVerification';

export interface ProfileLinksListProps {
  readonly links: readonly ProfileLink[];
  readonly linkVisibility: readonly LinkVisibility[];
  readonly verification: LinkVerifications;
  /** Opens the link sheet for the link at this index of `links`. */
  readonly onEditLink: (sourceIndex: number) => void;
}

export function ProfileLinksList({
  links,
  linkVisibility,
  verification,
  onEditLink,
}: ProfileLinksListProps): ReactNode {
  const { t } = useTranslation();
  const record = useProfileStore((state) => state.record);
  const saveProfile = useProfileStore((state) => state.saveProfile);
  const [orderedLinks, setOrderedLinks] = useState(links);
  const [orderedVisibility, setOrderedVisibility] = useState(linkVisibility);
  const [reordering, setReordering] = useState(false);

  useEffect(() => {
    setOrderedLinks(links);
    setOrderedVisibility(linkVisibility);
  }, [linkVisibility, links]);

  const sections = reordering
    ? pageLinkSections(orderedLinks, orderedVisibility)
    : pageLinkSections(links, linkVisibility);

  const persistReorder = useCallback((sourceIndex: number, destinationIndex: number): void => {
    if (reordering || sourceIndex === destinationIndex || record === null) return;
    const pairs = orderedLinks.map((link, index) => ({
      link,
      visibility: visibilityAt(orderedVisibility, index),
    }));
    const reordered = reorderByIndex(pairs, sourceIndex, destinationIndex);
    if (reordered === pairs) return;
    const nextLinks = reordered.map((entry) => entry.link);
    const nextVisibility = reordered.map((entry) => entry.visibility);
    setOrderedLinks(nextLinks);
    setOrderedVisibility(nextVisibility);
    setReordering(true);
    void saveProfile({
      displayName: record.displayName,
      bio: record.bio,
      links: nextLinks,
      linkVisibility: nextVisibility,
    })
      .then((result) => {
        if (result.ok) return;
        setOrderedLinks(links);
        setOrderedVisibility(linkVisibility);
        pushToast(t('mePage.reorderError'), 'error');
      })
      .catch(() => {
        setOrderedLinks(links);
        setOrderedVisibility(linkVisibility);
        pushToast(t('mePage.reorderError'), 'error');
      })
      .finally(() => {
        setReordering(false);
      });
  }, [linkVisibility, links, orderedLinks, orderedVisibility, record, reordering, saveProfile, t]);

  const shared = { disabled: reordering, verification, onEditLink, onReorder: persistReorder };
  return (
    <View style={{ gap: 28 }}>
      <LinkRowsSection title={t('mePage.accounts')} entries={sections.publicLinks} {...shared} />
      <LinkRowsSection title={t('mePage.cardOnly')} entries={sections.cardOnlyLinks} {...shared} />
      <LinkRowsSection title={t('mePage.hiddenLinks')} entries={sections.hiddenLinks} {...shared} />
    </View>
  );
}

/** One contiguous reorderable run of link rows. Each section owns its drag
 * controller — section indices restart at 0, so sharing one across sections
 * would alias rows between them. */
function LinkRowsSection({
  title,
  entries,
  disabled,
  verification,
  onEditLink,
  onReorder,
}: {
  readonly title: string;
  readonly entries: readonly PageLinkEntry[];
  readonly disabled: boolean;
  readonly verification: LinkVerifications;
  readonly onEditLink: (sourceIndex: number) => void;
  readonly onReorder: (sourceIndex: number, destinationIndex: number) => void;
}): ReactNode {
  const { t } = useTranslation();
  const theme = usePageTheme();
  const drag = useRowDragController();
  const jobs = useLinkChecks((state) => state.jobs);
  if (entries.length === 0) return null;
  const verified = entries.filter(({ link }) => verification.of(link)?.state === 'verified').length;
  return (
    <View style={{ gap: 10 }}>
      <PageSectionHeading title={title} verified={verified} />
      <View style={{ gap: ROW_GAP, borderBottomWidth: 1, borderBottomColor: theme.line }}>
        {entries.map(({ link, sourceIndex }, sectionIndex) => {
          const state = verification.of(link)?.state ?? null;
          const target = verification.targetFor(link);
          const job = target === null ? undefined : jobs[linkCheckKey(target)];
          const row = linkRowText(link);
          return (
            <DraggableRow
              key={`${String(sourceIndex)}-${link.label}-${link.url}`}
              controller={drag}
              index={sectionIndex}
              stride={FIELD_ROW_STRIDE}
              style={{ borderTopWidth: 1, borderTopColor: theme.line, backgroundColor: theme.ground }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: LINK_ROW_HEIGHT }}>
                <RowDragHandle
                  controller={drag}
                  label={t('mePage.reorderLink', { label: row.title })}
                  index={sectionIndex}
                  itemCount={entries.length}
                  stride={FIELD_ROW_STRIDE}
                  height={LINK_ROW_HEIGHT}
                  width={32}
                  disabled={disabled}
                  onMove={(destination) => {
                    const slot = entries[destination];
                    if (slot) onReorder(sourceIndex, slot.sourceIndex);
                    // Same-task reset: the committed order and the identity
                    // transforms must reach the UI on the same frame.
                    resetRowDrag(drag);
                  }}
                />
                <PressableScale
                  fill
                  haptic="tap"
                  onPress={() => { onEditLink(sourceIndex); }}
                  accessibilityRole="button"
                  accessibilityLabel={state === 'verified' ? `${row.title}, ${t('mePage.verified')}` : row.title}
                  style={{ minHeight: LINK_ROW_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <PageLinkMark link={link} verified={state === 'verified'} />
                  <PageLinkText row={row} />
                </PressableScale>
                {state === 'needsRecheck' || (target !== null && job === undefined) ? (
                  <PressableScale
                    haptic="tap"
                    disabled={target === null}
                    onPress={() => { if (target !== null) void startLinkCheck(target); }}
                    accessibilityRole="button"
                    accessibilityLabel={t('socialProof.verifyLink')}
                    style={{ minHeight: 44, justifyContent: 'center', paddingLeft: 12 }}>
                    <ThemedText variant="bodyMedium" style={{ color: theme.ink, fontWeight: '500', textDecorationLine: 'underline' }}>
                      {t(state === 'needsRecheck' ? 'mePage.needsRecheck' : 'socialProof.verifyLink')}
                    </ThemedText>
                  </PressableScale>
                ) : null}
              </View>
              {target !== null && job !== undefined ? <LinkVerifyBanner target={target} job={job} /> : null}
            </DraggableRow>
          );
        })}
      </View>
    </View>
  );
}

/** With the 6pt row gap and the 1px line a row travels 58pt, the design's height. */
const LINK_ROW_HEIGHT = 51;

/**
 * What a started check needs next, under its row. The check itself runs in the
 * background (`@/socialProof/checkJobs`); the row takes its arcs when done.
 */
function LinkVerifyBanner({
  target,
  job,
}: {
  readonly target: SocialTarget;
  readonly job: LinkCheckJob;
}): ReactNode {
  const { t } = useTranslation();
  const c = useThemeColors();
  const reduceMotion = useReducedMotion();
  const platform = t(`socialProof.platform.${target.platform}`);

  let message: string;
  let action: { readonly label: string; readonly onPress: () => void } | null;
  let busy = false;
  if (job.phase === 'waiting') {
    message = t(target.platform === 'x' ? 'socialProof.waitingX' : 'socialProof.waiting', { platform });
    action = { label: t('socialProof.alreadyAdded'), onPress: () => { void runLinkCheck(target); } };
  } else if (job.phase === 'checking') {
    message = `${t('socialProof.proving', { platform })} ${t(job.attempt > 1 ? 'socialProof.provingRetry' : 'mePage.linkVerify.background')}`;
    action = null;
    busy = true;
  } else {
    message = t(FAILURE_KEY[job.failure], { platform });
    action = job.failure === 'noName'
      ? { label: t('socialProof.claimName'), onPress: () => { router.push('/settings/username'); } }
      : job.failure === 'noNostrKey'
        ? { label: t('socialProof.setupNostr'), onPress: () => { router.push('/verify/nostr'); } }
        : job.failure === 'unsupported' || job.failure === 'deviceRejected'
          ? null
          : { label: t('socialProof.retry'), onPress: () => { void runLinkCheck(target); } };
  }

  return (
    <Animated.View
      key={job.phase}
      entering={fadeUpIn(0, reduceMotion)}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 12,
        paddingLeft: 14,
        paddingRight: 6,
        backgroundColor: c.chipSurface,
        borderRadius: Radius.button,
        marginBottom: 8,
      }}>
      {busy ? <ActivityIndicator size="small" color={c.primaryBlue} /> : null}
      <ThemedText variant="bodySmall" style={{ flex: 1 }}>
        {message}
      </ThemedText>
      {action ? (
        <ThemedButton label={action.label} variant="secondary" size="sm" haptic="tap" onPress={action.onPress} />
      ) : null}
      <PressableScale
        haptic="tap"
        onPress={() => { dismissLinkCheck(target); }}
        accessibilityRole="button"
        accessibilityLabel={t('mePage.linkVerify.dismiss')}
        style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
        <SfIcon name="xmark" size={13} color={c.text2} />
      </PressableScale>
    </Animated.View>
  );
}
