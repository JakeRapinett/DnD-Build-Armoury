# R2 review fixes

Branch `feature/review-fixes`, from `feature/integration` (3cbb4f4). Local only, not pushed or merged. Findings are from `docs/review/R2-review.md`. No spec decision was changed.

## Gate

| Check | Result |
|---|---|
| `npm.cmd run typecheck` | clean |
| `npm.cmd test` | 47 passed, 1 skipped (the generated `builds.json` check, no file locally) |
| `npm.cmd run build` | ok |
| `pytest scripts` | 54 passed (35 before, 19 added) |
| `node scripts/check_data.mjs` | exits 1 here (no `builds.json`), as designed; exits 1 on the sample fixture (assets absent) |

Not run: a browser, localhost, or the workflow on GitHub. Contrast figures are computed from the hex values, not measured.

## UI

| Id | Change | Test |
|---|---|---|
| M1 | `loadBuilds` never throws; returns `{schema:1, builds:[]}`, so the empty state shows. `main.tsx` needed no change after that. `scripts/check_data.mjs` fails CI when `src/data/builds.json` is absent or any image or PDF path has no file under `public/`. `contract.test.ts` no longer skips when `process.env.CI` is set; the workflow sets `CI: true`. | `review-fixes.test.ts` (empty and preference cases); script run by hand |
| S1 | `encodePath` encodes each path segment with `encodeURIComponent`; used for PDF and full image URLs. Sync also slugifies PDF names (Y5). | `review-fixes.test.ts` S1 |
| S2 | `#anchor` links render as plain text. | S2 |
| S3 | Closed drawer is `visibility:hidden` at 900px and below (flips after the slide on close). On open, focus moves to the first filter control; closing returns focus to the toggle. | none (DOM focus, not checked in a browser) |
| S4 | New `--edge-control` token in both themes (dark `#86704f`, about 3.3:1 on panel and panel-2; light `#8a6d3b`, about 3.7:1 on panel-2). Used by `.btn`, `.chip` and `.field`. Card, panel and table borders keep `--edge`. | none (CSS) |
| S5 | `--header-h` is set from the header height with a `ResizeObserver`; the sticky panel uses it (fallback 56px). Header now allows wrapping on desktop. | none (layout) |
| N1 | `opener` is updated whenever focus is outside the panel when the selection changes. | none (focus) |
| N2 | `modal` is state driven by a `matchMedia` change listener. | none |
| N4 | `keyAction` returns null for everything except `?` while help is open. | N4 |
| N5 | `initStore` calls `writeHash('replace')` after the initial decode. | none |
| N6 | Tables are wrapped in `div.table-scroll`; `table` is no longer `display:block`. | N6 |

Left alone: N3, N7, N8 (not requested).

## Sync

| Id | Change | Test |
|---|---|---|
| Y1 | `.privacy-deny.txt` was already in `.gitignore` (integration commit). `PRIVACY_DENY_FILE` already worked; now documented in `scripts/README.md` and `.env.example`, with the advice to keep the file outside the repo. | `test_gitignore_lists_deny_file`, `test_deny_file_env_outside_repo` |
| Y2 | Warning when no deny-list words are configured. | `test_empty_deny_list_warns`, `test_deny_list_present_no_warning` |
| Y3 | Warning with the reason for each `Builds/` note skipped: no frontmatter block, invalid YAML without `type: build`, non-mapping frontmatter, `type` not exactly `build`. | `test_skipped_notes_warn_with_reason` |
| Y4 | `OSError` reading a PDF is reported as `file: cannot read PDF: ...` and fails with exit 1; the pre-write PDF comparison is also guarded. | `test_unreadable_pdf_reports_file` |
| Y5 | Copied PDFs are named `slugify(stem).pdf`; two files with the same public name are an error. JSON paths use the public name. | `test_pdf_names_are_slugged`, `test_pdf_slug_collision` (the old basename test now expects "public name") |
| Y6 | New privacy patterns: Windows and POSIX user paths, `127.x.x.x`, `169.254.x.x`, `localhost`. Still JSON text only. | `test_privacy_new_patterns_block` (6 cases), `test_privacy_new_patterns_allow_plain_text` |
| Z2 | A `manifest.json` that is not a dict is ignored. | `test_manifest_not_a_dict_is_ignored` |
| Z3 | `image: "[[x.png]]"` is accepted. | `test_image_wikilink_name_accepted` |
| Z4 | `99 - Templates` at the vault root is left out of the image index. | `test_templates_folder_excluded_from_image_index` |
| Z7 | Wrong-type text fields name the type, for example `got int 1984 (quote it in YAML)`. | `test_unquoted_number_names_its_type` |

Left alone: Z1, Z5, Z6.

## Workflow (`.github/workflows/pages.yml`)

- `node-version-file: .nvmrc`.
- `pull_request` trigger. Pages configure and upload steps and the deploy job are skipped on pull requests.
- Workflow permissions are `contents: read`; `pages: write` and `id-token: write` are on the deploy job only.
- New step runs `node scripts/check_data.mjs` before tests.
- New `sync-tests` job: `actions/setup-python@v7` (latest release v7.1.0, read from the GitHub releases API on 2026-12-03), Python 3.12, `pytest scripts`. Deploy needs both jobs.
- Everything else is unchanged.

## Notes for the conductor

- CI now fails until `src/data/builds.json` and its assets are committed. That is the requested behaviour, but the first push to `main` will not deploy until sync has run on real published builds.
- Docs changed: `README.md`, `SETUP.md`, `scripts/README.md`, `.env.example`.
- `docs/review/R2-review.md` is committed as asked. A grep for names and vault paths found none in it.
- The Python version in CI (3.12) is my choice; the local venv is 3.14.
