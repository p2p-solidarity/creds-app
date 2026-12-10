# Finish 2.0.3 — what ran (2026-12-10)

What changed and why: `docs/ref/notes-audit-2026-12-10.md` § "Finish 2.0.3". App on `2.0.3`; creds-api p2p-solidarity/creds-api#8; creds-web p2p-solidarity/creds-web#28.

## Ran

| What | Where | Result |
|---|---|---|
| Recovery wire, real: the app's shared client (`packages/shared/src/nip05/recovery.ts` + `registerNip05Name`) → creds-api from PR #8 under `wrangler dev --local` (D1 migrations 0000–0008), NIP-98 signed, real DoH for the TXT check | `recovery-wire-local.log` | PASS, 10/10: register → status `notEnrolled` → unknown name `notFound` → enroll by a stranger with the holder's record `pubkey_mismatch` → enroll by the holder with no `_did.example.com` TXT `binding_not_transferred` → bad domain `invalid_domain` (nothing sent) → revoke by stranger `not_holder` → revoke by holder ok → recover by a new key `not_enrolled` → directory still maps the name to the holder |
| creds-api | `bunx tsc --noEmit`, `bun test` | PASS, 151 (new: redirect dropped after the target is recovered to another key; `GET /id/recovery`; bind race + cooldown takeover; non-Pro SKU mints nothing) |
| creds-web | `tsc --noEmit`, `oxlint`, `bun test` | PASS, 277 |
| App boots on iOS sim (iPhone 18 Pro, installed debug client + Metro from this branch; this worktree's own `node_modules`) | `01-ios-boot-onboarding.png` (mid-branch, Metro logged `show-app:boot-complete`), `02-ios-boot-final-commit.png` (final commit) | PASS: full bundle, onboarding renders (zh-Hant) both times. Proves no import/boot error from the new storage, recovery and verifier code. The app container has `Documents/mmkv/solidarity` + `.crc` and no `mmkv-unreadable/` — the path the D2 move-aside targets, and it did not fire with the key present. |
| App repo verify | root `bun run typecheck && bun run lint && bun run test` | PASS: typecheck clean, lint 0 errors (180 existing warnings), unit 1317 pass, parity 54 pass |
| Independent read | Codex read-only, task `task-mxh8ur7y-5yv4wx` | 7 medium + 3 low findings; all fixed in this branch except the `/id/history` read-time race (follow-up, see the note) |

New tests (security / parsing seams only): shared `nip05Recovery.test.ts` (wire, denial mapping, answer binding), `certChainConstraints.test.ts` (built chains; each check red without its fix), `proofVerifierSdJwt.test.ts` (KB-JWT signer, typ, sd_hash, stale, nonce, cnf), `proLicense.test.ts` (SKU), app `nip05Workflow.test.ts` (register before relays).

## Not run

- **Name Recovery screen on the simulator.** The headless simulator here has no Simulator.app window, the sim tool refuses text entry (paste guard), and the Metro inspector rejected the CDP client. So no screenshot of Protect / Recover / enrolled / revoke states, and the R3/R4 onboarding copy (taken / reserved / tombstoned, the new taken sheet) was not seen on screen. Getting past onboarding would also register a real name on production creds.id.
- **Enroll and recover success paths**: need a domain whose `_did` TXT we can set (Kidney's DNS). Only the denials above ran for real; success is covered by creds-api unit tests with an injected resolver.
- **creds-api PR #8 is not deployed**: production has `POST /id/recovery` but not `GET /id/recovery`, so the app's status read 404s until it ships; the app shows its error state, not "not enrolled".
- **#28 real store renewal** (purchase → 30-day notary recheck → `/pro/license/renew`): Kidney's store accounts.
- **Android**: nothing built or run. The Kotlin DS-cert/SOD change in `HybridNfcPassport.kt` was not compiled; the passport read needs a real chip anyway.
- **D2 move-aside**: not run (needs a store restored without its key; doing it on the shared sim would wipe its Keychain).
- **C5 / C14 / C15 / C12 / C13** behaviour: typechecked and unit-suite green only; each needs a passport, a did:web issuer outage, relays timing out, a creds.id outage, or a Pro purchase.
- **WebSign superseded message** (creds-web) not seen in a browser.
- **#30**: none of its checks can run here — each needs physical phones (App Attest, NFC chip, camera, airplane mode, Play-signed build, passkeys, real Bluesky accounts). See the comment on the issue.
- Light/dark and `en` copy: not checked on screen.
