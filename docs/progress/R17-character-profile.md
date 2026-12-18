# R17 Character profile (mock Option A)

Branch `feature/character-profile`, from main 15b1761. Not pushed, not merged.

## What changed
- Optional frontmatter `character_name` and `image_alt`, sync maps them to `characterName` and `imageAlt` (empty omits the key, non-text is an error).
- Optional `## Backstory` body section, synced to `backstory` (Markdown, last key). The privacy check runs on the whole build object, so all three fields are covered.
- `shared/builds.schema.json` and `src/types/build.ts` updated (all optional, `minLength: 1`).
- Detail panel: portrait column (190 px, 1200 px WebP, cover, top, gold border) left of title, subtitle, tagline, chips, buttons and Pitch at 1200 px and wider, where the panel widens to 560 px (`:has()` on `.app`). Below 1200 px, including the sheet at 900 px and under, the art stacks above. No image: layout as before. Art hides on load error (`useImageOk`).
- `characterName` is a gold italic subtitle under the build name in the panel and on the card, only when set. Sort and filters unchanged.
- Backstory is a native collapsed `details`/`summary` with an `h3` "Backstory", last in the panel, only when set.
- Image alt: `imageAlt`, else "Portrait of <characterName or name>" (was "Artwork for <name>").
- Fixture `tests/fixtures/builds.sample.json` gained "Profile Sample Summoner" with all three fields. `src/data/builds.json` is untouched.

## Tests
- pytest: new profile tests in `scripts/tests/test_sync.py` (output, camelCase, key order, optional/empty, non-text, empty Backstory, privacy in backstory and character name, deny word).
- vitest: `tests/detail.test.ts` (alt rules, art, subtitle, collapsed backstory last, absence, card subtitle, A-Z by build name), `tests/contract.test.ts` (schema).

## Decision to review
The 380 px panel cannot hold a 190 px column plus readable text, so the side-by-side layout starts at 1200 px viewport width with a 560 px panel. Between 901 and 1199 px the art stacks.

## Suggested vault template text (not applied; the vault was not edited)
Frontmatter, after `background`:
```yaml
character_name:        # optional, e.g. the character's own name
image_alt:             # optional, alt text for the portrait
```
Body, as the last section:
```markdown
## Backstory

(optional, Markdown; shown collapsed at the bottom of the panel)
```
