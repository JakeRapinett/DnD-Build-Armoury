# R6: real vault sync (Bladesinger Blender)

Branch `feature/review-fixes`, worktree `fixes`. Vault read only. Sync used `.venv` (created from `scripts/requirements.txt`, gitignored) because `jsonschema` was not installed for `py.exe`.

## 1. Sync against the real vault: FAILED validation (2 errors, nothing written)

```
error: Bladesinger Blender.md: role: ['Skirmisher'] not in Striker, Frontline Tank, Control, Support
error: Bladesinger Blender.md: pdfs: must be a list of {label, file}
sync failed: 2 problem(s); nothing written.
warning: privacy: no deny-list words configured (PRIVACY_DENY or a deny file), so name checks are off
```

Both are mistakes in the note, and the validator is right to reject them. I did not loosen sync. The author must change the note:

1. `role:` lists `Skirmisher`. Skirmisher is a `range` value (already listed there). Remove it from `role`.
2. `pdfs:` is written as a map (`level 7: pdfs/theory craft ... level 7.pdf`). Use a list:
   ```yaml
   pdfs:
     - label: Level 7
       file: pdfs/theory craft - bladesinger x fighter - level 7.pdf
   ```

## 2. Verification run on a corrected temp copy

Copied the vault note and `pdfs/` to `%TEMP%\r6vault`, applied only those two edits, synced. Result: 1 published build, `builds.json` written, 1 PDF copied (`public/pdfs/theory-craft-bladesinger-x-fighter-level-7.pdf`). Warning: the PDF has a non-empty `/Creator` entry; author should check it is safe to publish. The current untracked `src/data/builds.json` and `public/pdfs/` come from this temp copy. Re-run sync after fixing the real note.

The vault file is clean UTF-8. The garbled characters seen in the PowerShell console were a console encoding artefact only. Dashes and arrows reach `builds.json` as U+2014, U+2013, U+2192.

## 3. Field by field

| Note field | builds.json | Detail panel / card |
|---|---|---|
| name, tagline, edition, species | same | OK (edition not displayed, by design) |
| background `Scribe (Skilled)` | `background` | OK, "Shadar-kai · Scribe (Skilled)" on card and panel |
| classes (Fighter 1, Wizard/Bladesinging `X`) | same, level `"X"` kept as string | OK: "Fighter 1 / Wizard (Bladesinging) X" |
| role, range | `["Striker"]`, `["Melee","Skirmisher"]` (after fix) | OK, chips and card tags; filters populated |
| structure, primary_stat, casting | `Multiclass`, `INT`, `Full` | OK ("INT · Multiclass · Full", "Full caster") |
| online_level, tier | 4, `Tier 2` | OK ("Tier 2 · online Lv 4") |
| image (empty, no embed) | no `image` key | OK: crest glyph fallback shown |
| dndbeyond_url, sheet_public | `dndbeyondUrl`, `sheetPublic: true` | OK: "Open D&D Beyond" button, no sheet-hint |
| pdfs (after fix) | label `Level 7`, file `pdfs/theory-craft-...-level-7.pdf` (slugged) | OK: "Level 7" button |
| table_notes (3) | `tableNotes`, text intact incl. em dash | OK: "3 table notes" badge on card, list in panel |
| tags | not carried | by design |
| Pitch | `pitch` | Panel OK. **Card excerpt showed raw `*Vex*, *Nick*`: fixed (below)** |
| Signature Moment | `signatureMoment` | OK, styled quote block, italics render |
| Signature Kit | `signatureKit` | OK, bold labels, italics, bullets |
| Core Loop | `coreLoop` | OK, inline code, arrows, en dash ranges |
| Key Milestones | `milestones` (GFM table) | In the render check I confirmed the heading is present; table/Party Synergy/Weaknesses lower on the page were not visually inspected (see section 6) |
| Party Synergy, Weaknesses & Watch-Outs | `partySynergy`, `weaknesses` | Headings present; panel title is "Weaknesses & watch-outs" (case differs from the note heading, by design) |

## 4. Fix

Card pitch excerpt (`src/components/card/BuildCard.tsx`) printed the markdown source. Added `plainText()` in `src/components/card/format.ts` (drops `*`, `_`, backticks, keeps link text) and used it in the card. Test added in `tests/review-fixes.test.ts`. Search (`src/lib/filter.ts`) still matches against raw pitch; text without marks still matches, a query containing `*` would not. Left alone.

## 5. Gates (one at a time)

- typecheck: clean
- vitest: 60 passed (6 files)
- pytest (`scripts/tests`): 60 passed
- build: succeeded
- privacy scan (`git grep -i` for first name, surname, `G:\`, `Google Drive`, DDB character id, over tracked files except `package-lock.json`): only generic "Google Drive" mentions in `docs/review/*` and `docs/progress/integration.md`, no names or paths. Not scanned for the partner's name (not in the deny list I have).

## 6. Not checked

- Browser check on `localhost:5173` covered the card and the top of the detail panel (screenshot). I did not visually inspect the lower sections (milestones table, Party Synergy, Weaknesses, Table notes list) beyond their headings in the accessibility snapshot.
- No image exists for this build, so card and full art rendering with a real image is untested.
- The real `.md` was not synced successfully; section 2 used an edited copy.
- Not committed: `src/data/builds.json`, `public/pdfs/*` (author's launch step). Nothing pushed.
