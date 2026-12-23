# 19 — What is left of the 2026-12 redesign (2.0.4)

Source: `creds-design` `uiux-2026-12/handoff/HANDOFF.md`.

**Decisions (Kidney, 2026-12-23):** §16 as the handoff proposes (one link, relay, one-time key; tag + agent file +
server check), built first. §17 with the default rules; the free month goes out as **store offer codes** (App Store
subscription offer codes, Google Play promo codes) handed out by creds-api, not as a server-side grant. iPad Contacts
split, the share extension and **iPhone Duo** layouts are in 2.0.4 too.

Done on `2.0.4` so far: §1–13 screens, §12 publish choice,
§15 Threads, Page format (doc 18), font alignment, motion pass. This plan covers what remains. Each L item gets its
own phases, each phase ends with a real run; security paths (passport, signing) follow the repo's L rules.

## A. §16 Website verification (L, security path) — first

Proposed architecture from the handoff, kept: one link `https://creds.id/verify#req=…` (phone: button, computer: QR),
the App signs a yes/no answer and encrypts it to the page's one-time key, the page listens on a relay and opens itself.

| Piece | Where | Notes |
|---|---|---|
| Request / answer format | `packages/shared/src/siteVerify/` | version, question (`over18` \| `nationality:XXX` \| `human`), origin, nonce, one-time X25519 key, expiry 5 min. Answer = yes/no + origin + nonce, signed by the phone's attested device key, no stable identifier (fresh key per answer, no did). |
| Relay channel | reuse NIP-17 gift wrap from `privateExchange` | to the one-time key; the page subscribes before showing the link. |
| `verify.js` | `airmeishi-web/public/verify.js` | the tag: button on phones, QR on computers, both on tablets; keeps key + request across reloads (sessionStorage). |
| `verify.md` | `airmeishi-web/public/verify.md` | instructions for AI agents; level 1 (tag) vs level 2 (server check). |
| Server check | `@creds/verify` (tiny package from shared) | `checkAnswer(answer, { origin, nonce })`. |
| Install page | creds.id `/verify` (without `#req`) | pick condition, live preview, copy the agent line or the tag. |
| App consent | `app/verify/site.tsx` | site name + domain, what is asked / given / not given, Face ID, decline; no passport → offer to scan. Hide person-to-person passport request entry points (keep code). |

Phases: 1 shared format + tests (failure modes: wrong origin, replay, expired, tampered, answer linkable across sites)
→ 2 App consent + answer over relay, run from a local test page → 3 `verify.js` + install page + `verify.md`
→ 4 server package, level-2 sample. Docs state: an adult can scan for a minor; no legal-compliance claim.

## B. §14 Proofs in person (L, security path) — reuses A

Row on Present (only with a saved passport): Page \| Human \| Age \| Nationality \| Sex \| Name; proofs combine, Page does not.
The code is an A-style answer with no known reader: the QR carries the signed statement itself plus a 60 s expiry and
renews; the scanner shows each result, source, signer and time, never more than selected. Measure first (phase 0): size
of 1–4 combined results in one still code at level M, and whether the reader needs a connection (it should not).
Sex is read from the chip but dropped today (`src/passport/privateClaims.ts:63`); it is added only to this format.

**Built 2026-12-23** (`docs/e2e/2026-12-23-shown-proof/result.md`), not yet run between two real phones. Phase 0
answer: the attestation alone is 7.2 kB, so the code carries statement + signature (about 500 characters for four
results) and the reader fetches the holder's device key record once (nostr kind 30078, `d=creds.devicekey`), then
reads that phone with no connection. Added 2026-12-24 (shared 3.10.0): the statement carries the holder's creds.id
name, shown as "shown by" only after creds.id confirms it belongs to that account (kept afterwards); nationality
reads as a country name; the web AASA opens `creds.id/verify#show=*` in the App and the page says so otherwise.

## C. §17 Invitation codes — deferred (Kidney, 2026-12-24)

Not in the App for 2.0.4: no invitation screen, no code entry, nothing in creds-api for it yet. It comes back later
as a web flow. What was learned, for then: unlocking Pro from the App's own code breaks App Store guideline 3.1.1, so
the month has to come from store offer codes; Apple allows one code per offer per customer (three months for an
inviter needs three one-month offers); Play promo codes are free trials and custom codes are for new subscribers
only; a store free month rolls into a paid subscription unless cancelled.

## D. Smaller

- iPad: Contacts split view (390 list + detail); iPhone Duo: layouts closed / half open / open. Neither is on this
  machine's one-simulator budget by default; run each when its simulator is allowed.
- Share extension (save a link or vCard from other apps): new native targets on iOS and Android.
- Block icon set: drawn as one set (`src/components/icons/BlockIcon.tsx`), approved by the owner 2026-12-24. The
  proof marks on Present are in the same set (`shownProof/ProofGlyph.tsx`); the Page keeps its avatar.
