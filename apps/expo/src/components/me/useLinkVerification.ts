/**
 * Which of the owner's links this phone can call verified right now, and what
 * the check was. The Page view, the editor and the verification detail all read
 * it here, so the two arcs never mean different things in two places.
 */
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';

import {
  getBadgeStatusCacheRevision,
  readCachedAtprotoResult,
  readCachedNostrResult,
  shouldReverifyBadge,
  subscribeBadgeStatusCache,
} from '@/badges/badgeStatusCache';
import { verifyHttpsOwnership, type HttpsOwnershipEvidence } from '@/profile/httpsOwnership';
import { proofAge, useSocialProofs } from '@/socialProof/store';
import { deviceAttestSupported } from '@/witness/deviceKey';
import {
  CREDS_DEVICE_TRUST,
  normalizeAtprotoHandle,
  pageSocialClaim,
  socialTargetForLink,
  verifyWitness,
  type NostrEvent as SharedNostrEvent,
  type ProfileLink,
  type ProfileRecord,
  type SocialTarget,
} from '@solidarity/shared';

import { buildProfileShareModel } from './meProfileModel';
import {
  isNostrProfileUrlForNpub,
  recordClaimsAtprotoHandle,
  verificationPillForStates,
  type RowVerificationPill,
} from './pageRowStyles';

/** `twoWay`: the Page names the account and the account names the Page.
 *  `websiteFile`: the site serves this Page's link. */
export type VerificationMethod = 'twoWay' | 'websiteFile';

export interface LinkVerification {
  readonly state: RowVerificationPill;
  /** Epoch ms, or null when the check keeps no time (websites are read live). */
  readonly checkedAt: number | null;
  readonly method: VerificationMethod;
}

interface SocialProofState {
  readonly state: 'verified' | 'stale';
  readonly checkedAt: number;
}

export interface LinkVerifications {
  readonly of: (link: ProfileLink) => LinkVerification | null;
  /** The check this phone could run for a link that has no result yet. */
  readonly targetFor: (link: ProfileLink) => SocialTarget | null;
}

export function useLinkVerification(record: ProfileRecord | null, jws: string | null): LinkVerifications {
  const websiteEvidence = useWebsiteLinkEvidence(record, jws);
  const socialProofStates = useSocialProofClaimStates(record);
  const canProve = useMemo(() => deviceAttestSupported(), []);
  useSyncExternalStore(subscribeBadgeStatusCache, getBadgeStatusCacheRevision, getBadgeStatusCacheRevision);
  const of = (link: ProfileLink): LinkVerification | null =>
    record === null ? null : linkVerification(link, websiteEvidence, socialProofStates, record);
  return {
    of,
    targetFor: (link) => (canProve && record !== null && of(link)?.state !== 'verified' ? socialTargetForLink(link.url) : null),
  };
}

function useWebsiteLinkEvidence(
  record: ProfileRecord | null,
  jws: string | null,
): readonly HttpsOwnershipEvidence[] {
  const [evidence, setEvidence] = useState<readonly HttpsOwnershipEvidence[]>([]);
  const shareModel = useMemo(
    () => record && jws ? buildProfileShareModel(record, jws) : null,
    [jws, record],
  );

  useFocusEffect(useCallback(() => {
    let active = true;
    if (record === null || shareModel === null || record.links.length === 0) {
      setEvidence([]);
      return () => { active = false; };
    }
    const profileUrls = [shareModel.offlineUrl, shareModel.shortUrl].filter(
      (url): url is string => url !== null,
    );
    void verifyHttpsOwnership({
      did: record.did,
      links: record.links.map((link) => link.url),
      profileUrls,
    }).then((next) => {
      if (active) setEvidence(next);
    });
    return () => { active = false; };
  }, [record, shareModel]));

  return evidence;
}

