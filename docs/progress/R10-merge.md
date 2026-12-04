# R10: merge feature/randomiser into main

Merged `feature/randomiser` into `main` with `--no-ff`. Merge commit `33d841b` (parent 1 was `016ee45`). Local only: nothing pushed, no branches or worktrees removed.

Pre-merge: the randomiser worktree was clean (tip `e66ef08`) and the main checkout was on `main` and clean. No conflicts.

Merged change (12 files, +125 -3): `src/lib/random.ts`, `RandomButton.tsx`, `App.tsx` wiring, `detail/logic.ts`, shell CSS, tests in `tests/lib.test.ts` and `tests/detail.test.ts`, spec and README lines, and `docs/progress/R9-randomiser.md`.

## Gates on main

| Gate | Result |
| --- | --- |
| `npm run typecheck` | clean |
| `npm test` (vitest) | 6 files, 69 passed |
| `npm run build` | built in 1.52s |
| pytest | skipped, no files under `scripts/` changed |

## Privacy scan

A `git grep -i` over tracked files for the author's names and for `C:\Users` and `G:\` paths. No hits for the author's names or a real user path. Remaining hits are text that describes the scan or the deny pattern: R6, R7 (placeholder `C:\Users\<user>`), R8 and integration notes, `docs/review/R2-review.md`, `scripts/README.md`, and a test pattern in `scripts/tests/test_sync.py`. The partner's name was not scanned (not in the deny list available).

Not checked: behaviour in a browser.
