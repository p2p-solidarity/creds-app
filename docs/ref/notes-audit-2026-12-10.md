# Audit of the 2.0.3 app — 2026-12-10

Scope: branch `2.0.3` at `d32d021f` (#39 merged), read from a detached checkout. App `apps/expo`, `packages/shared`, `apps/notary`; creds-api `../airmeishi-backend` (`main`, `a388514`); web `../airmeishi-web` (`2.0.2`) only where the app depends on it. Read-only: nothing fixed, nothing run on a device.

Tags: **[code]** = confirmed by reading the code path end to end. **[suspect]** = likely, not traced or not run. **[codex]** = raised by the independent Codex read (§6); merged into the areas only where I re-read the code.

Severity: **H** = wrong trust shown to users, data loss, or a core flow blocked. **M** = misleading state, or a dead end with a manual way out. **L** = polish, or latent with no current caller.

---

## 1. Verification (existing algorithms)

| # | Finding | Where | Impact | Sev | Tag | Fix direction |
|---|---|---|---|---|---|---|
| V0 | **Any active creds.id name can be taken over through `POST /id/recover`.** The "old record" only has to verify under the DID it names itself (`parseRecord` → `verifyCompact(jws, claimedDid)`) and list the current holder's `nostr:npub`. Nothing ties that DID to the real holder: the directory stores only the pubkey. An attacker signs a fake "old" record with DID A that lists the victim's npub plus `dns:evil.com`. They then sign a new record with DID B, listing their own npub and `dns:evil.com`, and point `evil.com` at DID B. All six checks pass, and `recoverHandle` moves the name to them. | `airmeishi-backend/src/lib/nip05/recovery.ts:139-189` (anchor at `:155-158`); route `src/routes/nip05/recover.ts:118-146`, mounted `src/routes/nip05/index.ts:17` | `creds.id/<name>` and `name@creds.id` start resolving to the attacker's Page. Witness markers on the victim's socials then vouch for the attacker (see V6). No app needs to call the endpoint; it is public. | **Critical** | code (me + codex; not exploited live) | Turn `/id/recover` off now. Re-enable only when the old record must be signed by a DID the directory recorded at register time (store `did` in `nip05_handles`), or by the old Nostr key itself. |
| V1 | An imported VC gets **L3 "Device-attested passport"** just because its type is `PassportCredential` or its issuer DID matches `/gov\|passport/i`. "Verified" here only means a did:key signature checks, so anyone can mint one. The regex runs on base58 `did:key` strings too, so grinding a key gives a match. | `apps/expo/src/credentials/vcImportExport.ts:240-243`, used at `:144`; shown by `credentials/trustDisplay.ts:47-58` | A forged VC sent to the user (file, AirDrop) shows in their wallet as a top-tier passport. This breaks the passport-honesty rule: L3 must mean passive auth plus a device-attested statement, never an imported JWT. | H | code | Imported VCs cap at L1. Keep L2 for issuers in a trust list. L3 only from the passport pipeline's own statement. Delete the regex. |
| V2 | `verifyVcJwt` takes the trust level from the **VC's own `trustLevel` claim**. Otherwise any `did:web:` issuer gets L2. | `apps/expo/src/oidc/proofVerifier.ts:66-71` (`inferTrust`), returned at `:144`; same did:web→L2 rule at `oidc/credentialIssuance.ts:391` | Not displayed today: the private-exchange view drops it (`privateExchange/credentialAnswer.ts:93-99`) and the scan verifier is developer-only. It goes live as soon as any screen shows `VerifiedVc.trustLevel`. Issuance stores did:web credentials as L2 for any domain. | M (latent) | code | Never read trust from claims. Derive it from an issuer allow-list; unknown did:web → L1. |
| V3 | **The Android attestation revocation list is never applied.** `CREDS_DEVICE_TRUST` has no `revokedSerials`, so the check at `androidKeyAttestation.ts:105` never runs. | `packages/shared/src/deviceproof/trust.ts:33-42`; `deviceproof/witness.ts:144` | Leaked OEM attestation keys ("keybox" leaks are common on rooted devices) mint valid-looking TEE chains. Witnesses and passport statements from those keys count as "a genuine creds App on a real phone". Factory chains are also never time-checked (by design), so a leaked batch key stays valid forever. | H | code | Fetch Google's attestation status list (`android.googleapis.com/attestation/status`) and pin it into `revokedSerials`: in the app and creds.id per release, in the notary per batch. Optionally prefer RKP chains. |
| V4 | The witness count copy says **"Phones that witnessed: N" / 「N 支手機見證」**, but N counts witness npubs. One phone mints a fresh attested key per npub, so the `ownerKeys` self-exclusion only catches a reused key, never a second npub on the owner's phone. | `i18n/locales/en.json:1333`, `zh-Hant.json:1333`; `packages/shared/src/deviceproof/witness.ts:222-225`; shown at `components/scan/WitnessSection.tsx:167,183` | The owner can create 5 npubs on one phone and show "5 phones witnessed". The CLAUDE.md witness-honesty rule says attestation does not count distinct people or devices. | M | code | Change the copy to "N witnesses (each checked by the creds App on a real phone)" and make the passport-backed count the headline. Optionally drop witnesses whose npub has no history. |
| V5 | **Witness display and witnessing need creds.id.** `resolveCredsName` must fetch `creds.id/.well-known/nostr.json`. Any failure returns `null`, the section shows `identity: error`, and the copy says *"This Page has no creds.id name that points back to it"*. | `apps/expo/src/witness/witness.ts:185-201`; `components/scan/WitnessSection.tsx:88-90,130-131` | creds.id down (or offline) → every Page loses its witnesses and the witness button, and the user is told something false about the Page. A network error is reported as "no name". This is also a local-first problem (§4). | H | code | Keep `unreachable` apart from `noName`, with its own copy and a retry. Statements carry `name`: verify witnesses against the kind-0 `nip05` name and show "directory unconfirmed" when creds.id can't be reached, instead of hiding everything. |
| V6 | After a name is erased (7-day release, `erased-name-release`), a **social marker `creds.id/<name>` left on the old owner's X/GitHub/site becomes provable by whoever claims the name next**. The marker check uses only the name. | `packages/shared/src/socialProof/platforms.ts:84-100`; `witness.ts` statement `name` | The new holder of `alice` can claim `x:@alice_old` and self-check / gather witnesses while the old bio still links `creds.id/alice`. The history `rebind_generation` is shown for directory rebinds, not for released → re-registered names. | H | code (codex confirmed the path: release 7 d → re-register, marker check name-only) | Bind the marker to the npub too (e.g. accept `creds.id/name` only if the name's history has no release after the claim), or show "name re-registered on <date>" on Pages whose name has a prior tombstone. |
| V7 | The passport nullifier is "contested → counts for no one" when two device keys sign it. Device keys are per-npub, and **SOD data is not secret** (anyone who read the chip, e.g. a hotel or border reader, can compute it). | `packages/shared/src/deviceproof/passport.ts:116-133` | Someone with a copy of your chip data can publish a statement under any npub with a genuine app reading a cloned chip, or more simply a second npub of yours, and zero your passport count. Documented as a design limit; it is a griefing path, not a forgery. | L | code | Accept as is, but say in the UI that a "contested" passport is why the count dropped. |
| V8 | Pro license: a purchase can be **rebound to any did after a 30-day cooldown by anyone who has the purchase id or token**. There is no `appAccountToken` / `obfuscatedAccountId` tying the store purchase to the buyer's did. | `airmeishi-backend/src/routes/pro/index.ts:116-133`; no `appAccountToken` in `src/lib/pro` | Pro theft or griefing needs the iOS original transaction id or the Play token (moderately private), so impact is low. The store token is also stored in D1 (`pro_bindings.purchase`). | L | suspect | Set `appAccountToken` (iOS) / `obfuscatedAccountId` (Play) to a hash of the root did at purchase, and require it to match on `/pro/license`. |
| V9 | The scan-screen VP verifier calls `verifyVpToken(vpToken)` with **no expected aud or nonce**, so a replayed VP shows "Verified". | `apps/expo/app/scan/index.tsx:403` | Developer-only today (`developerOnly: true`). | L | code | Require aud and nonce, or keep it hidden. |
| V10 | The trust label copy still says **"Level 1 - Fallback / Non-ZK"** (ZK is retired) and is hard-coded English. | `apps/expo/src/credentials/trustDisplay.ts:76-86` | Stale, and confusing next to "L3 device-attested". | L | code | Use the i18n keys only. Rename L1 to "Unverified". |

