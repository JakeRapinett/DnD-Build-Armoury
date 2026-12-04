# R15: squash merge of feature/no-group

- Pre-check: main had Jake's local sync output (builds.json, one new PDF). Byte scan of both for names, handle, `C:\Users` and `G:\`: no hits.
- `6414f44` Sync: add Draconic Elf Sorcerer build (builds.json, 5 builds, and the PDF only).
- `cd7db90` Add None (A-Z) default group-by mode (squash of feature/no-group, head dbd75de).
- Gates on main: typecheck clean, vitest 77 passed (6 files), build passed. Pytest not run.
- `git grep -i` for names, handle, `C:\Users`, `G:\`: hits only in docs and tests that describe the scan or use a placeholder/pattern. No real name or path.
- Not pushed. Branch and worktree kept. Not checked in a browser.
