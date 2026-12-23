# 2026-12-23 — Marker alignment, passport intro, list / orphan cleanup

## Changed
- `MarkerText`: the stroke no longer pins itself to the top of a row (`alignSelf: 'flex-start'` → an outer row
  that sizes it in a column and lets a row centre it); 8 pt left/right and 2 pt top/bottom around the words.
- Settings › Passport with no passport: a small page in the passport look (chip art on the passport glow, pink
  marked title, what it proves / what stays on the phone / what is published, scan button, chip note) instead of
  one button.
- Open-source licenses (~800 rows): SectionList → one FlashList v2 of headers and rows.
- People tab is full-bleed so the iPad split gets the whole window (it sat in the 680 pt column).
- Orphans removed: `DecorativeBlobs`, `PageItemsPreview`, `avatarRadius`, `blockRowStyle`, `useContentWidth`,
  `useSortedProfileSnapshots`, five unused person-detail helpers, two unused strings (the three unused `security.prompt.*` stay: a test requires a prompt for every gated action).

## Ran (iPhone 18 Pro sim)
| Check | Result |
|---|---|
| Settings › Appearance sheet, before | selected option's marker at the top of the row, check mark centred (`marker-before-appearance-sheet.png`) |
| After | marker on the row's centre line, text 13 / 12 px from the stroke's top / bottom (`marker-after-appearance-sheet.png`) |
| Settings rows (未設定, 關閉), Page name marker (黑體, 明體), People tag filter | centred, wider padding |
| Settings › Passport after removing the simulated passport, light and dark | intro page (`passport-intro-light.png`, `passport-intro-dark.png`) |

## Not run
- The licenses list after the FlashList change; the iPad split at real width; Android; English copy on screen.