Checked and found sound (code read): NIP-98 on creds-api (60 s window; `u` / `method` / `payload` tags; audit `event_id` PK as replay guard; `airmeishi-backend/src/lib/nip05/auth.ts:68-88`); App Attest attestation (nonce, rpId hash, AAGUID per env, counter 0, key id = cred id; `deviceproof/appAttest.ts`); Android KeyDescription only on the leaf, both security levels must match, locked plus verified boot, package plus signing digest pinned (`androidKeyAttestation.ts`); witness `d` tag and author binding (`witness.ts:186-191`); notary witness only from the pinned npub, fails closed when the pin list is empty; Pro license pinned issuer, ≤7 d lifetime, `sub` binding (`packages/shared/src/pro/license.ts`); social markers matched only in owner fields (`socialProof/platforms.ts`); the `/pro/license/renew` notary signature plus the binding re-check.

## 2. Database / storage

| # | Finding | Where | Impact | Sev | Tag | Fix direction |
|---|---|---|---|---|---|---|
| D1 | A profile blob that fails `parseProfile` (schema drift, a downgrade, or the MMKV key not matching) **silently hydrates as `empty`**. The Present/Me gate then only checks the root DID and offers **"Create Page"**. Saving overwrites `profile:v1`. | `apps/expo/src/profile/store.ts:197-214,759-773`; `components/me/MeProfileGate.tsx:28-33`; `components/present/PresentScreen.tsx:56-75` | A Page that exists but can't be read looks like a new user. The natural next tap destroys the old blob. There is no error state for "profile unreadable". | H | code (trigger suspect) | Add a `corrupt` status: keep the raw blob under a quarantine key, show an error with "Restore from Nostr / backup", and never offer Create over it. |
| D2 | MMKV is encrypted with a key held in SecureStore `WHEN_UNLOCKED` (not ThisDeviceOnly). If the keychain item is missing but the MMKV file is present (iCloud device backup to a new phone, or a keychain reset), `getMasterKey` **mints a fresh key** and opens the old file with it. | `apps/expo/src/storage/secureMasterKey.ts:59,191-196`; `storage/mmkv.ts:36-46` | All local data (profile, contacts, prefs, device key cache) reads as garbage or empty with no message, which feeds straight into D1. | M | suspect (not run) | Store a key check value (HMAC of a constant) in MMKV. On mismatch, don't open: quarantine the file, show "local data needs restore" and route to iCloud/phrase/Drive restore. |
| D3 | `getMasterKey` probes **4 legacy Swift keychain coordinates on every cold start**, before the v2 read is used. | `secureMasterKey.ts:166-196` | Extra keychain round trips on the launch path for every user, years after the Swift app. | L | code | Probe once, then write a "legacy checked" flag. |
| D4 | The witness device key is cached in MMKV per npub (one slot, `witness:devicekey:v1`). Switching npubs evicts it, and each switch attests a new key. | `apps/expo/src/witness/deviceKey.ts:14,42-52` | Fine for one identity. With the iOS Apple round trip it is slow, and it feeds V4/V7 (one more key per npub). | L | code | OK as is; note it. |
| D5 | D1 `nip05_handles` rows are never deleted (tombstones), and `pro_bindings.purchase` keeps raw store tokens. | `airmeishi-backend/drizzle/0001,0006,0007` | Growth is bounded by users, so fine. The tokens are a privacy item for the privacy policy. | L | code | Hash or encrypt `purchase`; keep only what `/renew` needs. |

