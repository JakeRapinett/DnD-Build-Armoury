# R16 merge: feature/taxonomy-summoner

- Squash-merged `feature/taxonomy-summoner` (head `c37ad3a`, commits `b133faf`, `c37ad3a`) into local `main` as `5767d0f`. Main was `4189125` with a clean tree. Not pushed. Branch and worktree kept.
- Gates on main, run one at a time: typecheck clean, vitest 78 passed, pytest 65 passed (main `.venv`), build passed.
- `git grep -i` for the handle and surname: one hit, `docs/progress/R16-summoner.md`, which names the scan patterns. No real name.
- `git grep` for `C:\Users` and `G:\`: hits only in older progress notes, reviews and tests that describe the scan or use a placeholder. No real user path.
- Byte scan of `public/pdfs/theory-craft-stars-druid-l5.pdf` for surname, first name, `C:\Users`, `G:\`, `Google Drive`: 0 hits. Content streams are compressed, so this covers metadata and structure only.
- Not checked in a browser.
