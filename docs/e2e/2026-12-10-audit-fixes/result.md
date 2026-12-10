# Audit fixes — what ran (2026-12-10)

Findings: `docs/ref/notes-audit-2026-12-10.md`. App branch `fix/audit-2026-12-10` (from `2.0.3`), creds-api `fix/nip05-recover-anchor` (on top of `fix/disable-id-recover`), creds-web `fix/audit-2026-12-10` (from `2.0.2`).

## Ran

| What | Where | Result |
|---|---|---|
| `/id/recover` + new `/id/recovery`, real Worker (`wrangler dev --local`, local D1 with migrations 0000–0008), NIP-98-signed requests | creds-api worktree, `backend-recover-local.log` | PASS. Holder registers 200 → the 2026-12-09 attack body 403 `not_enrolled` → new body without enrollment 403 `not_enrolled` → stranger enrolls someone else's record 403 `pubkey_mismatch` → holder enrolls a record that isn't theirs 403 `pubkey_mismatch` → holder revokes 200 → directory still maps the name to the holder. |
| creds-api unit + route tests | `bun test` (146) + `tsc --noEmit` | PASS. Includes the audit takeover (self-signed old record listing the victim npub → 403, row untouched), enrollment-revoked/replaced snapshot, releaseName pinning, single-use enroll event, TXT-only resolution. |
| creds-web | `tsc`, `oxlint`, `bun test` (277), `bun run build` | PASS |
| App boots on iOS sim (iPhone 18 Pro, debug client + Metro from this branch) | `01-ios-boot-onboarding-zh.png` | PASS: full bundle, boot log clean through `show-app:boot-complete`, onboarding renders (zh-Hant). Only proves no crash/import error at boot. |
| App repo verify | root `bun run typecheck && bun run lint && bun run test` | PASS: typecheck clean, lint 0 errors (172 existing warnings), unit 1308 pass, parity 54 pass |

## Not run

- **iOS, every changed screen.** The shared simulator sits mid-onboarding with no identity. Finishing it would register a real name on production creds.id, and the delete-account escape would wipe the sim's keys, so neither was done. Not seen on screen: the witness section (directory-down note + Retry, name-rebound note, "Witnesses: N"), the unreadable-profile gate, the delete-account phone-only button, the credential trust labels, and the OID4VP consent host (developer-only and reachable only by scanning a QR).
- **Android**: nothing ran. The Android revocation path (`viewerDeviceTrust`) has only been read and typechecked; no real Android witness was checked against Google's list.
- **Foreground publish retry (R1)** against a real offline → online transition.
- **Notary (C4)**: typechecked and its existing tests pass. No batch ran against relays.
- **Recovery success path on a real domain**: needs a `_did.<domain>` TXT we control. Covered only by unit tests with an injected resolver.
- **Web viewer in a browser**: the revocation-unavailable state was not seen in a browser.
- Light/dark: not checked.