## 3. Register flow (onboarding → key → name → Page → backup)

| # | Finding | Where | Impact | Sev | Tag | Fix direction |
|---|---|---|---|---|---|---|
| R1 | **No automatic retry of the name/Page publish.** If creds.id or the relays fail during onboarding, the state is persisted as `publicPagePublishError` and only two manual buttons retry it: the Ready step's Retry, or Settings › Username. | `nip05/backgroundPublish.ts:22-67`; callers `onboarding/steps/LinksStep.tsx:101`, `ReadyStep.tsx:50`, `app/settings/username.tsx:73` | A user who finishes onboarding offline keeps an unregistered name. Someone else can take it in the meantime (name_taken comes later), and the short link never goes live. | H | code | Retry on foreground / connectivity with backoff while `publishError ∈ {directory_unreachable, server_error, rate_limited, profile_publish_failed}`. Show a banner on Me. |
| R2 | The publish order is **Page on relays (profile + kind-0 both ≥1 relay) → directory register → kind-0 alsoKnownAs**. A relay hiccup before the register step **blocks the name claim**, even though the directory itself is up. | `nip05/workflow.ts:75-90` | The name is only reserved after a relay round trip (measured ~25 s). Losing it to a race costs the user their chosen identity. | M | code | Allow registering the name first (it signs with the same Nostr key; a reservation is safe), then publish. Or retry the relay step on its own. |
| R3 | "Taken" sheet: **"Start with another name, appeal later"** clears the field (`setUsername('')`) and offers no appeal flow anywhere. "Pick another name" just closes the sheet with the taken name still in the field. | `apps/expo/app/onboarding/index.tsx:160-175`; `en.json:6-9` | The labels promise an appeal that doesn't exist, and both buttons dead-end back to the same field. | M | code | Drop "appeal", or link it to the reclaim/recovery path (§3.5 rebind). Make "Pick another" focus the field with suggestions. |
| R4 | `ob.handle.unavailable` says "pick one of the suggestions below" (zh: 「這個名稱已被保留」) for taken, reserved, invalid and tombstoned names, even when the suggestion list is empty. The zh copy says *reserved* for a *taken* name. | `onboarding/steps/UsernameStep.tsx:118-150`; `zh-Hant.json:5` | Wrong reason shown; zh and en disagree. | L | code | One copy per `reason`. Hide "below" when there are no suggestions. |
| R5 | A `registerNip05Name` response is accepted without checking that `pubkey` equals this device's Nostr key. | `packages/shared/src/nip05/client.ts:225-236` | Only a misbehaving server could exploit it, and the binding would then point at someone else while the app says "ready". | L | code | Compare with `getNostrPubkey()`. |
| R6 | Onboarding requires a name (`empty` → Continue disabled). There is no "skip, stay local" path even though the rest of the app works without a name. | `UsernameStep.tsx:36-40` | Forces a server-backed step into first run. That is the opposite of local-first, though Continue does work when the directory is unreachable. | M | code | Allow "Skip for now". The Page still works by QR / fragment link. |

