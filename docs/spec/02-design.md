# 02 - Design

## Pipeline

```
Vault (Obsidian)                Repo
Builds/*.md      --sync_builds.py--> src/data/builds.json
pdfs/*.pdf       --copy------------> public/pdfs/*.pdf
images           --Pillow WebP-----> public/art/*.webp
                                     Vite + React --build--> dist/ --Action--> GitHub Pages
```

The vault is the only place builds are edited. `builds.json`, `public/pdfs/` and `public/art/` are generated and committed, so the Action needs no access to the vault.

## Contract files (single source of truth)

| File | Role |
|---|---|
| `shared/taxonomy.json` | Allowed values per dimension, in display and shelf order, plus labels, multi-valued dimensions and crest colour hints. |
| `shared/builds.schema.json` | JSON Schema (draft 2020-12) for `builds.json`. |
| `src/types/build.ts` | Hand-written TS types that mirror the schema. A vitest asserts its arrays equal `taxonomy.json`. |
| `tests/fixtures/builds.sample.json` | Five SAMPLE builds that conform to the schema. The only fake data in the repo. |

Taxonomy keys are camelCase: `role`, `range`, `structure`, `primaryStat`, `tier`, `casting`, `edition`. Frontmatter uses snake_case (`primary_stat`); the mapping to camelCase happens only inside the sync script. Array order is display order, and shelf order. `multiValued` lists `role` and `range`; the other dimensions hold one value.

### Dev versus production data

- The app reads `src/data/builds.json`. Sync generates it. It does not exist until the author runs sync, and it is never written by hand or by a worker.
- Tests and dev fall back to `tests/fixtures/builds.sample.json` through an import that exists in dev only (`import.meta.env.DEV`), so the sample data is tree-shaken from production builds. A production build with no `src/data/builds.json` fails with a clear message.
- Vitest uses the sample file directly.

## Frontmatter schema (vault)

```yaml
type: build                 # required, must be "build"
published: false            # required boolean
name:                       # required, unique (case-insensitive), display name
tagline:                    # required, one line
edition: "5.5e (2024)"      # required, must equal the taxonomy value
classes:                    # required, at least one
  - {class: Paladin, subclass: Oath of Vengeance, level: 6}   # subclass optional; level is an integer 1-20 or exactly "X"
species:                    # required
background:                 # optional text, e.g. Scribe (Skilled); shown after species
character_name:             # optional text; gold italic subtitle under the build name (panel and card). The build name stays the title and sort key
image_alt:                  # optional text; alt text for the portrait. Default: "Portrait of <character_name, else name>"
role: []                    # required, 1+ of Striker | Frontline Tank | Control | Support | Summoner
range: []                   # required, 1+ of Melee | Mid-Range | Ranged | Skirmisher
structure:                  # required, Mono-Class | Multiclass
primary_stat:               # required, INT | CHA | WIS | DEX | STR
casting: None               # required, None | Pact | Third | Half | Full
image:                      # optional, file name of a character image; falls back to the first image embed in the note
online_level:               # required, integer 1-20
tier:                       # required, Tier 1 | Tier 2 | Tier 3 | Tier 4
dndbeyond_url:              # optional, even when published; if non-empty must start with https://www.dndbeyond.com/
sheet_public: false         # boolean, shown as a hint if false
pdfs: []                    # [{label, file}], file relative to the vault root, must exist and stay inside the vault
table_notes: []             # list of strings: DM/rules flags only (homebrew, custom items, setting feats); drives the red badge
```

Template defaults: a blank `casting` in the template is a draft. Required fields are enforced only for `published: true`. Absent `pdfs` and `table_notes` mean the same as empty. Home's "Needs attention" list covers name, tagline, role, range, structure, primary_stat, casting, tier, online_level. It also lists a missing dndbeyond_url, marked "(info)" because that field is optional.

`level` accepts an integer 1-20 or exactly `X` (case sensitive; lowercase `x` is an error). `X` means flexible at that level. The class split displays as written; `online_level` carries the number used for filtering.

### Casting values

