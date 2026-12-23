/**
 * Deep-link handler — wires the pure parser (./parser) into expo-router.
 */
import { router } from 'expo-router';

import { resolveProfileByHandle } from '@/handles/resolveProfile';
import { resolveProfileByNpub } from '@/nostr/resolveProfile';
import { shortNpub, pageAddressOf } from '@/scan/pageAddress';
import { presentVerifiedPageResult, resolveVerifiedPage } from '@/scan/verifiedPageResult';
import { verifyFragment } from '@/scan/verifiedPageHandler';
import { isDeveloperOnlyDeepLinkKind } from '@/scan/technicalFlowGate';
import { pushToast } from '@/feedback/toast';
import { translate } from '@/i18n';
import { usePreferences } from '@/settings/preferences';
import { presentWebSignEntry } from '@/websign/pendingRequest';

import { parseDeepLink, type DeepLinkRoute } from './parser';

export type { DeepLinkRoute };
export { parseDeepLink };

/** Side-effecting handler — call from a `useLinking()` listener. */
export function handleDeepLink(raw: string): DeepLinkRoute {
  const developerMode = usePreferences.getState().developerMode;
  // Dev mode also admits `DEV_PRODUCT_HOSTS` (05-spec §8-B mechanism) so a
  // pre-launch domain's link surface stays testable before launch.
  const route = parseDeepLink(raw, { devProductHosts: developerMode });
  if (!developerMode && isDeveloperOnlyDeepLinkKind(route.kind)) {
    // Keep the parsed result available to callers for logging, but never let
    // a regular-user deep link mount a protocol consent/issuance/signing UI.
    return route;
  }

  switch (route.kind) {
    case 'card':
      router.push({ pathname: '/people/[id]', params: { id: route.cardId } });
      break;
    case 'groupInvite':
      // Groups were frozen and their screens removed (10 §5); an old
      // invite link says so instead of opening nothing.
      pushToast(translate('deeplink.groupsRetired'), 'info');
      break;
    case 'oidc':
      router.push({ pathname: '/oidc/consent', params: { q: route.query } });
      break;
    case 'credentialOffer':
      router.push({ pathname: '/credentials/offer', params: { q: route.query } });
      break;
    case 'verifiedProfile':
      // Same local-only verify pipeline the scanner uses, presented through
      // the same screen: `ScanResultRoutes` opens `app/scan/page.tsx` when
      // the store fills, so no route push here.
      presentVerifiedPageResult(verifyFragment(route.fragment), false);
      break;
    case 'verifiedPointer': {
      // Short `#nostr:<npub>` form — open the sheet in its loading state,
      // paint the first relay's verified page, then swap in the resolved
      // verdict (or an honest unreachable/notFound/bindingMismatch).
      // Fire-and-forget: the sheet is store-driven, so it doesn't matter that
      // `handleDeepLink` returns before resolution completes.
      // `resolveProfileByNpub` never throws.
      resolveVerifiedPage({ address: shortNpub(route.npub), scanned: false }, (onInterim) =>
        resolveProfileByNpub(route.npub, { onInterim }));
      break;
    }
    case 'verifiedHandle': {
      resolveVerifiedPage({ address: pageAddressOf(route.handle), scanned: false }, (onInterim) =>
        resolveProfileByHandle(route.handle, { onInterim }));
      break;
    }
    case 'siteVerify':
      router.push({ pathname: '/site-verify', params: { req: route.request } });
      break;
    case 'shownProof':
      router.push({ pathname: '/scan/proof', params: { code: route.code } });
      break;
    case 'webSign':
      // App↔Web per-action signing (research §4, G3). Stage the request (or an
      // honest decode error) and open the consent review screen. The review
      // screen does the verify + per-field diff + Face-ID-gated root sign; the
      // web session signature never proves origin, so the diff is the boundary.
      presentWebSignEntry(route.request);
      router.push('/websign/review');
      break;
    case 'unknown':
      break;
  }
  return route;
}
