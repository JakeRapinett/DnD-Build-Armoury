# 02 - Design

## Pipeline

```
Vault (Obsidian)                Repo
Builds/*.md      --sync_builds.py--> src/data/builds.json
pdfs/*.pdf       --copy------------> public/pdfs/*.pdf
                                     Vite + React --build--> dist/ --Action--> GitHub Pages
```

The vault is the only place builds are edited. `builds.json` and `public/pdfs/` are generated and committed, so the Action needs no access to the vault.

## Frontmatter schema (vault)

```yaml
type: build                 # required, must be "build"
published: false            # required boolean
name:                       # required, unique, display name
tagline:                    # required, one line
edition: "5.5e"             # required string
classes:                    # required, at least one
  - {class: Paladin, subclass: Oath of Vengeance, level: 6}   # subclass optional; level is a number or "X" for flexible
species:                    # required
role: []                    # required, 1+ of Striker | Frontline Tank | Control | Support
range: []                   # required, 1+ of Melee | Ranged | Skirmisher
structure:                  # required, Mono-Class | Multiclass
primary_stat:               # required, INT | CHA | WIS | DEX | STR
casting: None               # required, None | Pact | Half | Full (spellcasting progression of the build as a whole)
image:                      # optional, file name or vault-relative path of a character image; falls back to the first ![[...]] embed in the note
online_level:               # required, integer 1-20
tier:                       # required, Tier 1 | Tier 2 | Tier 3 | Tier 4
dndbeyond_url:              # required when published; https://www.dndbeyond.com/ only
sheet_public: false         # boolean, shown as a hint if false
pdfs: []                    # [{label, file}], file relative to the vault root, must exist
table_notes: []             # list of strings: homebrew or DM-approval items
```

Body sections by H2 heading: `Pitch`, `Core Loop`, `Key Milestones`, `Table Caveats`. Pitch is required. Others may be empty. Markdown inside sections is kept as raw Markdown in JSON and rendered in the client with a sanitising renderer.

Level `X` means the build is flexible at that level. The class split displays as written; `online_level` carries the number used for filtering.

## `builds.json`

```ts
interface BuildsFile { schema: 1; generated: string /* ISO date, no time-of-day churn: date only */; builds: Build[] }
interface Build {
  id: string;            // slug of name
  name: string; tagline: string; edition: string; species: string;
  classes: { class: string; subclass?: string; level: number | 'X' }[];
  role: Role[]; range: Range[]; structure: Structure; primaryStat: Stat;
  casting: Casting;
  image?: { card: string; full: string };   // public/art/<id>-card.webp (460 px wide), <id>-full.webp (1200 px wide)
  onlineLevel: number; tier: Tier;
  dndbeyondUrl: string; sheetPublic: boolean;
  pdfs: { label: string; file: string /* public/pdfs/... */ }[];
  tableNotes: string[];
  pitch: string; coreLoop: string; milestones: string; caveats: string;
}
```

The taxonomy is defined once in `shared/taxonomy.json`. Python (sync) and TypeScript (UI) both read it, so a new tag is a one-file change.

## Images

You generate character images and keep them in the vault (`images/`, or anywhere in the vault).

- Reference: `image: dwarf-bladesinger.png` in frontmatter, or just embed `![[dwarf-bladesinger.png]]` in the note and the first embed is used. A file name is looked up recursively in the vault (skipping dot-folders). Zero or several matches is an error.
- Sync re-encodes each image with Pillow to WebP at two sizes (card 460 px, full 1200 px, aspect kept), written to `public/art/`. Re-encoding strips PNG text chunks and EXIF, which is where AI generators put prompts and settings.
- Unchanged sources are skipped (hash recorded in `public/art/manifest.json`), so output stays stable and diffs stay small.
- Card: the image replaces the glyph in the crest (cropped to the crest, focus at top-centre; an optional `image_focus: top|center` can come later). The tier badge stays over it. Detail panel shows the full image.
- No image: the stat-tinted glyph crest is used.
- Files stay small for Pages: WebP at quality 82 is about 40 KB (card) and 200 KB (full).

## Casting

`casting` describes the build's overall spellcasting: **None** (no spells), **Pact** (Warlock-only slots), **Half** (Paladin, Ranger, Artificer style), **Full** (Wizard, Cleric and similar, or a mix reaching full progression). It is a filter dimension and a shelf grouping, and shows as a small caster mark on the card footer. Values are an assumption, listed as Q11.

## Sync script

- Python 3, standard library plus `PyYAML`. Run with `py.exe scripts\sync_builds.py`.
- Reads `VAULT_PATH` from env or `.env`. Refuses to run if the path is inside the repo.
- Collects notes under `Builds/` with `type: build` and `published: true`. Validates, then writes in one step (temp file, then rename) so a failed run leaves the old output.
- `pytest` tests on fixtures in `scripts/tests/fixtures/` (never the real vault).

## Frontend

- Vite + React + TypeScript, no router library. State lives in a small store and is mirrored to the URL hash (`#/?role=Striker&q=lock&b=bladesinger-blender`).
- `vite.config.ts` uses `base: './'` so the site works under any sub-path. Hash state avoids the Pages 404-on-refresh problem.
- Fonts via `@fontsource/cinzel` and `@fontsource/crimson-text`, bundled.
- Theme: copy `tokens.css` and `base.css` from the author's book-library app as the starting point. Same variables (`--bg`, `--panel`, `--accent`, `--plank-*`, `--ribbon`), same dark and light sets.
- Markdown: `marked` plus `DOMPurify`, or `react-markdown` without raw HTML. Only text from our own vault, but sanitise anyway.
- Tests: `vitest` for filter logic, hash parsing and planner coverage. Typecheck and build in CI.

## Card (see `docs/mockups/card-layout.html`)

Portrait card, about 230 px wide.

1. **Crest header:** gradient and glyph tinted by primary stat (INT blue, CHA plum, WIS green, STR amber, DEX teal), or the character image when one exists. Tier and online level badge bottom-left. Ribbon top-right for favourites in the planner or for "new".
2. **Name** in Cinzel, class split and species underneath.
3. **Tag row:** role chips (accent), then range chips.
4. **Pitch**, clamped to three lines.
5. **Footer:** primary stat and structure on the left, a red "N table notes" badge on the right when present.

Cards sit on wooden-plank shelf rows with a plank header (group name, count) and a shelf board under each row, as in the library. Hover lifts the card 6 px. Selected cards get an accent ring.

## Detail panel

Right-hand panel (380 px, full-screen sheet on phones): header with name and tagline, class split, chips, Pitch, Core Loop, Key Milestones (table), Table Caveats, table-notes list, and a button row: **Open D&D Beyond**, one button per PDF. A hint shows when `sheet_public` is false.

## Deploy

`.github/workflows/pages.yml`: checkout, setup-node, `npm ci`, `npm test`, `npm run build`, `actions/upload-pages-artifact`, `actions/deploy-pages`. Permissions: `contents: read`, `pages: write`, `id-token: write`. Repo Settings, Pages, Source: GitHub Actions.

## Repo layout

```
scripts/sync_builds.py, scripts/tests/
shared/taxonomy.json
src/            React app (theme/, components/, store/, data/builds.json)
public/pdfs/    generated
docs/spec/, docs/mockups/
.github/workflows/pages.yml
README.md, SETUP.md   (authoritative current state)
```
