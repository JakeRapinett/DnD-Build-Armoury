# R7: launch sync (Bladesinger Blender)

Branch `feature/review-fixes`, worktree `fixes`. Nothing pushed or merged.

## Authorised vault edit

The author authorised one edit to `Builds/Bladesinger Blender.md`: replace the broken `pdfs:` entry (a single quoted string with U+00A0 characters between the keys) with a `label` / `file` map. Backup of the original: `%TEMP%\Bladesinger Blender.md.bak` (that resolved to the session scratch folder, `C:\Users\<user>\.kiro\crew\scratch\121ec6d6`).

The edit was a full-file rewrite with the file-edit tool, because an exact-match replace could not match the NBSP characters. Verification afterwards, byte-level against the backup: only the `pdfs:` line changed (1 line became 2), no BOM, no CR, no non-ASCII character in the new lines, every other line identical, file 5217 bytes against 5219.

## Commands and results

1. Removed stale generated output (done earlier; `.gitkeep` files restored).
2. `.\.venv\Scripts\python.exe scripts/sync_builds.py --vault "G:\Google Drive\Obsidian\Build Armoury"`: exit 0. 1 published build (`bladesinger-blender`), `Sample Build.md` skipped (not published), `builds.json` written, 1 PDF copied, no art. Warning: no privacy deny-list configured, so name checks in sync were off.
3. `builds.json`: contains the build with all v2 fields (background, casting, classes, coreLoop, dndbeyondUrl, edition, milestones, partySynergy, pdfs, pitch, primaryStat, range, role, sheetPublic, signatureKit, signatureMoment, species, structure, tableNotes, tagline, tier, weaknesses, onlineLevel). No `image` key (the note has no image). `pdfs`: `Level 7` -> `pdfs/theory-craft-bladesinger-x-fighter-level-7.pdf`. The file exists in `public/pdfs` (605,596 bytes).

## PDF metadata

Document info dictionary: `/Author` empty, `/Title` empty, `/Producer` `PDFsharp 6.1.1`, `/Creator` `PDFsharp 6.1.1 (www.pdfsharp.net)`. Embedded page content also names Adobe Illustrator 22.1 and Adobe InDesign CS6 as creator tools, and XMP shows `CreatorTool` Adobe Illustrator CS6 with 2014 dates. XMP `dc:creator` is empty. No personal name or path found in the metadata or in decompressed streams (searched for the author's names, `C:\Users`, `G:\`, `Google Drive`).

## Privacy scan

Searched the committed `builds.json` and the PDF (including decompressed streams) for the author's first name and surname, the partner's first name, user paths, `G:\` and `Google Drive`: no hits. The `dndbeyondUrl` carries a D&D Beyond character ID, which is a public sheet link (`sheet_public: true`).

## Commit

`555efc8` "Add first real build: Bladesinger Blender": `src/data/builds.json` (+56) and the PDF. `public/art` has no new files, so nothing from it is committed.

## Gates (run one at a time, after the commit)

- typecheck: clean
- vitest: 60 passed, 6 files (the schema check against `builds.json` ran in this run; no skipped tests were reported)
- build: succeeded

## Not checked

The PDF was not opened in a viewer. The pytest suite was not re-run (no script changes). The browser view of the real data was not re-checked. `R7-launch-sync.md` itself is uncommitted.
