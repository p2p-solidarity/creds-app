import { router } from 'expo-router';
import { useEffect, useMemo, useSyncExternalStore } from 'react';

import {
  getBadgeStatusCacheRevision,
  readCachedAtprotoResult,
  readCachedNostrResult,
  subscribeBadgeStatusCache,
} from '@/badges/badgeStatusCache';
import { useTranslation } from '@/i18n';
import { syncLapsedAlert, type LapsedEvidence } from '@/page/pageDesign';
import { usePageDesignStore } from '@/page/pageDesignStore';
import type { ProfileRecord } from '@solidarity/shared';

import type { PageState } from './PageStateLine';

/** A binding whose check lapsed (the published Page, Bluesky), as the state line
 *  shows it: each has its own re-verification screen, so the action goes there. */
export function useLapsedCheck(record: ProfileRecord, nostrUploaded: boolean): PageState | null {
  const { t } = useTranslation();
  const revision = useSyncExternalStore(
    subscribeBadgeStatusCache,
    getBadgeStatusCacheRevision,
    getBadgeStatusCacheRevision
  );
  const publishedPageLabel = t('pageDesign.publishedPage');
  const evidence = useMemo(
    () => lapsedEvidenceFor(record, nostrUploaded, publishedPageLabel),
    [nostrUploaded, publishedPageLabel, record, revision]
  );
  const persistence = usePageDesignStore((state) => state.design.lapsedAlert);
  const syncLapsedEvidence = usePageDesignStore((state) => state.syncLapsedEvidence);
  const dismissLapsedAlert = usePageDesignStore((state) => state.dismissLapsedAlert);
  const model = syncLapsedAlert(persistence, evidence);

  useEffect(() => {
    syncLapsedEvidence(evidence);
  }, [evidence, syncLapsedEvidence]);

  if (!model.visible) return null;
  return {
    tone: 'fix',
    text: t('pageState.lapsed', { names: evidence.map(({ label }) => label).join(', ') }),
    action: { label: t('pageState.verifyAgain'), onPress: () => { router.push(repairRouteFor(evidence[0])); } },
    onDismiss: dismissLapsedAlert,
  };
}

/** Which re-verification screen repairs this lapsed binding. */
function repairRouteFor(
  lapsed: LapsedEvidence | undefined
): '/verify/nostr' | '/verify/bluesky' {
  return lapsed?.id === 'bluesky' ? '/verify/bluesky' : '/verify/nostr';
}

function lapsedEvidenceFor(
  record: ProfileRecord,
  nostrUploaded: boolean,
  publishedPageLabel: string
): readonly LapsedEvidence[] {
  const evidence: LapsedEvidence[] = [];
  const npubClaim = nostrUploaded
    ? record.alsoKnownAs.find((value) => value.startsWith('nostr:npub'))?.slice('nostr:'.length) ?? null
    : null;
  const nostr = readCachedNostrResult();
  const result = nostr?.result;
  if (npubClaim && result?.npub === npubClaim && result.state === 'stale') {
    evidence.push({ id: 'nostr', label: publishedPageLabel });
  }

  const handleClaim = record.alsoKnownAs.find((value) => value.startsWith('at://'))?.slice('at://'.length) ?? null;
  const atproto = readCachedAtprotoResult();
  if (
    handleClaim &&
    atproto?.result.evidence.handleClaim === handleClaim &&
    atproto.result.state === 'stale'
  ) {
    evidence.push({ id: 'bluesky', label: 'Bluesky' });
  }
  return evidence;
}
