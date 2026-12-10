# Result — 2.0.3 open-issue fixes (2026-12-10)

Branch `claude/issues-triage-6a8271` on `2.0.3`; creds-web `fix/issues-34-36-shared-3-3-2` on `2.0.2`; creds-api `fix/pro-license-renew` on `main`. Triage: `docs/ref/notes-issues-2-0-3-triage.md`.

## Ran

| Case | Where | Result | Verdict |
|---|---|---|---|
| #34 web: `/@gimmy` address bar | creds-web dev server (worktree), browser pane | Page loads; `location.pathname` = `/gimmy` | PASS |
| #34 web: viewer QR | same | QR SVG decoded with `BarcodeDetector` → `http://localhost:5741/gimmy` | PASS |
| #34 web: home page copy | same | no `creds.id/@` left; `creds.id/你的名字` shown (two leftovers found and fixed in `feat(home)`) | PASS |
| #34 web: AASA | `bun run build` | generated from shared `RESERVED_NAMES` (321 components, 26 KB), `check-well-known` PASS | PASS (not yet on Apple CDN) |
| #31 Damus NIP-42 | live `wss://relay.damus.io`, throwaway keys, the app's own `openSubscription` | kind 1059 publish → `OK true`; anonymous `#p` read → empty EOSE; no AUTH frame ever sent, no `auth-required` CLOSED | Damus half **BLOCKED** (relay changed since 2026-11-05) |
| App JS bundle | Metro from this worktree | iOS dev bundle builds (HTTP 200, 20.5 MB) | PASS |
| iOS dev client | `expo run:ios` on iPhone 18 Pro sim | built and installed after copying the gitignored `SemaphoreBindings.xcframework` from the main checkout | — |
| Unit + parity | `bun run test` | 1303 + 54 pass (app); shared, notary, creds-api, creds-web suites pass | PASS |

## Not run

- App UI on the simulator: the system 「要在 creds.id 中打開嗎？」 alert for the `credsid://` harness link ignored every injected tap, Return and Home, so the vCard receive sheet (#38), the Nostr-key decision dialog (#29) and the short QR on the Present card (#34 app) were not seen on screen. Covered by unit tests only.
- #38 real scan: needs a camera (iOS and Android device).
- #27: a Play-signed install witnessing and creds.id counting it (needs a Play build + two phones).
- #28: needs creds-api deploy (migration 0007, `NOTARY_PUBKEYS`) + creds-notary deploy, then a real subscription at its 30-day recheck.
- #36: delete account → restore the same key → publish → DM arrives, on app and web (real relays, real account).
- #34: iOS universal link for a short name, Android App Link, an old (2.0.0) app scanning a short QR.
- Android: nothing ran on the AVD this round.
- #30: the device checklist (see the triage note for the sim / device split).
