# R9 - Randomiser

Branch `feature/randomiser` (from `main` 016ee45). Local only: no push, no merge.

## What changed
- `src/lib/random.ts`: `pickRandomBuild(pool, currentId, rng = Math.random)`. De-duplicates by id, skips the current build when another exists, returns the only build again, returns null for an empty pool.
- `src/components/shell/RandomButton.tsx`: dice glyph plus "Random build", `aria-label`, `title` "Random build (r)", `aria-keyshortcuts`, disabled when no build matches. The label hides under 700px, the glyph stays.
- `src/App.tsx`: pool is the filtered/search results; the pick goes through `actions.select`, so the hash updates and the link is shareable. Button sits before the theme toggle.
- `src/components/detail/logic.ts`: `keyAction` returns `randomBuild` for `r` (not while typing, not with the help open, not with modifiers); `HELP_KEYS` lists it.
- No scroll-into-view: the existing selection code does not scroll, so the detail panel opening is the feedback. No animation.
- Docs: README, spec 01 (G13), 02 (Randomiser bullet), 03 (R9 done under Phase 4).
- Tests: 6 picker tests in `tests/lib.test.ts` (filter pool, excludes current, single build, empty, duplicates, stub-RNG determinism and range); 3 in `tests/detail.test.ts` (shortcut rules, help entry, button markup and disabled state).

## Gates (run one at a time in the worktree)
- `npm run typecheck`: pass.
- `npx vitest run`: 6 files, 69 tests pass (a first run failed on a missed edit to `keyAction`; fixed, then green).
- pytest: not run, no scripts changed.
- `npm run build`: pass.
- Privacy grep on tracked files (names, drive paths, user profile path): no matches.

## Not checked
- Not viewed in a browser; no dev server was started. Click and `r` key behaviour, focus after a pick, and the narrow-width layout are untested beyond unit and markup tests.
- No end-to-end test of the App wiring (the repo has no DOM-render tests for App).

## Run the preview
From this worktree: `npm.cmd ci`, then `npm.cmd run dev -- --port 5174 --strictPort`. Open the local page on port 5174, press `r` or click "Random build", then stop the server. Do not use port 5173.
