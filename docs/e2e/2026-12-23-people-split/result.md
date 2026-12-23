# 2026-12-23 — People split view (iPad, wide windows)

At ≥ 768 pt the People tab shows the list (390 pt) and the selected person side by side; the three detail screens
(saved Page, declared Page, contact) are embedded as they are, reading their id from the pane, without a back button,
and stay in place after a delete.

## Ran
- iPhone 18 Pro sim, threshold temporarily lowered to 300 / list 150: tapping Alice QA shows her saved Page in the
  right pane, no back button, list beside it (`forced-split-iphone.png`). Threshold restored before commit.
- iPhone at normal width: People tab unchanged (push navigation).

## Not run
- A real iPad simulator (one-simulator budget) and iPhone Duo postures (the app-resizability skill is not in this
  session). Contact and declared panes in the split; deleting from the split.
