# R11 Recommended Magic Items

Branch `feature/magic-items`, worktree `magic-items`, from `main` at bd77818. Local commits only, nothing pushed or merged. The vault was read only. Test data is synthetic.

## What the real note has

`Builds/Bladesinger Blender.md` gained one body section, `## Recommended Magic Items`, after `## Weaknesses & Watch-Outs`: three bullets (`**Uncommon:**`, `**Rare:**`, `**Very Rare:**`) with italics and an arrow. The frontmatter has no new field: every key is already known (`background`, `dndbeyond_url`, `table_notes`, `pdfs` and so on). The regenerated build differs from the committed one only by the new `recommendedMagicItems` key.

## Changes

- `shared/builds.schema.json`: optional `recommendedMagicItems`, string, `minLength` 1. Not in `required`, so existing builds stay valid.
- `src/types/build.ts`: `recommendedMagicItems?: string`.
- `scripts/sync_builds.py`: `SECTIONS` maps `recommended magic items` to `recommendedMagicItems`. Heading match is the existing one (case-insensitive, trimmed, trailing `#` allowed, first duplicate wins). The JSON key is written only when the section has text.
- `src/components/detail/logic.ts`: `detailSections` adds "Recommended Magic Items" after Weaknesses. Empty or absent is dropped by the existing filter. `DetailPanel` is unchanged: it renders every section through the existing markdown component (no raw HTML), and the Table notes block still follows all sections.
- Tests: pytest `test_recommended_magic_items_section` (present, absent key, tolerant heading, empty section). Vitest: `recommended magic items (R11)` in `tests/detail.test.ts` (order, blank omitted, panel order between Weaknesses and Table notes, markdown rendered, `<script>` not rendered, heading absent when no data) and `recommendedMagicItems is optional text (R11)` in `tests/contract.test.ts` (ajv: absent and text valid, empty and number invalid). The sample fixture and `scripts/tests/make_fixtures.py` plus the Alpha Striker fixture note carry the section; Beta and Draft do not.
- Docs: README, SETUP, `docs/spec/01-requirements.md` (S1, G4), `02-design.md` (sections, JSON type, panel), `03-tasks.md` (R11). The repo keeps no copy of the vault template, so nothing else to edit.

## Template snippet for the vault (not applied)

Add to `99 - Templates/Build Template.md` after the `## Weaknesses & Watch-Outs` section:

```markdown
## Recommended Magic Items

- **Uncommon:** *Item* (why it fits), or *Item*.
- **Rare:** *Item* (why it fits), or *Item*.
- **Very Rare:** *Item* (why it fits), or *Item*.
```

Add the same section to `Builds/Sample Build.md` (still `published: false`). For `Home.md`, add `Recommended Magic Items` to the section list if it documents one. The section is optional, so do not add it to Needs attention (or list it there marked "(info)" like `dndbeyond_url`).

## Real vault sync

1. `sync_builds.py --vault "G:\Google Drive\Obsidian\Build Armoury"` FAILED, exit 1, nothing written:
   `error: Noble Genies Palalock.md: pdfs[1].file: 'pdfs/noble-genies-palalock-lvl7.pdf' is not an existing .pdf file`
   This note appeared at 22:54 (`published` build with a second PDF entry whose file is not in the vault `pdfs/` folder). It is not part of this item. Sync was not loosened. The author must add the PDF or fix the path, or unpublish the note.
2. To verify this item, I synced a temp copy (`%TEMP%\r11vault`) holding only `Bladesinger Blender.md` and the vault PDF. Exit 0, 1 build. Only `recommendedMagicItems` changed in the build. The PDF is byte-identical to the committed copy (SHA-256 `6FA23BF3...C3A304`, same as the vault file), so no PDF change and the R7 metadata findings still apply.
3. Committed `src/data/builds.json` as its own commit. It holds one build, as before. Re-run sync against the real vault once the Noble Genies note is fixed; that will add its build and PDFs.

## Gates (one at a time)

- typecheck: clean
- vitest: 73 passed, 6 files (includes the schema check on `src/data/builds.json`)
- pytest (`.venv`): 61 passed
- build: clean
- privacy grep of tracked files (author names, `G:\`, Google Drive, user paths, LAN IPs) outside `docs/review` and `docs/progress`: only the spec line describing the check and the test inputs for it. `docs/progress/R10-merge.md` already mentions the author name from before this branch.

## Not checked

- Browser view. A dev server ran on port 5175 (200 OK, now stopped), but the browser tool refused it because `localhost:5175` is not in Settings, Browser, Local preview origins. The panel was checked only through server-side render tests.
- The vault template, Home and Sample Build were not edited, and the Dataview queries were not run.
- The Noble Genies Palalock note was not validated beyond the one sync error above.
- Italics inside bullets with a long arrow line rendering on a narrow phone sheet.