## 4. Local-first: every call to our servers

Servers we run: **creds.id** (Pages + the `solidarity-id` worker: NIP-05 directory, `/id/*`, `/vault/root/*`, `/pro/*`, D1) and **creds-notary** (`creds-notary.gimmychang.workers.dev`). Nostr relays and Apple/Google are not ours.

| Call | Where | Flow | When creds.id / notary is down | Verdict | Local-first fallback |
|---|---|---|---|---|---|
| `GET /id/availability`, suggestions | `nip05/client.ts:53-75` → shared `nip05/client.ts:118-147` | onboarding name step | `unreachable` → can continue (good) | degrades | — |
| `POST /id/register` (NIP-98) | `nip05/workflow.ts:84` | onboarding, Settings › Username | `localOnly`, manual retry only (R1); name can be lost (R2) | **blocks name, no auto-retry** | auto-retry queue; register before relays |
| `GET /.well-known/nostr.json` in `resolveCredsName` | `witness/witness.ts:185-201` | viewing someone's Page (witness section), `recoverOwnPage` | witnesses hidden, false "no name" copy (V5); recovery can't restore the name binding | **blocks witnessing / display** | cache name↔npub on success; verify kind-0 nip05 locally; separate `unreachable` state |
| `GET nostr.json` + `GET /id/history` | `packages/shared/src/handles/nip05.ts:150-200` | opening a `creds.id/name` link / typed `@name` | link can't be resolved → `network` error | **blocks opening by name** | cache resolutions in People; fall back to kind-0 search by `nip05` on relays; QR / fragment links still work |
| `PUT/GET /vault/root/*`, owner index | `identity/rootVaultSync.ts:246-290`, `identity/passkeyIndex.ts:50-190` | passkey sync of the root key (08 plan), passkey list | passkey vault upload / restore fails | **degrades**: iCloud Keychain and recovery phrase restore are still there (`ExistingAccountSheet.tsx:75-88`) | keep the pending upload queued (exists: `rootVaultSyncState`) |
| `POST /pro/license` | `pro/license.ts:79` | Pro → notary witness | `unreachable`; Pro entitlement itself comes from the store | degrades (only the notary witness) | — |
| `POST notary /v1/witness` | `pro/license.ts:110` | Pro notary witness | `unreachable`; queued nowhere | degrades | queue and retry |
| `DELETE /id/account`, `DELETE /pro/binding` | `account/productionAccountDeletion.ts:66,111`; `account/accountDeletion.ts:77-80` | Settings › Delete account | **any server step failing → local wipe `notRun`**. Users have no "wipe this phone anyway" (only `app/settings/developer.tsx:61`) | **blocks deletion** | after a failed server step, offer "Delete from this phone now, retry the server later" and keep a signed tombstone request to send when it's back |
| creds.id web `/edit` (open in browser) | `components/webEditing/useWebEditing.ts:18` | web editing | web down → can't edit there | fine (the app edits locally) | — |
| Page publish (profile + kind-0) | `nip05/publishChosenPageName.ts` → Nostr relays | Page publish | not our server; relays only | fine | — |
| QR / Present | `components/me/useProfileShareSelection.ts:80-110` | showing own card | falls back to the `unpublished` / offline form with the signed Page in the QR | fine | — |

Not ours, but they block flows: Google Drive / iCloud for backup; plc.directory / bsky (atproto); `cloudflare-dns.com` / `dns.google` for domain checks; Apple App Attest / Google key provisioning for the first witness on a phone.

## 5. UI/UX states

| # | Finding | Where | Impact | Sev | Tag | Fix direction |
|---|---|---|---|---|---|---|
| U1 | = V5: a network error is shown as "This Page has no creds.id name…" | `WitnessSection.tsx:130` | False statement about another person's Page | H | code | see V5 |
| U2 | = D1: "Create Page" offered when the profile is unreadable (Rule 8: error ≠ empty) | `MeProfileGate.tsx:28-33` | Data-loss tap | H | code | see D1 |
| U3 | A witness publish that fails on every relay shows the toast `socialProof.publishPending` (error tone) and **does not remember the witness**. The user taps again and signs a new statement (an Apple assertion round trip each time). | `WitnessSection.tsx:139-152` | Confusing "pending" with no queue behind it | M | code | Queue the signed event and retry it, or say "not published, try again". |
| U4 | iOS onboarding treats the iCloud Keychain recovery copy as mandatory: if `enableICloudBackup` fails, the Passkey step throws, shows `ob.passkey.setupFailed`, and never calls `onCreated`, so the user can't move past the step. (The "Recovery copy saved" row is accurate: it refers to this iCloud copy, not the creds.id vault.) | `onboarding/steps/PasskeyStep.tsx:76-80,117-123` | Possible first-run dead end for users whose keychain write fails | M | suspect (a synchronizable item usually writes locally even with iCloud Keychain off; not run) | On failure, let the user continue with "write down your phrase" instead. |
| U5 | R3 / R4 copy problems in the name step | see R3, R4 | | M/L | code | |
| U6 | Delete account with creds.id down ends in `incomplete` with no local escape (see §4) | `DeleteAccountScreen.tsx:91` | User can't leave | M | code | see §4 |

