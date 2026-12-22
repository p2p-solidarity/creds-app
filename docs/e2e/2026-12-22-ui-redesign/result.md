# UI redesign (creds-design `uiux-2026-12` handoff), app half — 2026-12-22

Branch `feat/ui-redesign-2.0.4` from `2.0.4`. The version was already 2.0.4 in `package.json`, `apps/expo/package.json` and `app.json`.

## Ran (iOS Debug build, iPhone 18 Pro simulator)

Local test data, publishing stubbed out, no name claimed. The seed script was removed afterwards.

| Check | Result |
|---|---|
| Page, Present, Contacts, Settings, editor, light and dark | drawn as designed; dark status bar and tab bar contrast fixed on the way |
| The four tabs and a contact in English | fits |
| Contacts: month groups, tag filter, recent updates, account icons, empty scene | drawn |
| Select two people (one Page, one contact) → tag → relaunch → filter | both kept the tag |
| Person with a Page, person without, ⋯ sheet, note sheet | opened |
| 新增 sheet: platform → link step → back to the menu → add a text block | works; the block toast showed |
| Style sheet, add-contact sheet | opened |
| `typecheck`, `lint`, `test` from the root | 0 errors; 1317 unit + 54 parity pass |

Screenshots stay local: `01-light-and-en`, `02-dark`, `03-sheets`.

## Not run

- Android: not built or opened (solid tab bar, system back, sheets).
- iOS before 26 (blur tab bar), iPad, a real device, Reduce Transparency, VoiceOver.
- Publishing, the published screen, verified arcs on a real link, saving a note, adding an account, merge, delete, vCard export, private messages and passport rows with real data.
- 1,000 contacts scrolling.

## Left out of this branch

- Page format: cover image, avatar shape, main button, six palettes and six fonts, icon colour. Needs the owner's palette names and mapping, and website support. Covers are the marker colour until then; the eight old templates map to a marker for display only.
- The creds.id website still has the old layout, so visitors do not see this one.
- Passport no longer publishing by itself (§12), proofs in person (§14), Threads (§15), website verification (§16), invitation codes (§17), share extension, scanning redesign (§11), save to phone contacts, met place.
- Block icons are SF Symbols placeholders; the handoff wants the owner to approve the set.

## Changed besides the look

- `saveContact` validates before writing. An invalid email used to save and then fail to load, dropping the contact from the list.
- Saved Pages gain device-only `tags` and `savedAt`; older entries fall back to `verifiedAt`.
- vCard export includes account URLs.
