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
reads that phone with no connection. Open: `creds.id/verify#show=*` in the web AASA, country names, `creds.id/name`
for "shown by".

## C. §17 Invitation codes (L, money)

Defaults from the handoff, confirmed by the owner: three codes per user; accepting gives both sides one month of Pro; the
inviter's months add up to three; a paying user gets the month after the current period; only a new account can
accept, one code per account; a deleted account starting over gets nothing (server keeps a hash of the account key
and device attestation). Invitation codes and their state live in creds-api; when one is accepted, creds-api hands each side one unused
store offer code from a pool the owner uploads (App Store Connect offer codes / Play promo codes), and the App opens
the store's redeem sheet. Pro then comes from the store purchase path that already exists (doc 09). The pool,
its refill and the per-quarter store limits are the owner's to manage.

## D. Smaller

- iPad: Contacts split view (390 list + detail); iPhone Duo: layouts closed / half open / open. Neither is on this
  machine's one-simulator budget by default; run each when its simulator is allowed.
- Share extension (save a link or vCard from other apps): new native targets on iOS and Android.
- Block icon set: waits for the owner to approve a set (handoff "Before release").
