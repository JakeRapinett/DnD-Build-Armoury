# R16 Summoner role and Mid-Range range

Branch `feature/taxonomy-summoner`. Triggered by `Stars Conjuration Druid.md` failing sync on role `Summoner` and range `Mid-Range`.

## Changes
- Role `Summoner` appended after Support. Range `Mid-Range` inserted between Melee and Ranged (array order is display and shelf order).
- Updated: `shared/taxonomy.json`, `shared/builds.schema.json` enums, `src/types/build.ts` (ROLES, RANGES), `docs/spec/02-design.md`.
- No other hardcoded lists: `tests/lib.test.ts` shelf assertions still pass because empty shelves are not rendered for the sample fixture. The README does not list the values. Mockups and the project brief are historical and left alone.
- Test: `tests/contract.test.ts` "Summoner role and Mid-Range range (R16)" checks order, that a build with both validates, and that `Blaster` is still rejected. Python reads `taxonomy.json`, so sync covers that side.
- Blaster was not added.

## Sync
Run from this worktree against the vault. 6 published builds, `Stars Conjuration Druid` included. New PDF `public/pdfs/theory-craft-stars-druid-l5.pdf`. Metadata is Creator/Producer `PDFsharp 6.1.1` plus a creation date, no names. Byte scan of the PDF and `src/data/builds.json` for `jakerapinett`, `rapinett`, `jake`, `G:\`, `C:\Users`: 0 hits. Page content streams are compressed, so the PDF scan covers metadata and structure only.

## Gates
typecheck clean, vitest 78 passed, pytest 65 passed, build OK.

## Vault text for Jake to paste (vault not edited)
- Home.md allowed values: role `Striker | Frontline Tank | Control | Support | Summoner`; range `Melee | Mid-Range | Ranged | Skirmisher`.
- Build Template.md comments: role options `Striker, Frontline Tank, Control, Support, Summoner`; range options `Melee, Mid-Range, Ranged, Skirmisher`.