`casting` describes the build's overall spellcasting: **None** (no spells), **Pact** (Warlock-only slots), **Third** (Arcane Trickster, Eldritch Knight), **Half** (Paladin, Ranger, Artificer style), **Full** (Wizard, Cleric and similar, or a mix reaching full progression). Decided; to change it, edit `taxonomy.json`, the schema, `build.ts`, the vault template and Home.

## Sync rules

- **Slug (`id`):** lowercase the name, NFKD-normalise and drop non-ASCII marks, replace every run of characters outside `a-z0-9` with `-`, trim `-`. An empty slug or a slug collision after slugging is an error. Name uniqueness is compared case-insensitively.
- **Sections:** H2 headings are matched case-insensitively after trimming whitespace. Recognised, in display order: Pitch, Signature Moment, Signature Kit, Core Loop, Key Milestones, Party Synergy, Weaknesses & Watch-Outs, Recommended Magic Items. The legacy heading Table Caveats maps to the same field as Weaknesses & Watch-Outs (if both appear, the first wins). Unknown H2 sections are ignored. H3 and deeper stay inside their parent section. Pitch is required and non-empty; the other six may be empty. Recommended Magic Items is optional: when absent or empty the JSON key is omitted. An optional `## Backstory` section (last in the template) maps to the `backstory` Markdown field and follows the same rule. The privacy check runs on the whole build object, so `characterName`, `imageAlt` and `backstory` are covered.
- **Frontmatter to JSON names:** `character_name` becomes `characterName` and `image_alt` becomes `imageAlt`. Both are optional text; an empty value omits the key and a non-text value is an error.
- **Obsidian syntax:** `[[target]]` and `[[target|alias]]` become plain text (the alias, else the target). Image embeds `![[...]]` are removed from section text. Dataview blocks and callout markers are left as raw Markdown.
- **Images:** the frontmatter `image` file name wins, else the first `![[...]]` embed whose extension is an image type (png, jpg, jpeg, webp, gif). A `|size` alias (`![[x.png|300]]`) is stripped before lookup. Non-image embeds (`![[note]]`) are ignored. A file name is looked up recursively in the vault, skipping dot-folders; zero or several matches is an error.
- **Links:** `dndbeyond_url` is optional (absent or empty is valid, and the key is omitted from the JSON). When non-empty it must start with `https://www.dndbeyond.com/`. Short links and other hosts are rejected.
- **PDFs:** `pdfs[].file` is resolved against the vault root; a resolved path outside the vault (for example `..`) is an error, as is a missing file. Two PDFs with the same base name from different folders are an error. Output goes to `public/pdfs/<name>`.
- **PDF metadata:** a PDF with non-empty `/Author` or `/Creator` produces a warning (not an error). Files are copied unchanged.
- **PDF size:** total size of referenced PDFs above 10 MB warns (S10).
- **Privacy check (S6):** runs inside sync on all output text and fails on LAN IPs (10.x, 172.16-31.x, 192.168.x), email addresses and any word from a deny-list (`PRIVACY_DENY` env var or `.env`, comma separated).
- **Output:** UTF-8 without BOM, LF newlines, stable key order, builds sorted by name. Written to a temp file in the same directory, then `os.replace` (not `os.rename`); a failed or locked replace leaves the old file and exits non-zero. There is no `generated` field, so a no-op sync produces no diff.
- Sync refuses to run if `VAULT_PATH` is inside the repo. Only the single data-layer item may run it against the real vault, and that run only reads the vault. Tests use `scripts/tests/fixtures/`, never the real vault.
- Python 3, `PyYAML`, `Pillow` and `pytest` in `scripts/requirements.txt`. Setup: `py.exe -m venv .venv`, then `.venv\Scripts\python.exe -m pip install -r scripts\requirements.txt`. Run: `.venv\Scripts\python.exe scripts\sync_builds.py`. Never call `python` or `py` directly on the author's machine (Store aliases).

## `builds.json`

Defined by `shared/builds.schema.json`; types in `src/types/build.ts`.

