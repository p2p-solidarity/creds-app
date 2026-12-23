# 2026-12-24 — rest of the handoff: block icons, shown-proof names, web follow-up, iPhone Duo

Branch `2.0.4`. iOS simulator iPhone 18 Pro, zh-Hant, QA test Page with a simulated passport.

## Ran

| Case | Where | Result |
|---|---|---|
| Nine block icons on the add sheet (`block-icons-add-sheet.png`) | iOS simulator | PASS: all nine draw, Pro tags in place |
| Present on a cover background with a saved passport (`present-cover-with-passport.png`, PR #53) | iOS simulator | PASS: art, code, name, Publish, proof row, no overlap |
| `creds.id/verify#show=…` without the App says to scan with the App | web dev server, browser | PASS (zh-Hant) |
| AASA carries `/verify` + `#show=*` | `bun run build` in the web repo, `check-well-known` | PASS |
| Country names: TWN → 台灣 / Taiwan, D → Germany, unknown code stays | throwaway bun script | PASS |
| Shared: creds.id name in the statement, invalid name left out | `bun test test/shownProof.test.ts` (12 pass) | PASS |

## Not run

- The reader's result screen with a country name and a confirmed `creds.id/name`: needs a verified code, so two real
  phones. The name check against creds.id has not run against the live service.
- The holder's proof title with a country name on screen: the simulator asks for the phone passcode, not entered.
- iPhone Duo, every posture: no Duo simulator on this machine. The split view from 640pt and the 44% list were sized
  from the device profile (open 669 x 951pt, closed 466 x 678pt) and have never been drawn at those sizes.
- iPad after the split change (768pt and up is meant to be unchanged), Android, English, dark.
- The universal link on a phone: the web change is on the web repo's `2.0.4`, not deployed.
- Web lint: `bun run lint` fails on two errors that were there before (`widget.ts:201`, `SiteVerifyPage.tsx:1`).

## iPhone Duo: what was read, not changed

- Launch screen declared (`UILaunchStoryboardName`); iPad lists all four orientations; `UIRequiresFullScreen` is
  present and `false`.
- iPhone orientations are portrait and upside down only. `ModalSheet.tsx:66` picks the sheet style from
  `Platform.isPad`, which an open Duo does not match.
- No half-open layout: React Native gives no hinge or posture value to lay out against.

## Proof icons (same day)

Five proof marks (Human, Age, Nationality, Sex, Name) drawn in the block icons' set; the Page keeps its avatar. Discs
got a hairline edge so they read on a Page-coloured ground.

- Present, cover background, saved passport (`proof-icons-present.png`), iOS simulator, zh-Hant: PASS, all five draw,
  unavailable ones dimmed.
- Not run: the marks at 28pt on the reader's result screen (needs a verified code), a selected proof disc (passcode
  not entered), metal and dark grounds, Android.
