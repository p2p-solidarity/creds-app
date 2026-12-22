# 2026-12-23 — Page format on 2.0.4: other people's Pages

Follows `docs/e2e/2026-12-23-page-format/result.md` (the format itself). That run was on `feat/page-format-2.0.4`,
before #48 and #49; this one is on `2.0.4` after the format commit was moved there and `PersonPage` caught up.

Test Pages: the `new` and `new-night` fragments from that run (web repo test mnemonic), opened as
`https://creds.id/#…` links on the iPhone 18 Pro simulator; fonts from the local web dev server
(`EXPO_PUBLIC_PAGE_FONT_ORIGIN`, dev only).

## Ran

| Check | Result |
|---|---|
| `new-night` (night palette, Classic, island cover) opens as a Page | island cover, Classic, **light status bar** over the dark cover; copy / share icons visible on the dark ground (`scan-night-island-statusbar.png`) |
| `new` (pink, Kai, garden cover, square photo, main button) | garden cover, **square photo** (round before this change), Kai, 合作邀約 button, dark status bar (`scan-garden-square-button.png`) |
| `bun run typecheck && bun run lint && bun run test` (app repo root) | 0 errors, 1329 + 54 pass |
| `bun run verify` (web, branch `2.0.4`) | pass |
| Web `2.0.4` merged into `main` (creds-web #34, after merging `main` in: verify 291 pass, build ok, CF preview pass) | production creds.id serves `/fonts/page/*.ttf`, `woff2` slices and `/covers/*.jpg` with real types; the `new` fragment on creds.id shows garden cover, square photo, Kai (`CredsKai` loaded), 合作邀約 button (`web-prod-garden.jpg`) |

## Not run

- A saved contact's Page (`people/profile/[did]`): it draws the same `PersonPage`, not opened separately.
- Own Page tab with the island cover (same `pageStatusBarStyle` helper), Android status bar, dark mode of the app chrome.
- Publishing a new-format Page and reading it back from Nostr / creds.id.
- The App downloading fonts from production creds.id (the run above used the local web server).