```ts
interface BuildsFile { schema: 1; builds: Build[] }   // no "generated" field
interface Build {
  id: string;            // slug of name
  name: string; characterName?: string; tagline: string; edition: '5.5e (2024)'; species: string; background?: string;
  classes: { class: string; subclass?: string; level: number | 'X' }[];
  role: Role[]; range: Range[]; structure: Structure; primaryStat: Stat;
  casting: Casting;
  image?: { card: string; full: string };   // art/<id>-card.webp (460 px wide), art/<id>-full.webp (1200 px wide)
  imageAlt?: string;     // alt text for the portrait; default "Portrait of <characterName or name>"
  onlineLevel: number; tier: Tier;
  dndbeyondUrl?: string; sheetPublic: boolean;
  pdfs: { label: string; file: string /* pdfs/<file> */ }[];
  tableNotes: string[];
  pitch: string; signatureMoment: string; signatureKit: string; coreLoop: string;
  milestones: string; partySynergy: string; weaknesses: string;
  recommendedMagicItems?: string; // optional markdown bullets grouped by rarity; key omitted when absent   // empty string when the section is absent
  backstory?: string;    // optional markdown from "## Backstory"; key omitted when absent; shown last, collapsed
}
```

Asset paths are stored relative to the site root with no `public/` prefix. The client builds URLs as `import.meta.env.BASE_URL + path`.

## Images

You generate character images and keep them in the vault (`images/`, or anywhere in the vault).

- Reference rules are in Sync rules above.
- Sync re-encodes each image with Pillow to WebP at two sizes (card 460 px, full 1200 px, aspect kept), written to `public/art/`. Re-encoding strips PNG text chunks and EXIF, which is where AI generators put prompts and settings.
- Unchanged sources are skipped (hash recorded in `public/art/manifest.json`), so output stays stable and diffs stay small.
- Card: the image replaces the glyph in the crest (cropped to the crest, focus at top-centre). The tier badge stays over it. Detail panel shows the full image.
- No image: the stat-tinted glyph crest is used (STR amber, DEX teal, INT blue, CHA plum, WIS green; hints in `taxonomy.json`).
- WebP at quality 82 is about 40 KB (card) and 200 KB (full).

## Frontend

- Vite + React + TypeScript, no router library. State lives in a small store and is mirrored to the URL hash.
- **Hash format:** `#/?role=Striker,Support&range=Melee&q=lock&b=bladesinger-blender`. Multi-values are comma-separated in one key, so tag values must not contain commas (the taxonomy and any future tag are checked for this by test). Values are `encodeURIComponent`-encoded. `q` is case-insensitive substring search over name, tagline, species, class names and pitch.
- **Hash behaviour:** an unknown or stale `b=` is ignored. Filter and search changes use `history.replaceState`. Selecting a build uses `history.pushState`, so Back closes the panel. A `hashchange` listener keeps the store in sync.
- **Keyboard:** `/` and Esc shortcuts do nothing while focus is in an input, except Esc in the search box, which blurs it.
- **Randomiser:** `pickRandomBuild(pool, currentId, rng)` in `src/lib/random.ts` is pure with an injectable RNG. `App` passes the filtered results, so the pool follows filters and search; builds are de-duplicated by id, so a build on several shelves counts once. The pick goes through `actions.select`, which pushes the hash. `r` is a `keyAction` (`randomBuild`), ignored while typing, with the help open, or with modifiers. The button (`RandomButton`) is disabled when the pool is empty. The card is not scrolled into view; the detail panel opens.
- `vite.config.ts` uses `base: './'`. Hash state avoids the Pages 404-on-refresh problem and no path-based history is used, so relative assets stay valid.
- Fonts via `@fontsource/cinzel` and `@fontsource/crimson-text`, bundled; both must be in `package.json`.
- Theme: copy `tokens.css` and `base.css` from the author's book-library app as the starting point. Same variables (`--bg`, `--panel`, `--accent`, `--plank-*`, `--ribbon`), same dark and light sets.
- Markdown: `react-markdown` without raw HTML. No DOM sanitiser needed.
- Shelf grouping: the default mode `none` renders one flat shelf with no plank heading, every build once, sorted by `name` with `localeCompare` (case-insensitive, locale-aware). The hash omits it; other modes encode as `group=<dim>`. For the other modes, group order is taxonomy order, not alphabetical. Builds with an empty value for the group dimension cannot occur (all are required). Only role and range can repeat a build across shelves; the repeat marker shows on those.
- Tests: `vitest` for filter logic, hash parsing, taxonomy/type equality and `builds.json` against the schema (D4, using `ajv`). Typecheck and build in CI.
- Visual checks: driving localhost with a browser tool stalls in this environment. The author verifies the UI visually; reviewers rely on code reading, vitest and `npm run build`.

