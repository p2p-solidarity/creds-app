# 2026-12-23 — smoother 2.0.4: motion back, passport fixes

## Changed

- Page (own, scanned, saved person): identity, main button, accounts and blocks fade up one after another (`fadeUpIn`, 40 ms apart; Reduce Motion keeps the fade only).
- Contact detail (`PersonHeader`): each part fades up in turn, as 2.0.3's person screens did.
- Tab bar: the marker fades in behind the new tab and its icon lifts 1.04 then settles; first mount does not animate.
- Present: switching online / offline brings the new code in with a small zoom-fade.
- Passport: each step slides in from the right and the previous one fades out.
- Passport: a Light / Dark switch no longer restarts the flow (the screen is left out of the theme remount and repaints by reading the scheme).
- Passport: scanning a passport that is already saved asks "Replace saved passport?" and states that "Count me as a real person" turns off; before, it stopped with "already saved" and Rescan in Settings could never work.

## Ran (iPhone 18 Pro simulator, developer mode + simulated NFC)

| Check | Result |
|---|---|
| Own Page after the change | same spacing as before (no empty wrappers) |
| Passport: manual entry → chip step, then switch to Dark | stays on the chip step, repainted dark (`passport-nfc-after-dark-switch.png`) |
| Passport: save, then the same passport again | second save asks to replace (`passport-replace-confirm.png`); Replace saves, Settings › Passport shows one passport (`passport-settings-one-passport.png`) |
| Contact detail | all parts laid out as before (`contact-detail-layout.png`) |
| No-NFC screen | shows "此裝置不支援 NFC" with Done |

## Not run

- The motion itself is not captured (screenshots only); the tab bar was not tapped (the dev LogBox banner covers it).
- Real passport, real NFC, Android, Reduce Motion on.
- Replace with "Count me as a real person" on (needs a real chip, so a publishable statement).