Not covered in this pass: light/dark screenshots, MRZ/NFC passport screens (`MRZCameraStep.tsx`, 853 lines), Settings sub-screens beyond username/delete, and People detail. No simulator run: every UI item above comes from reading code.

## 6. Codex independent read

Codex (read-only, given paths only) agreed independently with V1, V3, V4, V5, V6, V8, V9 and the deletion / name-link / name-register rows in §4. Its own new items follow. "re-read" means I checked the code myself. "codex" means it is Codex's reading only, not re-checked.

| # | Finding | Where | Sev | Tag |
|---|---|---|---|---|
| C1 | = **V0** NIP-05 recovery takeover | above | Critical | re-read |
| C2 | OID4VP consent shows `redirect_uri ?? client_id` but the VP is POSTed to `response_uri` first (only an `https://` prefix check). The request is unsigned, so the verifier's identity is unauthenticated anyway. The mismatch lets the screen name one site while credentials go to another. | `components/scan/ProofPresentationFlowSheet.tsx:478`; `oidc/submitResponse.ts:76-93` | M-H | re-read |
| C3 | Pro: the cooldown read and the UPSERT are separate, so two first binds can race and both get a 7-day license. Apple sandbox receipts are accepted. Neither issuing nor verifying checks the Pro SKU. | `airmeishi-backend/src/routes/pro/index.ts:116-135`; `src/lib/pro/stores.ts:57-90,130-145`; `packages/shared/src/pro/license.ts:51-65` | M | codex |
| C4 | The notary keeps re-witnessing claims saved at queue time even after the owner removed them from the Page, as long as the external marker is still there. It publishes fresh-dated witnesses every 30 days. | `apps/notary/src/worker.ts:129-145,159-191` | M | codex |
| C5 | Passport expiry is not stored or checked: an expired passport still yields fresh L3 private answers, and public statements keep counting for 90 d. | `passport/privateClaims.ts:58-79`; `privateExchange/passportExchange.ts:83-119`; `deviceproof/passport.ts:25-40` | M | codex |
| C6 | SD-JWT key-binding JWT is parsed and dropped (no signature, `sd_hash` or `cnf` check). Holder binding relies only on the outer VP `sub` match. | `credentials/selectiveDisclosure.ts:118-140`; `oidc/proofVerifier.ts:176-225` | M | codex |
| C7 | Developer-mode OID4VCI stores the issued credential without verifying its signature, issuer or holder, and did:web gets L2. | `app/credentials/offer.tsx:340-411`; `oidc/credentialIssuance.ts:384-406` | M (dev) | codex; line 391 re-read |
| C8 | Chain verification ignores path length, key usage and unknown critical extensions. Android factory chains are never time-checked. The Android passport DS cert is not time-checked, and optional DGs missing from the SOD are skipped rather than failed. | `deviceproof/chain.ts:33-54`; `x509.ts:78-93`; `HybridNfcPassport.kt:768-786,873-893` | M | codex |
| C9 | Web WebSign relay confirm accepts any newer Page update by the same DID as "this edit approved". | `airmeishi-web/src/websign/confirm.ts:39-104` | M | codex |
| C10 | The web marks a witness verified with no revocation check when the attestation status endpoint fails (fail-open). | `airmeishi-web/src/services/zktls/verifySocialProofs.ts:102-168` | M | codex |
| C11 | `recoverOwnPage`: when the directory lookup fails, the Page already verified from relays is not saved, and onboarding sends the user back to pick a name. | `profile/recoverOwnPage.ts:17-44`; `app/onboarding/index.tsx:74-82` | M | codex; consistent with V5 |
| C12 | The Passkeys screen hides local pending rows (and their Retry) when `GET /vault/root` fails. | `components/passkeys/PasskeysScreen.tsx:79-95,123-179` | M | codex |
| C13 | Pro notary queue: a license renewal failure stops the request even while the cached license is still valid. Both failures are ignored by the caller, so the user never learns the paid witness was not queued. | `pro/license.ts:26-47`; `socialProof/flow.ts:60-69` | M | codex |
| C14 | A private VC answer hit by a temporary `did:web` failure is treated as rejected, and the inbox marks it read, so it is never retried. | `privateExchange/credentialAnswer.ts:117-122`; `privateExchange/inbox.ts:137-147` | M | codex |
| C15 | The passport-holder count uses partial relay results after a timeout, so a missed contested statement inflates the count. | `passport/npubBinding.ts:163-176` | L-M | codex |
| C16 | `cardKeyBinding` parses `exp` but checks only `iat`. | `packages/shared/src/cardKeyBinding.ts:62-84` | L | codex |

