# R14: squash merge of feature/magic-items into main

Local only. Nothing pushed. `feature/magic-items` and its worktree were left in place.

## Result

- Squash commit on `main`: `91d17ec` ("Add Recommended Magic Items, PDF scrub, three more builds"), 26 files changed. Parent is `bd77818`. The branch's own commits are not in main's history.
- Before the merge, main had an uncommitted edit to `scripts/tests/make_fixtures.py` (the pypdf sample-PDF fixture fix, superseded by the same fix in the branch). It was stashed, not popped and not dropped: `stash@{0}` "On main: pre-squash make_fixtures (superseded by magic-items)".
- `docs/progress/R11-magic-items.md` contained a literal drive-letter vault path in its sync command (carried in by the squash). It was replaced with `<vault path>` in a follow-up commit.

## Scans (tracked files on main)

- `git grep -i` for the author's handle, surname and first name: no hits.
- `git grep -i` for `C:\Users` and `G:\`: after the R11 fix, remaining hits are only text describing the scan or a placeholder (`C:\Users\<user>` in R7, the pattern in `scripts/README.md` and `scripts/tests/test_sync.py`, the R2 review). No real user path.
- `src/data/builds.json` holds 4 builds. `public/pdfs` holds 4 PDFs. A byte search of each PDF (Latin-1, case-insensitive) for the handle and the surname found nothing.

## Gates (run one at a time on main)

- typecheck: clean
- vitest: 73 passed
- pytest (venv from the magic-items worktree): 65 passed
- build: passed. `dist` is gitignored, so `git status` showed no stray files.

## Dev server

The vite server on 5173 runs from this checkout and reads `src/data/builds.json`, which now has 4 builds, so it serves 4 after hot reload. The code changes (magic items section) arrive with the same reload.

Not checked in a browser.
