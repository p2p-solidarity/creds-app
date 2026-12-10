/**
 * The App's binding of the shared VC / VP verifier (`@solidarity/shared` vc/):
 * a did:web issuer document is read through the guarded public fetch
 * (`profile/httpsOwnership.ts`), loaded only when one is needed.
 */
import {
  verifyVcJwt as verifyVcJwtWith,
  verifyVpToken as verifyVpTokenWith,
  type PageFetch,
  type VerifiedVc,
  type VerifiedVp,
  type VerifyOptions,
} from '@solidarity/shared';

export const guardedPageFetch: PageFetch = async (url) => {
  const [{ fetch }, { createPublicPageFetch }] = await Promise.all([import('expo/fetch'), import('@/profile/httpsOwnership')]);
  return createPublicPageFetch(fetch)(url);
};

export function verifyVcJwt(jwt: string, opts: VerifyOptions = {}): Promise<VerifiedVc> {
  return verifyVcJwtWith(jwt, { ...opts, fetchPage: opts.fetchPage ?? guardedPageFetch });
}

export function verifyVpToken(vpJwt: string, opts: VerifyOptions = {}): Promise<VerifiedVp> {
  return verifyVpTokenWith(vpJwt, { ...opts, fetchPage: opts.fetchPage ?? guardedPageFetch });
}
