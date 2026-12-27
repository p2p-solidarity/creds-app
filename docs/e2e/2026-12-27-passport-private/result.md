# Passport values, backups and publishing (#51): what ran (2026-12-27)

Branch `2.0.6`, iPhone 18 Pro simulator, debug app with this branch's JS. A test passport record (`TEST HOLDER`, TWN, L3) was written by a temporary file that was not committed and was removed afterwards. No real chip was read.

## Ran

| What | Result |
|---|---|
| Backup snapshot with two passports saved (12 passport rows on the phone) | PASS: 0 rows gathered, nothing in the snapshot mentions the passport |
| A sync write (`replace: true`) on the same phone | PASS: all 12 rows, both cards and 8 claims still there |
| Page tab, own proofs (zh, en) | PASS: name, country name, 18+; "only you see these" |
| Page editor (zh, en) | PASS: values on the current passport only. First run showed them on an older passport's rows too; fixed and re-run |
| Tap on a row, normal user / developer mode | PASS: Settings › Passport / proofs screen |
| Settings › Passport (zh, en) | PASS: country name, new backup line |
| Turn on "Publish Proof of Personhood" in the default Face ID mode | PASS: dialog 1 → dialog 2 → Face ID. Non-match then Cancel: switch stays off, statement `published: false`, no withdrawal queued |

Unit: `portableStorageRecovery.test.ts` covers the snapshot, an older archive and a sync document from 2.0.5 (purged without a deletion). typecheck, lint (0 errors), 1339 unit + 54 parity pass.

## Not run

- A real two-phone sync or iCloud / Drive upload, including 2.0.5 beside 2.0.6. Covered by unit tests only.
- A successful publish (App Attest does not exist on simulators).
- U3 (witness resend) and U4 (iCloud copy failure in onboarding): read and typechecked, not seen on screen.
- site-verify and private-answer screens with the country name; dark mode; Android.
