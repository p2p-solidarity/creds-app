# 2026-12-26 — merge contacts as two cards (#52), and the 2.0.5 copy (#54)

Branch `feat/merge-contacts-sheet` off `2.0.5`. iOS simulator iPhone 18 Pro, QA test data, the installed 2.0.4 debug
build with this branch's JS (no native change since).

## Ran

| Case | Result |
|---|---|
| Contact › ⋯ › Merge, no same-name Page: list in the sheet, pick one, two cards, Merge (zh-Hant) | PASS: lands on the Page, back goes to the list, the pair shows once |
| Page › ⋯ › Merge with one same-name contact: the two cards at once (English) | PASS |
| "Not the same person" | PASS: nothing merged, back to the list; the pair is not suggested again (sheet and Contacts card), still pickable by hand |
| Merge from the Page side, then relaunch | PASS: still merged |
| Unmerge after either merge | PASS: both entries back |
| Tap outside closes without merging | PASS |
| Dark, English | PASS, taken before the left button was widened |
| "Not the same person" keeps its 16pt size after widening (English, light) | PASS |
| #54 copy: palettes (both languages), plan and music (zh-Hant), form (English) | PASS; "Moonstone" shrinks a step below the other five names |

## Not run

- Android, iPad / the split view, small iPhones, VoiceOver.
- The sheet with no candidates at all, and "Not the same person" when the pair was the only candidate (it closes).
- #54: the green-check hint (needs a real phone), the empty pending-cards screen, the terms screen.
