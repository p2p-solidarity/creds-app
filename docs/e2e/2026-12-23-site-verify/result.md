# 2026-12-23 — Website verification (handoff §16, docs/ref/19 A)

Built: shared `siteVerify` (request link, answer, gift wrap from a throw-away key, `verifySiteAnswer`); App
`creds.id/verify#req=…` → consent screen (site, question, what goes / does not), Face ID, answer signed with a
device key attested for that answer only; web `verify.js` tag (gate, QR on computers, button on phones, both on
tablets, survives reloads, renews every 5 min), `verify-server.mjs` (level-2 `checkCredsAnswer` / `newCredsNonce`),
`/verify` install page, `verify.md` for agents; AASA routes `/verify#req=*` to the App. Person-to-person passport
requests are hidden (code kept).

## Ran

| Check | Result |
|---|---|
| shared tests incl. `siteVerify.test.ts` (wrong site / request / question, out of window, notary, junk proof, extra field, unlinkable wraps) | 635 pass |
| Demo shop on `http://localhost:5799` with `verify.js` in the Browser pane | gate with QR (`web-gate-qr.jpg`) |
| Same request opened in the App (iPhone 18 Pro sim, simulated passport) | consent screen: localhost:5799, "Is your nationality TWN?", gives "Yes", not name / birth date / number / account (`app-consent.png`) |
| Approve + Face ID | "Sent" (`app-sent.png`) |
| Page | received the answer over public relays, opened it, verified it and **refused** it as unverified (no App Attest on a simulator, simulated chip) (`web-gate-refused-unverified.jpg`) — the fail-closed path |
| Web `bun run verify`, `bun run build` (verify.js 78 kB gz, verify-server.mjs 71 kB gz) | pass |

Found and fixed during the run: React Native's `URL` has no working `hash` / `origin` (parse by string and regex);
expo-router drops a `#` inside a param (pass only `req`).

## Not run

- A verified yes: needs a real phone (App Attest / Key Attestation) and a real passport chip.
- The universal link from production creds.id: the AASA change ships with this web deploy; the run used the App's
  own scheme. Phone-only flow (button → App → back to the waiting tab), tablets, Android.
- Level 2 against a real server; the `over18` question (the simulated chip has no readable birth date).
