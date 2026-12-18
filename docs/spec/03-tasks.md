# 03 - Tasks

Status: `[ ]` open, `[x]` done. Each item owns its files; nobody else edits them in that round.

## Round 0 - Vault and spec
- [x] T0.1 Vault skeleton: Home, Build Template, Sample Build, plugins.
- [x] T0.2 Spec docs and card mock.
- [x] T0.3 Open questions Q1-Q10 answered.
- [x] R0 independent plan review (`docs/review/R0-plan-review.md`).

## Round 1 - Contract, data layer, scaffold
- [x] **R1.0 Contract** (branch `feature/contract`). Owns `docs/spec/*`, `shared/*`, `src/types/build.ts`, `tests/fixtures/builds.sample.json`, vault template and Home. Delivers `taxonomy.json`, `builds.schema.json`, TS types, sample fixture, settled spec. Depends on: nothing.
- [x] **R1.1 Data layer** (T1.2, T1.2b, S6 privacy check, S7 dry-run, S10, S11). Owns `scripts/*` (including `scripts/requirements.txt` and `scripts/tests/`), `public/art`, `public/pdfs`. Depends on R1.0. Does not run against the real vault except one read-only run when the author asks.
- [x] **R1.2 App scaffold** (T2.1, T2.2). Owns `package.json`, `package-lock.json`, vite and tsconfig files, `index.html`, `src/theme`, `src/store`, `src/lib`, vitest config and tests (including the taxonomy/type equality test and the `ajv` schema test), `.gitignore`, `.nvmrc`. Depends on R1.0. Must list `@fontsource/cinzel` and `@fontsource/crimson-text`, `react-markdown`, `ajv`, `vitest`. Commits `package-lock.json`.

R1.1 and R1.2 run in parallel; their file sets are disjoint.

## Round 2 - Gallery
- [x] **R2a Cards, shelves, sidebar, search** (G1, G2, G3, G5, G12). Depends on R1.2. Starts from fixture data.
- [x] **R2b Detail panel, Markdown, theme toggle, keyboard** (G4, G6 selected build, G7, G8, responsive pass). Depends on R2a merged, or a stubbed panel interface.
- [ ] Independent review of R2a and R2b by code reading, vitest and `npm run build`. The author checks the UI visually.

## Round 3 - Ship
- [ ] **R3 Pages, docs, scan** (T3.1, T3.2). Done on `feature/integration`: workflow, SETUP.md and README written, sub-path fetch check, privacy scan. Open: create the GitHub repo and push, author enables Pages. Workflow per 02-design Deploy, sub-path check, README and SETUP written to match reality, privacy scan, create the GitHub repo and push (the author enables Pages).
- [ ] **T1.3 Five launch builds** (author-dependent). Drafted by the assistant from the brief, edited by the author in the vault, then synced. Must finish before R3 ships. Blocked on Q13.

## Phase 4 - Extras
- [x] **R5 Template v2.** New sections (Signature Moment, Signature Kit, Party Synergy, Weaknesses & Watch-Outs replacing Table Caveats, legacy alias kept), optional `background`, optional `dndbeyond_url`, `table_notes` limited to DM/rules flags. Evidence in `docs/progress/R5-template-v2.md`.
- [x] **R17 Character profile.** Optional `character_name`, `image_alt` and `## Backstory`, portrait column beside the pitch (mock Option A). Evidence in `docs/progress/R17-character-profile.md`.
- [x] **R11 Recommended Magic Items.** Optional body section `## Recommended Magic Items` (optional JSON `recommendedMagicItems`), shown after Weaknesses and before Table notes. Evidence in `docs/progress/R11-magic-items.md`.
- [x] **R9 Randomiser** (G13). Header button and `r` shortcut, pure picker with tests. Evidence in `docs/progress/R9-randomiser.md`.
- [ ] T4.1 Party planner (G9). T4.2 List view and sort (G10). T4.3 Compare (G11).

## Conventions
- Feature branches, merge to `main` with `--no-ff` after the author reviews locally. Nothing is pushed until R3.
- README.md and SETUP.md stay the source of truth for current state. Each item updates its own area.
- No `python` or `py`; use `py.exe` or the venv interpreter (see 02-design, Sync rules).
