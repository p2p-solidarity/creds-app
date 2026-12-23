# 2026-12-23 — Proofs in person (handoff §14, docs/ref/19 B)

Built: shared `shownProof` (statement, `creds.id/verify#show=…` link, device key record, `verifyShownProof`; shared
3.9.0); Present row (Page | Human | Age | Nationality | Sex | Name, only with a saved passport, proofs combine, one
Face ID before the first proof, code renewed every 50 s and gone when the tab loses focus); `/scan/proof` result screen
(results, shown by, source, time; expired; could not verify; connection needed); scanner and link routing.

Measured first (phase 0): an App Attest attestation is 7.2 kB of base64 — no still code holds it. So the code carries
the statement and the signature only (498 characters for four results with an iOS-sized signature, a version 17–18
code at level M), and the holder publishes the attestation once as a nostr event (kind 30078, `d=creds.devicekey`).
A reader needs a connection the first time it meets a phone and none after that.

## Ran

| Check | Result |
|---|---|
| `packages/shared` `shownProof.test.ts` (old code, future-dated, unsigned, no device key, tampered, another account's key, extra field, chip not passive-auth, size) | 11 pass |
| iPhone 18 Pro sim, zh-Hant, simulated passport: Present shows the row; Age / Sex / Name dimmed (the simulated chip has none) | `show-human.png` |
| Tap Human → passcode prompt (no Face ID enrolled) → code, 0:50 countdown, "未簽署" note (no App Attest on a simulator) | `show-human.png` |
| Add Nationality: no second prompt, title "真人 · TWN", "2 項證明" | `show-two.png` |
| Reader, code signed 10 min ago | "QR 已過期" + 重新掃描 (`read-expired.png`) |
| Reader, fresh code with no signature | "無法驗證" (`read-unsigned.png`) |
| Reader, fresh code with a junk signature, holder unknown: relays asked, no record | "無法驗證" + 再試一次 (`read-no-device-key.png`) |

Reader codes were made by a script and opened as `solidarity://scan/proof?code=…`, not through the camera.

## Not run

- A verified result: needs two real phones (App Attest / Key Attestation) and a real chip. The result screen with
  rings, "已驗證" and the three rows has not been seen on screen at all.
- Publishing and fetching the device key record between two phones; the repeat read with no connection.
- The camera path, the universal link (creds.id AASA has no `/verify#show=*` yet), Android, English, dark, metal
  Present backgrounds, small phones, iPad.
- Renewal at 0:00 was not waited for; Face ID denied.

## Differs from the mock

- Nationality reads as the three-letter code (TWN), not a country name: the app has no country-name table.
- "Shown by" is the short npub and opens that person's Page; the mock shows `creds.id/name`.
- No creds mark in the middle of the proof code (it is level M to stay small); the result screen is on the plain
  page ground, not the gradient.

## After merging 2.0.4 (PR #50) — 2026-12-23

`PresentScreen.tsx` conflicted with the PM branch (cover background, surface schemes). Resolved: header
actions keep `scheme`, the share button still hides while a proof shows, and the proof row and countdown
use the Page palette's text colour on a cover.

Run on the iOS simulator (iPhone 18 Pro, zh-Hant), merged tree:
- Present, plain background: Page QR, publish button and the proof row all on screen. PASS
- Human → passcode sheet → closed with ✕: stays on the Page, no code shown. PASS (cancel path, first run)
- Reader with an old code: "QR 已過期". PASS
- `bun run typecheck && bun run lint && bun run test`: exit 0, 1337 unit + 54 parity pass.

Not run after the merge: a proof code on screen (the passcode was not entered this time), the cover and
metal backgrounds with the proof row, dark, English, Android, two real phones.
