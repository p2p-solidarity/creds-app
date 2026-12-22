# 2026-12-23 — Threads link proof (handoff §15)

Same rule as Telegram: the owner puts `creds.id/<name>` in the Threads bio; a phone reads the public profile
(`www.threads.com/@handle`, logged out) and accepts the marker only in `og:description`, only when that field
ends "…with @<handle>." (so a login wall, redirect or another account never passes). Threads escapes `@` and
non-ASCII as numeric entities; they are decoded before the match. `threads.com` and `threads.net` links count.
Claim `threads:@handle` (witness format already allowed it). Shared 3.7.0; creds.id labels and icon added.

Probe (2026-12-23, this Mac, no login): the iPhone CFNetwork and Android okhttp user agents get the bio meta;
desktop Safari and Chrome-for-Android get a page without it. The App's fetch sends no browser UA, so it gets the meta.

## Ran

| Check | Result |
|---|---|
| `packages/shared` tests incl. new `threadsProof.test.ts` (8, red first) | 626 pass |
| `checkSocialMarker` against live threads.com/@mosseri, CFNetwork and okhttp UAs | `markerMissing` (fetched, parsed, no marker) |
| Live page with `creds.id/kidneyx` spliced into its own bio field | `found`; same page checked as @zuck → `missing` |
| App: add a Threads link (preset, `threads.com/@mosseri`) | added with Threads icon (`app-add-threads-link.png`) |
| Web `bun run verify` with shared 3.7.0 | pass |

## Not run

- A real Threads account carrying a real creds.id name, verified from the App on iOS and Android over mobile data,
  then shown verified on creds.id (needs the owner's accounts); the 30-day renewal / 90-day expiry are the shared
  Telegram path and were not exercised for Threads.
- The Pro notary (airmeishi-backend) still runs the old shared and does not know Threads.
