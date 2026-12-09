# Account deletion: Bluesky PDS record + OAuth revoke (issue creds-app#25)

## Ran
- `revokeAtprotoSession` against live `https://bsky.social` with a throwaway session (random tokens, fresh DPoP key, no real account): AS metadata → `revocation_endpoint` → `POST /oauth/revoke` 400 (`use_dpop_nonce`) → retry with nonce 200, for refresh then access token; local session cleared; a second call reports `nothing`. Log: `revoke-proof.log` (gitignored next to this file).
- `bun test` runner rules (`accountDeletion.test.ts`): revoke runs only after every other server step; `manual` does not hold back the wipe.
- Existing atproto suites (138 tests) after moving `putProfileRecord` onto the shared DPoP-nonce write helper.

## Not run
- `com.atproto.repo.deleteRecord` against a real PDS with a real session (needs a connected Bluesky test account).
- The Delete account screen on iOS / Android (new rows, "Do it in Bluesky" status, manual note in en / zh-Hant): a run deletes a real identity on creds.id.
- Expired-session path (`invalid_grant` → `manual`) against a real AS.
