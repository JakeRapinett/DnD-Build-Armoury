# Integration evidence

Branch `feature/integration`, worktree `Build Armoury-wt/integration`. Base `feature/detail-panel` (d36b083), with `feature/data-layer` and `feature/pages` merged `--no-ff`. Nothing pushed; `main` untouched.

## Merges

- `git merge --no-ff feature/data-layer`: clean, no conflicts.
- `git merge --no-ff feature/pages`: clean, no conflicts.
- Neither merge touched `package.json`. `.gitignore` had no overlapping edits; added `.privacy-deny.txt` only.
- Generated outputs (`src/data/builds.json`, `public/art`, `public/pdfs`) are deliberately NOT ignored: SETUP.md says the author commits them because CI has no vault or Python. Fake data was deleted instead.

## End-to-end sync (synthetic vault)

- Vault: a temp folder outside the repo (`%TEMP%\ba-fake-vault`), copied from `scripts/tests/fixtures/vault` plus a third published note (`Gamma Tank`). Never the real vault.
- `py.exe -m venv .venv` and `pip install -r scripts\requirements.txt` in this worktree (`.venv` is gitignored).
- `sync_builds.py` with `VAULT_PATH` set: exit 0, "published builds: 3; skipped unpublished: 1", 6 WebP files, 1 PDF, `builds.json` written.
- `npm.cmd test` with the generated `builds.json`: 4 files, 42 passed, 0 skipped (the generated-file schema check ran and passed).
- `npm.cmd run typecheck`: clean. `npm.cmd run build`: built in about 1.6 s, JS 327.69 kB (102.62 kB gzip).
- `.venv\Scripts\python.exe -m pytest scripts -q`: 35 passed.
- Cleanup: removed `src/data/builds.json` and every generated file in `public/art` and `public/pdfs` except `.gitkeep`; `dist/` removed.

## Behaviour with and without `builds.json`

- With: the production bundle contains the data (found "SAMPLE tagline alpha"); the schema test runs.
- Without, tests: 41 passed, 1 skipped (the generated-file schema test).
- Without, production build: succeeds. The bundle has no sample data and contains the text "src/data/builds.json is missing". `src/main.tsx` calls `loadBuilds()` at module load with no catch, so the deployed page would be blank with a console error.
- Without, dev server: falls back to `tests/fixtures/builds.sample.json` per `src/lib/data.ts` (not run here).

## Sub-path check

`npx.cmd vite preview --base /build-armoury/ --port 4173` as a background process, stopped afterwards (no listener left on 4173). Fetched with `Invoke-WebRequest`, no browser.

| URL | Result |
|---|---|
| `/build-armoury/` | 200 |
| `/build-armoury/assets/index-*.js`, `index-*.css`, a woff2 font (from `./assets/...` in `index.html`) | 200 each |
| `/build-armoury/art/alpha-striker-card.webp` | 200 `image/webp` |
| `/build-armoury/pdfs/sample.pdf` | 200 `application/pdf` |
| `/build-armoury/art/manifest.json` | 200 |
| `/art/alpha-striker-card.webp` (outside the base) | 404, as expected |

`index.html` uses relative `./assets/` URLs (base `./`). Rendering under the sub-path was not viewed.

## Privacy scan

`git grep -I -i -E` over all tracked files except `package-lock.json`, for: the author's first name, surname and partner's name, `C:\Users`, drive-letter paths, `Google Drive`, email pattern, private IPv4 ranges, token/secret patterns, `/Users/`, `VS-Workspace`.

- Names, user paths, LAN IPs, workspace paths: no hits.
- Fixed: `docs/review/R0-plan-review.md` line 36 held the vault path on Google Drive. Replaced with "the vault (a cloud-synced folder)".
- Email pattern: `me@example.com` and `a@b.test` only (test data). "secret" hits are the synthetic `SECRET-GENERATOR-PROMPT` test marker and docs text.
- `package-lock.json`: no local paths.
- Not fixed, needs a decision: every commit carries the author's real name and a work email from git config. These become public on push. Options: rewrite the author to a noreply address before the first push, or accept it.

## Docs

- `README.md` rewritten to match reality (features, run, layout, behaviour table, known limits).
- `docs/spec/03-tasks.md`: R1.1, R1.2, R2a, R2b ticked; R3 annotated with what is done and open. Independent review of R2 and T1.3 left open.

## Decisions for the author

1. Commit author identity exposure (above).
2. A deployed site with no `builds.json` renders blank. Choose: an empty-state screen, or CI failing when the file is missing. Not changed here.
