# 01 - Requirements

IDs are stable. "Must" blocks the first release; "Should" can follow.

## Authoring (Obsidian)

- **A1 (must)** One note per build in `Builds/`, using `99 - Templates/Build Template.md`.
- **A2 (must)** A build is public only when `published: true`.
- **A3 (should)** Home shows a roster and a "needs attention" list of builds missing required fields.

## Sync

- **S1 (must)** `scripts/sync_builds.py` reads the vault from `VAULT_PATH`, parses frontmatter and the sections Pitch, Signature Moment, Signature Kit, Core Loop, Key Milestones, Party Synergy, Weaknesses & Watch-Outs (the legacy heading Table Caveats is accepted as an alias of that one), and the optional Recommended Magic Items.
- **S2 (must)** Validation fails the run (non-zero exit, clear message per note) on: missing required field, value outside the taxonomy, missing PDF file, duplicate `name`, a non-empty `dndbeyond_url` that does not start with `https://www.dndbeyond.com/`. `dndbeyond_url` and `background` are optional; only the Pitch section is required.
- **S3 (must)** Output `src/data/builds.json` and copy referenced PDFs to `public/pdfs/`. Unpublished notes never appear in either.
- **S4 (must)** Output is deterministic: sorted by name, stable key order, so git diffs show only real changes.
- **S5 (must)** Sync removes PDFs from `public/pdfs/` that no published build references.
- **S8 (must)** Images: resolve `image` or the first `![[...]]` embed by file name in the vault, re-encode to WebP at card and full sizes into `public/art/`, strip metadata, skip unchanged files, remove unreferenced art.
- **S9 (must)** `casting` is validated against the taxonomy (None, Pact, Third, Half, Full).
- **S6 (must)** A minimal privacy check built into sync fails the run on LAN IPs, emails and a configurable deny-list of words found in any output text.
- **S7 (should)** `--dry-run` prints what would change without writing.
- **S10 (should)** Sync warns when referenced PDFs total more than 10 MB, and warns on PDF files with non-empty Author or Creator metadata.
- **S11 (must)** Output is UTF-8 without BOM with LF newlines, written via temp file and `os.replace`. `builds.json` has no `generated` field.
- **S12 (must)** Slugs, section parsing, wikilink handling, image embed filtering, `dndbeyond_url` and PDF path rules follow 02-design, Sync rules.

## Gallery

- **G1 (must)** Card grid of all published builds on wooden-shelf rows, one shelf per group. The default group-by is None (A-Z): one flat shelf with no heading, sorted by name.
- **G2 (must)** Multi-select tag filters across six dimensions (role, range, structure, primary stat, tier, casting). Shelf grouping is switchable between None (A-Z, default), role, range, tier, primary stat and casting; a build with several values appears on each matching shelf with a repeat marker. Within a dimension, selecting values is OR. Across dimensions it is AND.
- **G3 (must)** Text search over name, tagline, species, class names and pitch.
- **G4 (must)** Detail panel: pitch, signature moment, signature kit, core loop, milestone table, party synergy, weaknesses & watch-outs, recommended magic items (only when present), a separate "Table notes (check with your DM)" list, class split, species and background, the D&D Beyond link when present, and each PDF.
- **G12 (must)** Card crest shows the character image when present, else the stat-tinted glyph. Detail panel shows the full image.
- **G5 (must)** Table-notes badge on the card when `table_notes` is non-empty.
- **G6 (must)** Shareable state: filters, search and selected build are in the URL hash (`role=Striker,Support`), so a link opens the same view. Filters use replaceState, selected build uses pushState, unknown `b=` is ignored.
- **G7 (must)** Dark theme default, light parchment theme toggle, remembered in localStorage.
- **G8 (must)** Keyboard accessible: focus-visible rings, Esc closes the panel, `/` focuses search.
- **G13 (could, done)** Randomiser: a header button and the `r` key open a random build from the builds passing the active filters and search. The current build is skipped when another exists; with no matches the button is disabled.
- **G9 (should)** Party planner: pick up to 6 builds, see which roles and ranges the party covers and what is missing. Local only, state in the URL hash.
- **G10 (should)** List view and sort (name, tier, online level).
- **G11 (should)** Compare two builds side by side.

## Deploy

- **D1 (must)** GitHub Action builds and deploys to GitHub Pages on push to `main`.
- **D2 (must)** The site works under a repo sub-path (`/<repo>/`) and refreshes without 404. Checked with `npx vite preview --base /build-armoury/` after a build.
- **D3 (must)** No runtime network calls except fonts bundled at build time. No analytics.
- **D4 (must)** `npm test` validates `src/data/builds.json` against `shared/builds.schema.json` with `ajv`, so the Action fails on a mismatch. A second test asserts `src/types/build.ts` equals `shared/taxonomy.json`.
- **D5 (must)** Workflow follows 02-design Deploy: Node 22 with `.nvmrc`, committed `package-lock.json`, `configure-pages`, `environment: github-pages`, `concurrency`.

## Non-functional

- Static output under 5 MB excluding PDFs. First paint under 1 s on a normal connection.
- Works on phone widths (cards reflow to one column at 360 px).
- Contrast meets WCAG AA in both themes.
