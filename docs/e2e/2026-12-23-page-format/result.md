# 2026-12-23 — signed Page format (docs/ref/18): proof run

App branch `feat/page-format-2.0.4`, web branch `feat/page-format-2.0.4`, both uncommitted at run time.
Test Pages: ten fragments signed with the web repo's public test mnemonic (`test/support/signedProfileFixture.ts`):
one per old template (only pre-3.6.0 keys) and two new ones (`new`: pink, Kai, garden cover, square photo,
main button, one-colour icons; `new-night`: night, Classic, island cover).

## Ran

| Check | Where | Result |
|---|---|---|
| All 8 old fragments parse under shared **3.5.0** (what 2.0.3 ships) | bun, `feat/ui-redesign-2.0.4` schema | read |
| Both new fragments under 3.5.0 | same | rejected (`page.appearance.font`) — as decided |
| Old cream/ink/journal/gradient/night/mint/sun/minimal open on creds.id | web dev server, Browser pane | Lamplight / Night / Lamplight+Serif / Afterglow / Night / Mist / Lamplight / Blank Page (`web-old-*.png`) |
| New Page on creds.id | same | cover, square photo, name on pink marker, Kai, button, one-colour icons (`web-new-*.png`); `document.fonts` shows CredsKai slices loaded, 0 errors |
| Same 8 old fragments open in the app | iPhone 18 Pro sim, `https://creds.id/#…` link → result sheet | all open, palettes as above (`app-old-*.png`) |
| New Page in the app, saved person's Page | same | matches web: garden cover, square photo, pink marker, Kai (downloaded from the local web server), button, one-colour icons (`app-new-person-page.png`) |
| Owner's old cream Page | app Page tab | Lamplight, brand-colour icons (`app-own-page-old-cream.png`) |
| Editor: Style sheet (6 palettes, 4 free + 2 Pro fonts locked for a free account), Night + Serif, cover sheet → island, Profile sheet → square + main button, icons → one colour | app editor | each applied to the Page at once (`app-style-sheet.png`, `app-cover-sheet.png`, `app-editor-night-island-square-button.png`); Done stays disabled with a button title but no link; afterwards the QA draft was put back |
| Main button opens its link | app | opened solidarity.gg |
| `bun run typecheck && bun run lint && bun run test` | app repo root | 0 errors, 1318 + 54 pass |
| `bun run verify`, `tsc`, `oxlint` | web | 287 pass, contrast 128/128 |

## Not run

- Publishing a new-format Page and reading it back from Nostr / creds.id (only fragment links were used).
- Android, Dark Mode of the app chrome, English copy on device.
- Fonts from production creds.id: the app fetched them from the local web dev server (`EXPO_PUBLIC_PAGE_FONT_ORIGIN`, dev only); nothing is deployed.
- A rare character falling back; a lapsed Pro plan opening a Page with Bold serif / Classic (readers ignore Pro, not exercised).
- The scan-result sheet still draws the old layout (no cover / square / button); it reads the new palette and font. Scanning is handoff §11.
- What 2.0.3 shows for a new-format Page on a real device (schema rejection proven in bun only).
