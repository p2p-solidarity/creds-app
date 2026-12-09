# Open issues triage for 2.0.3 (2026-12-10)

Checked against branch `2.0.3` (`e5408ed6`), creds-web `2.0.2`, creds-api `main`. Two independent reads: this session, and Codex (`codex exec -s read-only`, given only the issue text and paths). Gemini: no `gemini` CLI on this machine, so not run.
Kidney 2026-12-10: fix straight after triage, one PR into `2.0.3` at the end, open questions take the recommended answer.

## Ranking

| # | Rank | Mechanism | Verdict (me / Codex) | Who is hit on shipped 2.0.2 | Size |
|---|---|---|---|---|---|
| 27 | 1 core bug | device-attested witness | confirmed / confirmed | Every Play-installed Android user: own-link proof, witnessing others, and the passport L3 statement (`passport/npubBinding.ts:55`) all fail `deviceRejected`. Visible error. | L (deviceproof), 2-line change |
| 28 | 2 core bug | Pro notary + entitlement | confirmed / confirmed | Every Pro user: notary witness published once, then the 30-day recheck deletes the entry (`notary/worker.ts:160`, license ≤7 d). Nothing re-queues it, not even opening the App (`socialProof/flow.ts` renewal never calls the notary). Silent; old witness counts up to 90 d. | L (pro) |
| 29 | 3 core bug | root identity + Nostr key | confirmed / confirmed | Users who switched identity: Page keeps the old `nostr:` claim first; the notary takes the first one (`worker.ts:129`) → wrong npub → 403. Users with a pre-binding nsec import: reactivating the same root silently replaces their Nostr key (`userKey.ts:523-545`). Silent. | L (identity, keychain) |
| 36 | 4 core bug | NIP-17 private exchange | confirmed / confirmed | Deleted-then-restored identities only: empty 10050 stays, nobody can DM them. Silent for them, senders see "not ready". | M (app + web) |
| 34 | 5 feature (owner decided) | Page publish, QR/deeplink | confirmed / partly | Two URL forms shown; short links on iOS open Safari (AASA `/@*` only). Android already claims name-shaped paths (`app.json` `pathAdvancedPattern`). | L (bio marker = witness path, plan 15) |
| 38 | 6 feature (owner decided) | QR scan | confirmed / confirmed | Paper-card vCard QR shows "can't read". Shared `vcf/parser.ts` + `contacts/importer.ts` exist and are reused. | M (parsing seam → tdd) |
| 31 | 7 feature | NIP-17 read path, VP verifier | confirmed / confirmed | Only users whose own 10050 lists just damus (set in another client); wallet VCs issued by `did:web` are dropped. | M+M |
| 32 | 8 docs | docs | confirmed / confirmed | Maintainers only. | S |
| 30 | 9 device checks | all | n/a | Needs Kidney's phones for most items (list below). | — |

## Fix direction (grilled)

- **#27** Add Play app-signing SHA-256 `e804d27f…4bba` (matches live assetlinks and apksigner on vc29) next to the upload key; keep the existing unlisted-digest rejection test; bump shared and re-vendor into creds-web so the viewer counts the new witnesses. Old 2.0.2 installs still can't witness (they verify locally before publishing) until they update.
- **#28** creds-api gets a notary-only refresh: `POST /pro/license/renew {did}` signed by the notary's Nostr key (pubkey already pinned in shared `CREDS_NOTARY_WITNESS_PUBKEYS`; notary and creds-api are on different Cloudflare accounts, so no service binding). It re-checks the store for the purchase bound to that did in `pro_bindings` and mints a license. The notary calls it when an entry is due and its license has expired: `active` → recheck and reschedule; `ended` (no binding / store not active) → drop the entry; transient error → retry next hour, drop after 3 days of failures. (Dropped during the build: re-queuing from the App's own hourly renewal would reset `dueAt` and make the notary witness on every foreground.) Built: creds-api `fix/pro-license-renew` (migration 0007 stores the purchase id), notary `renewal.ts`.
- **#29** One rule for every signing path (`prepareNostrClaimForSave`, `confirmSocialClaim`, store publish): replace all `nostr:npub…` claims with the active one, keep other claims. Root activation with a stored *unbound* nsec that is not this root's derived key: keep it and bind it to this root if this root's own Page (local record) already claims that npub; otherwise leave the key untouched and report `legacyKeyUnbound` so the caller asks the user (keep imported key / switch to this identity's key) before anything is overwritten. A key bound to another root is still replaced (unchanged).
- **#36** `ensureOwnDmRelays({ reopen: true })` is called only after a successful Page publish (App and web). With `reopen`, a fully-read latest list that parses empty is republished as `DM_RELAYS`; a non-empty list is kept; a partial read never writes. Launch / sign-in keep today's behaviour (empty stays closed).
- **#34** One switch: QR, bio marker, share links, input prefixes, AASA and Android filters emit `creds.id/name`; parsers keep accepting `/@name`. AASA lists every site route and the reserved names as `exclude` entries generated from the shared classifier.
- **#38** Scan → parse with the shared vCard parser (extended: 3.0/4.0, folding, escapes, URL, NOTE; size cap 4 KB) → preview → save as an unverified People contact. No network; URLs are only stored, and opening one goes through the existing https guard.
- **#31** Two parts: NIP-42 AUTH on the inbox subscription (sign kind 22242 with the user's key, resubscribe after `auth-required` CLOSED) and `did:web` issuer resolution via `httpsOwnership` guard with `kid` key selection. Both built. Live probe 2026-12-10: relay.damus.io accepts a 1059 (`OK true`) but answers an anonymous `#p` read with an empty EOSE and never sends an AUTH challenge, so the Damus half cannot be met from the client; #31 stays open for that part.
- **#32** Update the seven headers and the truth map to what the code and `docs/e2e` show; name the open device/store checks.

## Product questions (recommended answer taken, per Kidney 2026-12-10)

1. #28 notary → creds-api auth: **notary signs the renew request with its pinned Nostr key** (no new secret to provision). Needs a creds-api deploy plus a notary deploy by Kidney.
2. #28 how long to keep retrying when the store lookup errors: **3 days**, then drop (the user re-queues by opening the App).
3. #29 ambiguous legacy nsec: **never overwrite silently; ask** with two choices (keep imported key / use this identity's key). Keep without asking when the identity's Page already claims that npub.
4. #34 AASA exclusions: **generate from the shared reserved-name classifier**, checked into creds-web, so a new reserved name can't open the App.
5. #31: **do both halves in this round but last**; if time runs out, ship the rest and leave #31 open.

## #30 device checklist split

Sim / AVD can run: cold launch publishes 10050 + DM receipt, request expiry/decline screens, phrase-restore of the Page, merged-contact batch delete, Android avatar save error UI, Bluesky deletion with real test accounts.
Needs Kidney's real devices: two-phone witness + creds.id count, real passport NFC → L3 and private presentation, replacement-phone / reinstall iCloud and passkey restore, Play-signed Drive restore and "Sync incomplete", airplane-mode two-phone scan, VoiceOver reorder/delete.
