# R15 - No grouping (A-Z)

Branch `feature/no-group` (from `main` 7fce26d). Local only: no push, no merge.

## What changed
- `src/lib/taxonomy.ts`: `GROUP_MODES` (`none` plus the five dimensions) and `GroupMode`.
- `src/lib/group.ts`: `groupBuilds(..., 'none')` returns one shelf keyed `NO_GROUP_KEY`, each build once, sorted by name with `localeCompare(..., {sensitivity: 'base'})` on a copy of the input.
- `src/lib/hash.ts`: `DEFAULT_GROUP` is `none` and stays out of the hash. `group=role` is now written explicitly. Old links without `group` now open flat; unknown values fall back to `none`.
- `src/App.tsx`: dropdown lists "None (A-Z)" first. `Shelf.tsx` hides the plank heading for the flat shelf.
- Random button and filters are unchanged; they work on the filtered results before grouping.
- Docs: README, spec 01 (G1, G2), 02, 04 (Q4).
- Tests: 4 new in `tests/lib.test.ts` (single shelf and no duplicates, sorting, no input mutation, default and hash). Existing role-default assertion for an unknown `group` now expects `none`; the role shelf test already passed `'role'` explicitly.

## Gates
typecheck clean; vitest 77 passed; build passed. Not checked in a browser.
