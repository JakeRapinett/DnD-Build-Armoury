# R5 Template v2

Branch `feature/review-fixes`, worktree `fixes`. Local commits only, nothing pushed. All test data is synthetic.

## What changed, per point

1. **Sections.** Order is Pitch, Signature Moment, Signature Kit, Core Loop, Key Milestones, Party Synergy, Weaknesses & Watch-Outs. `scripts/sync_builds.py` `SECTIONS` maps them to `pitch, signatureMoment, signatureKit, coreLoop, milestones, partySynergy, weaknesses`. The legacy heading `Table Caveats` maps to `weaknesses`. Only Pitch is required. Schema, `src/types/build.ts`, `tests/fixtures/builds.sample.json` and the vault fixtures were updated; `caveats` is gone.
   Evidence: pytest `test_new_sections_and_background`, `test_legacy_table_caveats_heading_maps_to_weaknesses`, `test_absent_sections_are_empty_strings`; vitest `detailSections (R5)`.
2. **Background.** Optional frontmatter `background` becomes optional JSON `background`, emitted right after `species`. A non-text value (such as an unquoted number) is an error. The card sub-line and the detail header show `species · background` through `speciesText` in `src/components/card/format.ts`.
   Evidence: pytest `test_background_must_be_text`; vitest `sheet hint and species line`, `DetailPanel render`.
3. **Optional D&D Beyond URL.** Absent, null or empty is valid and the key is omitted from JSON. A non-empty value must still start with `https://www.dndbeyond.com/`. Schema no longer requires `dndbeyondUrl`. The button is hidden without a URL, and the "sheet not public" hint shows only when a URL exists and `sheetPublic` is false (`showSheetHint`).
   Evidence: pytest `test_dndbeyond_url_optional`, `test_dndbeyond_url_present_still_validated` plus the two existing invalid-URL cases; vitest `DetailPanel render`.
4. **Table notes vs weaknesses.** `table_notes` is documented as DM/rules flags only. The detail panel renders it as a bordered block headed "Table notes (check with your DM)", after all sections. Weaknesses render under "Weaknesses & watch-outs". Evidence: vitest `renders table notes and weaknesses under different headings`.
5. **Detail panel.** Sections render through the existing `react-markdown` component (safe behaviour unchanged). Signature Moment gets an italic accent callout (`.detail-moment`). Empty sections are omitted.
6. **Obsidian H1** stays `# {{title}}`. `taxonomy.json` is untouched.
7. **Vault** (outside the repo; edited, nothing published): `99 - Templates/Build Template.md`, `Builds/Sample Build.md` (still `published: false`), `Home.md` (allowed-values rows for background, dndbeyond_url, table_notes; needs-attention keeps `dndbeyond_url` and labels it `(info)`). The Dataview queries and the new notes were not opened in Obsidian.
8. **Docs.** `docs/spec/01-requirements.md` (S1, S2, G4), `02-design.md` (frontmatter, sync rules, JSON type, detail panel), `03-tasks.md` (R5 line), `README.md`, `SETUP.md`.

## Decisions

- New JSON fields `signatureMoment`, `signatureKit`, `partySynergy`, `weaknesses` are required strings that may be empty, matching how `coreLoop` and `milestones` already work. `background` and `dndbeyondUrl` are optional keys.
- If both `Weaknesses & Watch-Outs` and `Table Caveats` appear in one note, the first wins (existing duplicate-heading rule).
- Home keeps listing a missing `dndbeyond_url` in "Needs attention" but only as "(info)".

## Gate

Run one at a time in the worktree: `npm.cmd run typecheck` clean; `npm.cmd test` 58 passed, 1 skipped; `npm.cmd run build` clean; `.venv\Scripts\python.exe -m pytest scripts -q` 60 passed (6 new).

Not checked: a browser view of the new styling, the Dataview queries in Obsidian, and a sync against the real vault.
