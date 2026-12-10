# Result — dependency update on 2.0.3 (2026-12-10)

Branch `chore/deps-2-0-3` (PR into `2.0.3`). Expo 58.0.21 → 58.1.2 family via `expo install --fix`, RN 0.88.1 → 0.88.2, @noble/@scure 2.4 → 2.5, eslint 10.16 / typescript-eslint 8.75 / prettier 3.10, zustand 5.1, i18next 26.7, react-i18next 17.1.13, smaller dev bumps. `@solidarity/shared` 3.3.3.

Left out on purpose: majors (RN 0.89, TypeScript 7, Tailwind 4, Babel 8, i18next 27, react-i18next 18, eas-cli 28) and native non-Expo patches (react-native-nitro-modules 0.37.2, vision-camera 5.2.5, reanimated, gesture-handler, keyboard-controller, worklets) — those need a nitrogen regen / device run.

## Ran

| Case | Result | Verdict |
|---|---|---|
| `bun run typecheck` | 0 errors | PASS |
| `bun run lint` | 0 errors (8 new `no-deprecated` errors fixed: zod `message`→`error`, i18next `compatibilityJSON` removed, `link` interpolation false positive disabled) | PASS |
| `bun run test` | 1303 + 54 parity pass | PASS |
| CI iOS prep (`prepare-ios-workspace.sh`, clean prebuild + pod install) | exit 0; `withExpoModulesJsiPatches` anchor still matches | PASS |
| iOS Debug build, iPhone 18 Pro sim | BUILD SUCCEEDED | PASS |
| Launch → onboarding → 開始 → username step | renders, `creds.id/` prefix shown (`01-onboarding.png`, `02-username.png`) | PASS |

Metro warnings seen at launch: `ImageBackground is deprecated` (from a dependency, not app code), and `[storageManager] skipping corrupt record contacts:*: invalid base64` — the decoder is the repo's own `packages/shared/src/crypto/base64.ts` (unchanged), so this is old data on this simulator, not the update.

## Not run

- Release archive (`xcodebuild archive`) — Xcode Cloud will run it on the PR.
- Android build and AVD run.
- Flows past the username step (passkey, publish, QR, witness) on this build.
- creds-web still vendors shared 3.3.2; 3.3.3 only changes dependency versions and zod option names.
