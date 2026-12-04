# R13: local re-sync and personal-handle cleanup

Branch `feature/magic-items`. No vault edits, no push or merge.

## 1. Re-sync against the real vault

Ran sync with a deny list of the author's handle, surname and first name. Result: 4 published builds (bladesinger-blender, hollow-warden-skirmisher, noble-genies-palalock, vengeance-lockadin), Sample Build skipped, no validation errors. `builds.json: unchanged`, `pdfs to copy: none`. So the vault has not changed since the last sync and there is nothing new to commit. Warnings are the same /Creator tool names (Adobe, PDFsharp) on each PDF.

## 2. Personal handle in tracked files

Hits for the handle, surname and first name in the tracked tree before the fix:

| File | What | Fix |
|---|---|---|
| `scripts/tests/test_sync.py` | the real handle as the form-field fixture value and in 3 assertions | replaced with `testplayer123` |
| `docs/progress/R12-pdf-names.md` | the handle, surname and first name written as search terms (2 places) | reworded without the strings |
| `docs/progress/R10-merge.md` | the scan pattern quoted with the surname and first name | reworded without the strings |

After the fix, `git grep -i` for the handle, surname, first name and partner's name returns nothing, and `git grep` for `C:\Users` and `G:\` returns nothing.

## 3. History (commits on this branch since main)

These commits still contain the strings and stay in history. The author may want to squash or rewrite them before pushing:

- `c750103` (R12 first version: the handle)
- `bd19128` (test fixture: the handle)
- `f4a5d54` (R12 rewrite: the strings as search terms)

Also found outside this branch: `bd77818` on `main` ("Docs: R10 merge evidence") quotes the surname and first name in a scan pattern. The earlier commits on `main` were not rewritten.

The published PDFs and `builds.json` in history are clean (checked in R12).

## 4. Gates (one at a time)

typecheck clean, vitest 73 passed, pytest 65 passed, build passed.