---

## Top 10 (by user impact)

1. **V0** `POST /id/recover` lets anyone with a domain take over any active creds.id name. — **Critical**, code (me + codex). Turn off the route first.
2. **V1** Imported self-signed VCs shown as L3 "Device-attested passport". — H, code
3. **V6** After a name is released, the old owner's social markers vouch for the new holder. — H, code
4. **D1/U2** An unreadable profile looks empty → "Create Page" overwrites it. — H, code
5. **V5/U1 + C11** creds.id down → witnesses hidden, the Page falsely called "no creds.id name", and own-Page recovery drops back to name pick. — H, code
6. **R1** No automatic retry of the name/Page publish after offline onboarding; the name can be lost. — H, code
7. **V3 + C10** Android revocation list never applied (the web fails open too): leaked keyboxes count as genuine phones. — H, code
8. **Deletion** creds.id down → account deletion can't wipe the phone; no user escape. — M, code
9. **C2** OID4VP consent names one verifier while the VP goes to `response_uri`. — M-H, code
10. **V4** "N phones witnessed" counts npubs; one phone can inflate it. — M, code

Next tier: D2 (keychain/MMKV mismatch → silent loss, suspect), R2 (name registered only after relays), C3 (Pro bind race / sandbox / SKU), C4 (notary re-witnesses removed claims), C5 (expired passport still L3), C6 (SD-JWT KB ignored), V2 (claims-driven trust, latent), U4 (iOS Passkey step dead end, suspect), R3 (appeal dead end).

---

## Fixes (2026-12-10, same day)

Kidney's go-ahead: 「把這些風險處理一下」, and for V0: 「/id/recover 這部分處理一下 升級一下…讓 codex 設計更嚴謹的 但不要過度設計」. Evidence: `docs/e2e/2026-12-10-audit-fixes/result.md`.

