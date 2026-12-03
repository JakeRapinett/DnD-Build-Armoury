# 01 - Requirements

IDs are stable. "Must" blocks the first release; "Should" can follow.

## Authoring (Obsidian)

- **A1 (must)** One note per build in `Builds/`, using `99 - Templates/Build Template.md`.
- **A2 (must)** A build is public only when `published: true`.
- **A3 (should)** Home shows a roster and a "needs attention" list of builds missing required fields.

## Sync

- **S1 (must)** `scripts/sync_builds.py` reads the vault from `VAULT_PATH`, parses frontmatter and the sections Pitch, Core Loop, Key Milestones, Table Caveats.
- **S2 (must)** Validation fails the run (non-zero exit, clear message per note) on: missing required field, value outside the taxonomy, missing PDF file, duplicate `name`.
- **S3 (must)** Output `src/data/builds.json` and copy referenced PDFs to `public/pdfs/`. Unpublished notes never appear in either.
- **S4 (must)** Output is deterministic: sorted by name, stable key order, so git diffs show only real changes.
- **S5 (must)** Sync removes PDFs from `public/pdfs/` that no published build references.
- **S8 (must)** Images: resolve `image` or the first `![[...]]` embed by file name in the vault, re-encode to WebP at card and full sizes into `public/art/`, strip metadata, skip unchanged files, remove unreferenced art.
- **S9 (must)** `casting` is validated against the taxonomy (None, Pact, Half, Full).
- **S6 (should)** A privacy check warns on LAN IPs, emails and a configurable deny-list of words found in any output text.
- **S7 (should)** `--dry-run` prints what would change without writing.

## Gallery

- **G1 (must)** Card grid of all published builds on wooden-shelf rows, one shelf per group (default group: party role).
- **G2 (must)** Multi-select tag filters across six dimensions (role, range, structure, primary stat, tier, casting). Shelf grouping is switchable between role, range, tier, primary stat and casting; a build with several values appears on each matching shelf with a repeat marker. Within a dimension, selecting values is OR. Across dimensions it is AND.
- **G3 (must)** Text search over name, tagline, species, class names and pitch.
- **G4 (must)** Detail panel: pitch, core loop, milestone table, table caveats, class split, links to D&D Beyond and each PDF.
- **G12 (must)** Card crest shows the character image when present, else the stat-tinted glyph. Detail panel shows the full image.
- **G5 (must)** Table-notes badge on the card when `table_notes` is non-empty.
- **G6 (must)** Shareable state: filters, search and selected build are in the URL hash, so a link opens the same view.
- **G7 (must)** Dark theme default, light parchment theme toggle, remembered in localStorage.
- **G8 (must)** Keyboard accessible: focus-visible rings, Esc closes the panel, `/` focuses search.
- **G9 (should)** Party planner: pick up to 6 builds, see which roles and ranges the party covers and what is missing. Local only, state in the URL hash.
- **G10 (should)** List view and sort (name, tier, online level).
- **G11 (should)** Compare two builds side by side.

## Deploy

- **D1 (must)** GitHub Action builds and deploys to GitHub Pages on push to `main`.
- **D2 (must)** The site works under a repo sub-path (`/<repo>/`) and refreshes without 404.
- **D3 (must)** No runtime network calls except fonts bundled at build time. No analytics.
- **D4 (should)** Action fails the build if `builds.json` does not match its schema.

## Non-functional

- Static output under 5 MB excluding PDFs. First paint under 1 s on a normal connection.
- Works on phone widths (cards reflow to one column at 360 px).
- Contrast meets WCAG AA in both themes.