## Card (see `docs/mockups/card-layout.html`)

Portrait card, about 230 px wide.

1. **Crest header:** gradient and glyph tinted by primary stat, or the character image when one exists. Tier and online level badge bottom-left. Ribbon top-right for favourites in the planner or for "new".
2. **Name** in Cinzel, class split and species underneath.
3. **Tag row:** role chips (accent), then range chips.
4. **Pitch**, clamped to three lines.
5. **Footer:** primary stat, structure and a casting mark on the left (for example `INT · Multiclass · Full`; `None` shows no mark), a red "N table notes" badge on the right when present.

Cards sit on wooden-plank shelf rows with a plank header (group name, count) and a shelf board under each row, as in the library. Hover lifts the card 6 px. Selected cards get an accent ring.

## Detail panel

Character profile (R17, mock Option A): when a build has an image, a portrait column (190 px, the 1200 px WebP, `object-fit: cover`, `object-position: top`, gold border like the card crest) sits left of the name, subtitle, tagline, chips, buttons and Pitch block at 1200 px and wider, where the panel widens to 560 px. Below that, including the full-screen sheet at 900 px and under, the portrait stacks above the header. Without an image there is no art column and the layout is unchanged; if the image fails to load the art block hides. `characterName` shows as a gold italic subtitle under the build name, and as a small subtitle on the card, only when set. The title and A-Z sort stay on the build name. `backstory` is the last block in the panel, in a native `details`/`summary` that is collapsed by default, headed "Backstory", and only present when set. It uses the same Markdown renderer as the other sections (no raw HTML).

Right-hand panel (380 px, full-screen sheet on phones): header with name and tagline, class split with species and background (`species · background`), chips, then Pitch, Signature Moment (italic callout), Signature Kit, Core Loop, Key Milestones (table), Party Synergy, "Weaknesses & watch-outs", "Recommended Magic Items" (only when present), a separate bordered "Table notes (check with your DM)" list for `table_notes`, and a button row: **Open D&D Beyond** (hidden when there is no `dndbeyondUrl`), one button per PDF. A hint shows when `dndbeyondUrl` is present and `sheetPublic` is false. The card sub-line also shows `species · background` when a background is set.

## Deploy

`.github/workflows/pages.yml`: checkout, `actions/setup-node` with `node-version: 22`, `npm ci` (needs a committed `package-lock.json`), `npm test` (includes the schema check), `npm run build`, `actions/configure-pages`, `actions/upload-pages-artifact`, `actions/deploy-pages`. The deploy job sets `environment: github-pages`. A `concurrency` group (`pages`, no cancel of in-progress deploys) guards the run. Permissions: `contents: read`, `pages: write`, `id-token: write`. `.nvmrc` pins Node 22. Repo Settings, Pages, Source: GitHub Actions.

Sub-path check (D2): `npm run build`, then `npx vite preview --base /build-armoury/` and confirm the app, fonts, an image and a PDF link load.

## Repo layout

```
scripts/sync_builds.py, scripts/requirements.txt, scripts/tests/
shared/taxonomy.json, shared/builds.schema.json
src/            React app (types/, theme/, components/, store/, lib/, data/builds.json generated)
tests/fixtures/builds.sample.json
public/pdfs/, public/art/    generated
docs/spec/, docs/mockups/, docs/review/
.github/workflows/pages.yml
.nvmrc, package.json, package-lock.json
README.md, SETUP.md   (authoritative current state)
```
