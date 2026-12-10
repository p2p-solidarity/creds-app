export { parseOidcRequest, type ParsedOidcRequest } from './parseAuthRequest';
export { verifyVcJwt, verifyVpToken } from './proofVerifier';
export type { TrustLevel, VerifiedVc, VerifiedVp, VerifyOptions } from '@solidarity/shared';
export { oidcError, type OidcError, type OidcErrorCode } from './errors';
export {
  requestToken,
  type TokenGrant,
  type TokenResponse,
} from './tokenService';
export {
  fetchCredentialOffer,
  fetchIssuerMetadata,
  parseCredentialOffer,
  requestCredential,
  type CredentialOffer,
  type IssuerMetadata,
  type RequestCredentialOpts,
  type TxCodeSpec,
} from './credentialIssuance';
export {
  buildVpToken,
  type BuiltPresentation,
  type PresentationBuilderInput,
  type PresentationSubmission,
  type PresentationSubmissionDescriptor,
} from './presenter';
export {
  submitAuthorizationResponse,
  type SubmitAuthorizationResponseOpts,
  type SubmitAuthorizationResponseResult,
} from './submitResponse';
