import { create } from 'zustand';

import { usePreferences } from '@/settings/preferences';

import { publishChosenPageName } from './publishChosenPageName';
import type { PublicPageNamePublishResult } from './workflow';

/**
 * Onboarding's Page publish, run after the signed Page is saved so the user is
 * not held on a spinner while relays answer (measured 2026-10-29: ~25 s, most
 * of it waiting on a relay that times out). The outcome lands in the same
 * preferences Settings › Username writes; `publishing` is the in-flight flag
 * the Ready step shows. A transient failure (or a killed app) is retried on
 * the next foreground by `retryPendingPublicPagePublish`.
 */
export const usePublicPagePublish = create<{ readonly publishing: boolean }>(() => ({
  publishing: false,
}));

let inFlight: Promise<PublicPageNamePublishResult> | null = null;

export function startPublicPagePublish(name: string): Promise<PublicPageNamePublishResult> {
  if (inFlight) return inFlight;
  const setPreference = usePreferences.getState().set;
  setPreference('publicPagePublishError', '');
  usePublicPagePublish.setState({ publishing: true });
  inFlight = publishChosenPageName(name)
    .catch((): PublicPageNamePublishResult => (
      { status: 'localOnly', name, reason: 'profile_publish_failed' }
    ))
    .then((published) => {
      applyPublishResult(published);
      return published;
    })
    .finally(() => {
      inFlight = null;
      usePublicPagePublish.setState({ publishing: false });
    });
  return inFlight;
}

function applyPublishResult(published: PublicPageNamePublishResult): void {
  const setPreference = usePreferences.getState().set;
  switch (published.status) {
    case 'ready':
      setPreference('publicPageRegisteredUsername', published.name);
      setPreference('publicPageBindingReady', true);
      setPreference('publicPagePublishError', '');
      setPreference('publicPageRetryAt', null);
      break;
    case 'registered':
      setPreference('publicPageRegisteredUsername', published.name);
      setPreference('publicPageBindingReady', false);
      setPreference('publicPagePublishError', published.reason);
      break;
    case 'nameTaken':
      setPreference('publicPagePublishError', 'name_taken');
      break;
    case 'renameTooSoon':
      setPreference('publicPagePublishError', 'rename_too_soon');
      setPreference('publicPageRetryAt', published.retryAt ?? null);
      break;
    case 'localOnly':
      setPreference('publicPagePublishError', published.reason);
      break;
  }
}

/** Failures a later attempt can fix on its own (network, relays, server). */
const RETRYABLE = new Set([
  'directory_unreachable',
  'server_error',
  'rate_limited',
  'profile_publish_failed',
  'kind0_publish_failed',
]);
const RETRY_MIN_INTERVAL_MS = 5 * 60_000;
let lastRetryAt = 0;

/**
 * Foreground retry of a name/Page publish that failed for a transient reason
 * — onboarding offline, a relay or creds.id outage, an app killed mid-publish
 * (audit 2026-12-10 R1). Without it the name stayed unregistered until the
 * user found Settings › Username, and could be taken meanwhile. Taken names,
 * rename cooldowns and bad requests wait for the user instead.
 */
export function retryPendingPublicPagePublish(nowMs = Date.now()): void {
  const prefs = usePreferences.getState();
  const name = prefs.publicPageUsername;
  if (!prefs.hasCompletedOnboarding || name.length === 0 || inFlight) return;
  if (prefs.publicPageBindingReady && prefs.publicPageRegisteredUsername === name) return;
  if (prefs.publicPagePublishError !== '' && !RETRYABLE.has(prefs.publicPagePublishError)) return;
  if (nowMs - lastRetryAt < RETRY_MIN_INTERVAL_MS) return;
  lastRetryAt = nowMs;
  void startPublicPagePublish(name);
}
