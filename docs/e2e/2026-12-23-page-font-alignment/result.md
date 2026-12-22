# 2026-12-23 — Page fonts sit level

Kidney: some fonts shifted the whole Page up or down and sat off-centre.

Cause: the five faces' own line boxes ran from 1.12 em (Kai, Rounded) to 1.44 em (Serif, Bold serif), with 'H' and
'中' up to 0.08 em off the box's middle. `scripts/page-fonts.py` (web) now gives every face Inter's line box (1.21 em,
the App's and the website's own text) with 'H' and '中' centred; after the rebuild every face is 1.21 em and within
0.015 em of centre. The App keeps fonts under a versioned name (`<face>.v2.ttf`), so phones that kept the old files
fetch the new ones. The same run found two downloads of one face racing ("Destination already exists",
CTFontManagerError 101); a face now has one download and one registration at a time.

## Ran (iPhone 18 Pro simulator, fonts from the local web dev server)

| Page font | Result |
|---|---|
| Sans, Serif, Rounded, Kai, Bold serif, Classic (same Page, pink, main button) | name centred on its marker, button text centred, bio and button at the same height as Sans (`font-*.png`) |
| Fresh font folder | all five `.v2.ttf` downloaded once, no warnings |
| Web `bun run verify`, app typecheck + lint | pass, 0 errors |

## Not run

- Android, the website on Windows (reads the typo metrics, set the same).
- Production creds.id until the web change is merged and deployed.
