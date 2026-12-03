# R8: merge feature/review-fixes into main

Local only. Nothing pushed, no history rewritten, no branches or worktrees removed.

## Steps

1. In the fixes worktree, committed `docs/progress/R7-launch-sync.md` as 74cafeb ("Docs: R7 launch sync evidence"). The worktree was otherwise clean.
2. The main checkout was on `feature/contract` (not `main`) with an untracked `docs/review/R2-review.md`. `main` was not checked out in any worktree, so I ran `git switch main`. The untracked file had the same content as the tracked copy on the branch (differed only in line endings) and would have blocked the merge, so I moved it to `%TEMP%\R2-review.untracked.md`. `feature/contract` is already an ancestor of `feature/review-fixes`.
3. `git merge --no-ff feature/review-fixes`: no conflicts. Merge commit `3bf2f38` ("Merge feature/review-fixes: app, sync, template v2, first real build").

## Gates on main (at 3bf2f38)

`node_modules` was absent in the main checkout, so I ran `npm ci` first (it is gitignored).

| Gate | Result |
| --- | --- |
| `npm run typecheck` | exit 0 |
| `npm test` (vitest) | 6 files, 60 passed |
| pytest (`scripts`, using the fixes worktree's `.venv`) | 60 passed |
| `npm run build` | exit 0 |

## Privacy scan

`git grep -i` over tracked files for the author's first name and surname, `C:\Users`, `G:\`, and `Google Drive`.

- No name hits.
- One real path hit: `docs/progress/R7-launch-sync.md` line 14 held the vault path on drive G. Replaced with `<vault path>` in the commit that adds this file. The path is still in history (commit 74cafeb and the merge), which I did not rewrite.
- Other hits are expected: docs that describe the scan itself, a `C:\Users` pattern in `scripts/README.md`, `scripts/tests/test_sync.py` and `docs/review/R2-review.md`, and generic "Google Drive" mentions.
- `docs/progress/R7-launch-sync.md` line 7 contains `C:\Users\<user>\.kiro\...`, a placeholder with no name.

## Not checked

- UI not checked in a browser.
- Partner's name was not scanned (not in my deny list); sync's deny-list was not configured.
- Commit author name and email from git config are in history and become public on push. This is the author's pending decision; history was not rewritten.
- `npm audit` reported vulnerabilities during `npm ci`; not reviewed.
- The fixes worktree (where the dev server runs) was not touched beyond the R7 docs commit.
