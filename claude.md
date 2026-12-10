# creds.id (repo: airmeishi) — Repo Guide for Agents

**The app is `apps/expo/` (Expo Router + React Native + TypeScript), shipped as creds.id.** The web half is the sibling repo `../airmeishi-web` (creds.id); the service half is `../airmeishi-backend`. The original SwiftUI app was deleted on 2026-06-27 (commit `3fd308e`). Any doc or comment referencing Swift files (`solidarity/Views/...`, `Color.Theme.*`, `Themed*ButtonStyle`, `solidarity.xcodeproj`) or "port of …swift" is historical naming — do NOT hunt for those files.

## Where truth lives (read in this order)

1. `apps/expo/CLAUDE.md` — the coding rulebook. Mandatory before editing anything under `apps/expo/`.
2. **Live plan**: `docs/ref/10-plan-simplify-and-verify.md` — 5 user stories (§1); social verification = **§3.11 local-first** (device attestation via App Attest / Android Key Attestation, viewer's own fetch, p2p witnesses, Pro-only creds.id witness that fetches the page itself — no TLSNotary, passport nullifier; built 2026-10-30, not yet run on a real device — #30); one card with an online (`creds.id/name`) and an offline QR (§4, P4) shipped in 2.0.1; hidden passport ZK (§5, P5) is superseded by 11 (the app proves nothing about a passport in a circuit). `docs/ref/11-plan-passport-openac.md` (passport honesty) and `12-plan-ui-rebrand.md` (rebrand, merged) take over pieces of 10.
3. **Built mechanisms**: `08-plan-passkey-root-sync.md` (passkey PRF root vault, ciphertext-only service, owner index; Page content syncs through Nostr, not the vault), `09-plan-pro-entitlement.md` (IAP + license bridge, live; real store purchase/cancel not yet verified), `05-spec-qr-exchange.md` (QR wires; since 2.0.1 the app emits only the Page QR, older card wires are scan-only; Pear removed), `13-plan-fdroid.md` (F-Droid flavor). `14-goal-code-cleanup.md` = the dead-code / legacy-subsystem / comment cleanup (§1–§4 merged 2026-11-04). `15-plan-bare-name-url.md` = `creds.id/name` without `@` + the reserved-name table (P0–P1 live; P2+P3 switched together in 2.0.3, #34). `16-plan-nip17-private-exchange.md` = private exchange over Nostr NIP-17 (passport private presentation, private contact share, credential proof request; replaces 10 §9; security path, size L) — code in `apps/expo/src/privateExchange`, phases P1–P4; its header and `docs/e2e/2026-11-05-nip17-*/result.md` say what has run.

Older specs, plans and audits (01–04, 06, archive, notes) were deleted 2026-11-04; `git log -- docs/` has them. Code comments that cite them are stale.

`../creds-design` is the look, not the spec: where it disagrees with this repo's plans or shipped behaviour, this repo wins — follow the mock's look, skip features it invents, and say what you skipped.

Decisions in plans and grill results are the recommendation as of their date, not law. When new facts contradict one, say so and propose a change with a recommendation — don't defend the old decision, and don't treat an old plan section as a rule.

Evidence of what actually ran lives in `docs/e2e/<date>-<slug>/result.md` — check the "Not run" list there before claiming a feature works. Screenshots are gitignored: keep them next to `result.md` locally, commit only the `.md`.

## Workflow — every coding task

1. Invoke the `flow` skill first: size the task S/M/L and follow its process. UI work also reads `.claude/skills/ui-polish/SKILL.md`.
2. Verify (global Rule 0): finish the feature → run it once for real (simulator / device / browser) and keep the evidence (screenshot, log, or `docs/e2e/<date>-<slug>/result.md`) → then run `bun run typecheck && bun run lint && bun run test` (unit + parity) once from repo root. The cases past reports kept skipping here: Android, the error / cancel / Face-ID-denied screens, the English copy, and the app half when the backend was not deployed yet — put them on the proof list or name them as not run.
3. Parallel sessions: several sessions work on this repo at once. A feature session gets its own worktree under `.claude/worktrees/` cut from the release branch the main checkout is on (`git branch --show-current` there — `2.0.2` on 2026-11-13); the main checkout may hold another session's uncommitted files (e.g. `project.pbxproj`, untracked `docs/e2e/*`). Commit only the files you changed (`git add <paths>`, never `-A`), and before blaming your change for a red baseline, check whether it was already red.
4. Release PRs and version numbers:
   - `main` only takes version branches: a PR into `main` must come from a branch named exactly `X.Y.Z` (`.github/workflows/main-gate.yml` fails any other head). Merging it runs `.github/workflows/release.yml`, which tags `X.Y.Z` and publishes the GitHub release.
   - The open version branch (e.g. `2.0.3`) is where work lands: cut a fix/feature branch from it and open the PR **into the version branch**, never into `main`. One version PR into `main` at a time, titled `X.Y.Z: <one-line summary>`.
   - The version branch carries `chore(app): version X.Y.Z` (`version` in `apps/expo/app.json`, `apps/expo/package.json`, root `package.json`). Android versionCode and iOS build number are not in git. Patch (`Z`) by default; minor/major only on Kidney's call. After `X.Y.Z` reaches `main`, the next work starts on a new `X.Y.(Z+1)` branch.
   - The version PR body lists the issues it closes (`Closes #N`) and what was run end to end. Never merge into `main` (or push a release tag) without Kidney saying so in this session.
5. Monorepo (bun workspaces): `apps/expo` = the app; `packages/shared` = pure-TS crypto/types/verifiers consumed by app, web and workers (web vendors it — bump the version when you change it); `packages/parity-fixtures` = **frozen** golden vectors (never edit or regenerate); `nitro-modules/*` = native bridges (Swift/Kotlin behind TS specs).

## Security — hard rules (current TS terms)

- Sensitive paths: `apps/expo/src/{passport,keychain,identity,vault,witness}`, `packages/shared/src/{deviceproof,rootVault.ts,pro}` and `nitro-modules/{attest,keystone}` (attest = mrz-ocr+nfc-passport+semaphore+DeviceAttest; passport-zk removed in 11 P2; keystone = secrets-vault+spruce-did+cloudkit). Any change here is size **L** in flow — never S.
- Never read, print, or commit: `apps/expo/secrets/`, any `.env*`, `apps/expo/infra/terraform/terraform.tfstate*` / `terraform.tfvars`.
- Security-path errors use tagged unions (e.g. `BiometricResult`) — never throw raw, never swallow, never log PII.
- Face ID gates: `ALWAYS_PROMPT_ACTIONS` (rotateMasterKey, revealRecoveryBundle, deleteZKIdentity) deliberately bypass the biometric grace window (`apps/expo/src/keychain/sensitiveActionPolicy.ts`). Adding a grace period there is a security regression, not an optimization. Default gate mode is `redLineOnly` and showing your own card QR never prompts (the one card shows the already-signed Page; nothing signs at display time) — Kidney's call, 2026-10-30 (`docs/e2e/2026-10-30-faceid-prompts/result.md`).
- Nitro `ArrayBuffer` args are non-owning: touching `buffer.data`/`.size` inside `Promise.async` is an uncatchable native crash. Copy the bytes synchronously first. Treat every new HybridObject method with an ArrayBuffer param as suspect.
- Passport honesty: the app proves nothing about a passport in a circuit any more (`docs/ref/11` P2). L3 = passive auth + device-attested statement, L2 = passive auth on this phone only, L1 = unverified; ZK-era passport records display L1 and ask for a rescan. Never present a lower tier as a higher one.
- Witness honesty (10 §3.11): device attestation proves "genuine creds App on a real phone", not "a distinct person" — one phone can mint unlimited attested keys, so only the passport nullifier counts distinct people. The owner can never witness themselves (witness npub and device key must differ from the owner's). Badges say "checked by the creds App on a real phone", never "unforgeable".
- Threat-model defaults (each from a real caught bug): P2P transports scoped per-connection not per-topic; VC/VP must verify holder binding; OAuth discovery is https-only with host validation; no manual pre-hash before ES256 signing (the lib hashes); a URL the user (or someone else's Page) supplies and the phone then fetches — website checks, link thumbnails — must go through the https-only / no-private-IP guard in `apps/expo/src/profile/httpsOwnership.ts`; a Nostr writer must not treat a blind read (no relay EOSE) as "no existing record".

## Traps (verified 2026-10-30)

- `.claude/worktrees/*` are other sessions' live checkouts — **exclude them from every search**, and never edit them from here.
- Real native projects: `apps/expo/{ios,android}` (regenerated by prebuild). Real CI script source: `apps/expo/ci-scripts/ci_post_clone.sh`.
- `packages/parity-fixtures/` is frozen: the Swift `FixtureExporter` that generated it was deleted — never regenerate or edit fixtures (its README explains the policy).
- No fake data — ever: data-driven UI renders exactly `loading` / `ready` / `error`; never a plausible placeholder. Full rule with examples: `apps/expo/CLAUDE.md` Rule 8.
- App Attest does not exist on simulators: anything in the witness / device-key path can only be proven on a real device.

## Build

iOS 26 / Android minSdk 29. Bundle id `kidneyweakx.airmeishi`. iOS releases via Xcode Cloud; `-skipPackagePluginValidation` is required by SPM plugin validation (explanation in `apps/expo/ci-scripts/ci_post_clone.sh`).