/**
 * The pill a field row may show. `null` — say nothing — is the honest default.
 *
 * A pill is drawn only when a cached check ① is still fresh for THIS revision
 * of the record, ② describes an identity the record STILL claims, and ③ maps
 * to a URL that actually identifies that identity. A superseded, expired, or
 * merely coincidental match renders nothing rather than a plausible-looking
 * verdict (Rule 8): the pill is the page's whole trust claim, so it must never
 * outlive the evidence behind it.
 */
function linkVerification(
  link: ProfileLink,
  websiteEvidence: readonly HttpsOwnershipEvidence[],
  socialProofStates: ReadonlyMap<string, SocialProofState>,
  record: ProfileRecord,
  nowMs: number = Date.now(),
): LinkVerification | null {
  const states: string[] = [];
  let checkedAt: number | null = null;
  let method: VerificationMethod = 'twoWay';
  const atprotoEntry = readCachedAtprotoResult();
  const nostrEntry = readCachedNostrResult();
  const atproto = atprotoEntry !== null &&
    !shouldReverifyBadge(atprotoEntry.checkedAt, record.updatedAt, nowMs)
    ? atprotoEntry.result
    : undefined;
  const nostr = nostrEntry !== null &&
    !shouldReverifyBadge(nostrEntry.checkedAt, record.updatedAt, nowMs)
    ? nostrEntry.result
    : undefined;
  try {
    const url = new URL(link.url);
    const hostname = url.hostname.toLowerCase().replace(/^www\./u, '');
    const path = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
    const atprotoHandle = atproto?.evidence.handleClaim;
    if (
      hostname === 'bsky.app' &&
      path[0] === 'profile' &&
      path[1] !== undefined &&
      atproto !== undefined &&
      atprotoHandle !== null &&
      atprotoHandle !== undefined &&
      normalizeAtprotoHandle(path[1]) === normalizeAtprotoHandle(atprotoHandle) &&
      recordClaimsAtprotoHandle(record.alsoKnownAs, atprotoHandle)
    ) {
      states.push(atproto.state);
      checkedAt = atprotoEntry?.checkedAt ?? null;
    }
    const npub = nostr?.npub ?? null;
    if (
      nostr !== undefined &&
      npub !== null &&
      record.alsoKnownAs.includes(`nostr:${npub}`) &&
      isNostrProfileUrlForNpub(url, hostname, path, npub)
    ) {
      states.push(nostr.state);
      checkedAt = nostrEntry?.checkedAt ?? null;
    }
    if (websiteEvidence.some((item) => item.origin === url.origin)) {
      states.push('verified');
      method = 'websiteFile';
    }
    const target = socialTargetForLink(link.url);
    const proofState = target === null ? undefined : socialProofStates.get(pageSocialClaim(target.platform, target.handle));
    if (proofState !== undefined) {
      states.push(proofState.state);
      checkedAt = proofState.checkedAt;
      method = 'twoWay';
    }
  } catch {
    return null;
  }
  const state = verificationPillForStates(states);
  return state === null ? null : { state, checkedAt, method };
}

/**
 * Link claim → pill state. A stored self-check counts only if it STILL
 * verifies against this revision of the Page (claim and npub both present); older than
 * 90 days it asks for a recheck while the background renewal catches up.
 */
function useSocialProofClaimStates(record: ProfileRecord | null): ReadonlyMap<string, SocialProofState> {
  const proofs = useSocialProofs((state) => state.proofs);
  return useMemo(() => {
    const states = new Map<string, SocialProofState>();
    if (record === null) return states;
    for (const [claim, entry] of Object.entries(proofs)) {
      const w = verifyWitness(entry.event as SharedNostrEvent, CREDS_DEVICE_TRUST);
      if (!w.ok || !w.value.self || w.value.statement.claim !== claim) continue;
      if (!record.alsoKnownAs.includes(claim) || !record.alsoKnownAs.includes(`nostr:${w.value.statement.subject}`)) continue;
      states.set(claim, { state: proofAge(entry) === 'lapsed' ? 'stale' : 'verified', checkedAt: entry.verifiedAt });
    }
    return states;
  }, [proofs, record]);
}