| Item | Fix | Where |
|---|---|---|
| V0 | Route unmounted and deployed by the parent session (creds-api #5). Then re-enabled against a **holder-made enrollment** (Codex design, trimmed). `POST /id/recovery` (NIP-98 by the current holder) stores `{id, pubkey, did, domain}` after checking the holder's own Page record and a `_did.<domain>` TXT. `/id/recover` (NIP-98 by the new key) needs that enrollment, a new did, a new record on the enrolled domain, and the TXT now pointing at the new did. TXT only, no `.well-known`. One batch pins pubkey + enrollment + the signed `releaseName`. Migration 0008. | creds-api `fix/nip05-recover-anchor` |
| V1, V10 | Imported VCs and wallet VCs display L1 whatever they claim, including records saved earlier (capped at display). L1 label "Unverified". | app `credentials/` |
| V2, C7 | The trust level is never read from a VC's own claims. Issued VCs are verified (signature + holder) before they are stored, and stored as L1. | app `oidc/` |
| V4 | "Witnesses: N" / 「見證數：N」 (app + web), not "phones". | app i18n, web i18n |
| V5, C11 | `resolveCredsName` returns name / none / unreachable. The witness section shows "couldn't reach creds.id" + Retry instead of "no name". Own-Page recovery restores the Page when the directory is down and lets the publish retry re-register the name. | app `witness/`, `profile/recoverOwnPage.ts` |
| V6 | When `/id/history` says the name changed hands, the witness section says so: a `creds.id/<name>` link may be the previous holder's. | app `WitnessSection` |
| D1/U2 | An unreadable `profile:v1` is copied to `profile:v1:unreadable` and the store goes `unreadable`. The gate offers "Restore From Nostr" / "Start a New Page", never "Create Page" over it. | app `profile/store.ts`, `MeProfileGate` |
| R1 | Foreground retry (≥5 min apart) of a name/Page publish that failed for a transient reason. | app `nip05/backgroundPublish.ts`, `_layout.tsx` |
| V3, C10 | The app fetches Google's attestation status list itself (24 h cache, stale OK offline) and checks other people's Android witnesses / passport statements / passport answers against it. With no list, Android proofs don't count. The web does the same when its pass-through fails. The owner's own fresh proofs keep the plain pins. | app `witness/deviceTrust.ts`, web `verifySocialProofs.ts` |
| Deletion | After a failed server step: "Delete From This Phone Only", with a confirm that lists what stays online. Vault index calls time out after 15 s. | app `DeleteAccountScreen`, `passkeyIndex.ts` |
| C2 | The OID4VP consent names the host the VP is actually POSTed to (`response_uri` first). | app `ProofPresentationFlowSheet` |
| C4 | Each notary batch re-reads the newest Page from relays and the directory, witnesses only claims still on it, and drops the entry when the name moved or no claims are left. | app repo `apps/notary` |

**Recovery anchor decision (V0).** Kidney asked that the old record be checked against a DID stored at register time, or signed by the old Nostr key. Chosen: **the DID is stored by an enrollment request signed by the holder's Nostr key** (`POST /id/recovery`, NIP-98). That covers both options at once: the stored DID is vouched for by the old key while it still exists. Register itself is unchanged, so no app or web client breaks. `recovery_enrollment` stores `{id, pubkey, did, domain}`; the entry is void once the row's pubkey changes.
- **Existing rows (no stored DID): no backfill.** A backfill could only come from an old Page event the stored npub once signed. That proves the npub vouched for a DID and domain *at some point*, not that it still does, so a sold or expired domain would become a recovery key forever (Codex's point). Defined fallback: **a name without an enrollment cannot be recovered**, and the API answers 403 `not_enrolled`. Its holder enrolls with their live key whenever they like.
- Tests: the audit's takeover (a self-signed old record listing the victim's npub plus the attacker's domain) → 403, row untouched (`src/routes/nip05/index.test.ts`). Plus lib tests for every denial and repository tests for the snapshot commit.
- **Migration and deploy (not done; needs Kidney):** merge the creds-api PR → `bun run deploy:nip05` (the script runs `wrangler d1 migrations apply solidarity_id --remote`, which applies `0008_nip05_recovery_enrollment.sql` = `ALTER TABLE nip05_handles ADD COLUMN recovery_enrollment TEXT`, then deploys the `solidarity-id` worker). The migration is additive (nullable column), so the old worker keeps running if the migration lands first. Rollback = redeploy main from before the PR; the column can stay.
- Still open: an app UI to enroll (today API only, so no real user can enroll yet), and `/id/history` cross-pubkey redirects (Codex §5).

Also found while fixing: **Google's status list keys ~54% of serials in decimal** (995/1850 on 2026-12-10), while certificates carry hex. The web's existing pass-through check never matched them. Both app and web now add the hex form of every all-digit key.

Product calls taken on my recommendation (Kidney may overturn):
1. **Wallet VCs are all L1** until an issuer trust list exists. Before: did:web → L2; imported "passport" → L3.
2. **No revocation list → Android witnesses don't count** (app first run offline, web pass-through down). Honest over generous.
3. **Delete from this phone only** is offered after a failed server step, behind a second confirm and Face ID.
4. **Recovery needs a prior enrollment.** Users who never enrolled can't recover. The design doc's "store no user data" is relaxed by one column. There is no app UI to enroll yet (API only).
5. **V6 is a warning, not a block**: witnesses on a re-registered name still count, with the caution shown.

Not done (next tier, with reasons): C5 (statement renewal already stops at passport expiry; private answers still don't carry expiry), C6 (SD-JWT key-binding), C3 (Pro bind race / sandbox / SKU: creds-api), C8 (chain path-length / key usage), C9 (WebSign relay confirm), C12–C16, R2 (register before relays), R3/R4 (onboarding name copy), D2 (needs a key check value in MMKV, still suspected), the `/id/history` cross-pubkey redirect (Codex §5), and app UI for recovery enrollment.

---

## Finish 2.0.3 (2026-12-10, later the same day)

Kidney: 「處理 #28 名稱恢復 還有審查機制處理好 把剩下處理一下 在同個 branch」. App commits straight on `2.0.3`; creds-api PR p2p-solidarity/creds-api#8 (→ `main`), creds-web PR p2p-solidarity/creds-web#28 (→ `2.0.2`). Evidence: `docs/e2e/2026-12-10-finish-2-0-3/result.md`.

| Item | Done | Where |
|---|---|---|
| Name recovery UI | Settings › Name Recovery. **Protect**: type a domain → the app shows the `_did.<domain>` TXT (`did=<Page did>`, tap to copy) → Check DNS (Cloudflare + Google DoH must agree) → Turn On Recovery (adds `dns:<domain>` to the Page, one Face ID, NIP-98 enroll) → enrolled state + Turn Off. **Recover**: look up a lost name → creds.id says which domain → point its TXT at this Page → Check → Recover (confirm names the current name that will be released). A lost answer is checked against the directory; the Page and kind-0 must both reach a relay before the name counts as ready. | app `src/nip05/recovery.ts`, `components/settings/NameRecoveryScreen.tsx`; shared `nip05/recovery.ts`; creds-api `GET /id/recovery` |
| Codex §5 `/id/history` | A redirect counts only while its target is active under the pubkey that renamed. | creds-api `repository.ts` |
| #28 / C3 | One conditional UPSERT decides the rebind cooldown; store lookups and `verifyProLicense` only accept the Pro SKU. | creds-api `routes/pro`, `lib/pro/stores.ts`; shared `pro/license.ts` |
| R2 | The name is registered first, then the Page and kind-0 go to relays. A relay miss leaves `registered` + `profile_publish_failed`, which the foreground retry finishes. | app `nip05/workflow.ts` |
| R3 / R4 | One message per directory reason; "below" only with suggestions; zh no longer says *reserved* for *taken*. The taken sheet drops "appeal later" and points to Settings › Name Recovery. | app onboarding, Settings › Username |
| C5 | The holder's app refuses a private passport answer after the passport's expiry day (checked again after Face ID). Records saved before 2.0.3 with no known expiry answer as unverified (L1) until a rescan. No wire change: L3 already means "a genuine creds app vouched", so the app's own check is the trust. | app `passport/privateClaims.ts`, `privateExchange/passportExchange.ts` |
| C6 | A KB-JWT must verify (holder key, `typ`, `sd_hash` over the exact disclosures, `_sd_alg` sha-256, fresh `iat`, the VP's nonce and aud). A `cnf.jwk` that isn't the holder did needs a KB-JWT; plain JWT VCs with such a `cnf` are refused. | app `oidc/proofVerifier.ts` |
| C8 | Chains enforce pathLenConstraint (self-issued CAs not counted), keyUsage keyCertSign (malformed padding refused), and fail on unhandled critical extensions (critical EKU included). The real Google/Apple fixture chains still pass. Android passport: DS certificate must be in its validity window; a DG read but not in the SOD fails. | shared `deviceproof/{x509,chain}.ts`; `HybridNfcPassport.kt` |
| C9 | WebSign Nostr confirm only on a content-identical record; a newer different one is `superseded`. | creds-web `websign/confirm.ts` |
| C12 | Passkeys keeps this phone's pending rows and Retry when the server list fails. | app `PasskeysScreen.tsx` |
| C13 | A failed renewal falls back to the still-valid cached license; a notary witness that wasn't queued is told to the user. | app `pro/license.ts`, `socialProof/flow.ts` |
| C14 | A did:web issuer that doesn't answer (network/5xx/429) keeps the credential answer for the next sync instead of dropping it. | app `oidc/didWeb.ts`, `privateExchange/inbox.ts` |
| C15 | The passport-holder count needs ≥1 relay EOSE for the rival-statement query; otherwise the count shows its error state. | app `passport/npubBinding.ts`, `witness/witness.ts` |
| D2 | Real: Android Auto Backup restores app files but not Keystore keys (and an unencrypted iOS backup drops Keychain items). When no stored key is found, the old MMKV file is moved to `<documents>/mmkv-unreadable/` **before** a new key is saved, then a clean store opens with `storage:quarantinedAt`. | app `storage/{mmkv,secureMasterKey}.ts` |

Not real / not changed:
- **C16**: `exp ≥ iat` is already in the schema, and `iat` is pinned to the request window with a single-use nonce and audience; checking `exp` against "now" would wrongly reject answers that waited on relays. No change.
- **Sandbox receipts (C3)**: kept. App Review and TestFlight buy in sandbox; a sandbox subscription expires in minutes and the license never outlives the store expiry.
- **Android factory chains not time-checked (C8)**: by design (factory certs outlive their dates); revocation covers leaks (V3).

Product calls taken (Kidney may overturn):
1. Recovery domain on the Page: enrolling adds `dns:<domain>` to the public Page (the server requires the record to claim it). Other `dns:` claims stay.
2. The recovery status read (`GET /id/recovery`) is public: the domain is already on the public Page.
3. Unknown passport expiry → private answers go as unverified (L1) until a rescan, not refused.
4. Register-before-relays: a name can briefly resolve to an npub whose Page hasn't reached relays yet; the foreground retry publishes it.

Codex read-only review (task `task-mxh8ur7y-5yv4wx`) found 7 medium + 3 low items in this work; all fixed except the last low one: `/id/history`'s holder check covers the moment of the read only. A target that changes hands between the read and the viewer's resolve could still redirect; the fix is a redirect that carries the expected pubkey, checked on resolve (app + web + api). Left as a follow-up.

Still not done (not in this task's list): R5 (register response pubkey check), R6 (skip the name in onboarding), U3, U4, V7 UI copy, V8 (`appAccountToken`), V9, D3–D5, and the `/id/history` read-time race above.

## 2.0.6 (2026-12-26)

- **U3**: a witness that too few relays accepted says so, and the next tap resends the same signed event (no new signature, no new attestation).
- **U4**: a failed iCloud Keychain copy offers Try Again or Continue Without It; Ready says "Recovery copy saved" only when it was.
- **R5**: a registration whose pubkey is not the key that signed the request is refused.
- **V8 not changed**: the store account token would have to refuse a new did, and a person who reset their identity legitimately has one. It would also send a value derived from the did to Apple and Google. Rated L; the 30-day cooldown stays the control.
- Still open: R6 (skip the name in onboarding), V7 copy, V9 (developer-only), D3–D5, the `/id/history` read-time race.
