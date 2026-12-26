# 18 — Signed Page format for the 2026-12 redesign (2.0.4)

Source: `creds-design` `uiux-2026-12/handoff/HANDOFF.md` §2–6. Size L (signed format, two readers).
Branches: app `feat/page-format-2.0.4` (off `feat/ui-redesign-2.0.4`), web `feat/page-format-2.0.4` (off `2.0.2`).

## Decisions (Kidney, 2026-12-23)

- Palette names: 胭脂 Rouge (pink) · 月白 Moonstone (blue) · 鵝黃 Primrose (butter) · 落霞 Twilight (sky) · 星漢 Nocturne (night) · 素箋 Vellum (white) (renamed 2026-12-26).
- Old templates → palettes: cream, journal, sun → butter; ink, night → night; gradient → sky; mint → blue; minimal → white. Nothing maps to pink.
  A Page with a custom or non-native `background` gets the nearest palette by colour.
- Old fonts → new: sans, mono → Sans; serif, mincho → Serif; rounded → Rounded (handoff, decided earlier).
- Older Apps (≤ 2.0.3) reject any unknown field (schema is `.strict()`). New fields are written **only when used**;
  an untouched Page signs byte-identical and stays readable everywhere. A Page that uses a new option is unreadable
  in ≤ 2.0.3. The website reader ships before any 2.0.4 build writes.
- Fonts are self-hosted on creds.id. The App downloads a font on first use and caches it; no third-party font host.

## Format (`@solidarity/shared` 3.6.0, `page.appearance`, all new keys optional)

| Key | Values | Absent means |
|---|---|---|
| `palette` | `pink` `blue` `butter` `sky` `night` `white` | derived from `template` / `background` / `customBackground` |
| `font` | old five + `kai` `heavy` `classic` | (required, unchanged) |
| `cover` | `{ art: <built-in id> }` | plain marker colour |
| `avatarShape` | `square` | round |
| `button` | `{ title ≤ 40, url http(s) }` | no main button |
| `icons` | `mono` | brand colours |

`resolvePageStyle(appearance)` in shared returns `{ palette, font }` so the App and the website resolve old Pages the
same way. Writers keep `template` / `background` / `customBackground` and set them to the palette's canonical old
values, so `palette` is written only for Pink (or when old values would resolve elsewhere).

Not in this format: uploaded cover images (no image hosting exists; add `cover.image` with its own reader later),
block and proof icon sets (design work, owner approves), Nostr line as an account entry, Footer row layout (UI only).

## Phases

1. Shared schema + resolver + version bump; parity/vector tests stay green.
2. Web: vendor the new tgz, render palettes, fonts (`@font-face` from `/fonts/`), cover, avatar shape, button, icon colour; web editor keeps working on new Pages.
3. App: `pageDesign.ts` (draft + both mappings), `marker.ts` (palette → marker), `PageParts.tsx`, `PageAppearanceSheet.tsx` (six palettes, six fonts, cover, photo shape, button, icon colour), font download on first use.
4. Proof run: old Pages of all eight templates open in App and on web; one new Page looks the same in both. Evidence in `docs/e2e/2026-12-23-page-format/result.md`.
