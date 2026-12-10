/** The App's binding of the shared credential answer check: did:web issuers go through the guarded fetch. */
import {
  verifyCredentialAnswer as verifyCredentialAnswerWith,
  type CredentialAnswerContext,
  type CredentialAnswerRejection,
  type Result,
  type VerifiedCredentialAnswer,
} from '@solidarity/shared';

import { guardedPageFetch } from '@/oidc/proofVerifier';

export function verifyCredentialAnswer(
  wire: { readonly vp: string; readonly binding: string },
  ctx: CredentialAnswerContext
): Promise<Result<VerifiedCredentialAnswer, CredentialAnswerRejection>> {
  return verifyCredentialAnswerWith(wire, { ...ctx, fetchPage: ctx.fetchPage ?? guardedPageFetch });
}
