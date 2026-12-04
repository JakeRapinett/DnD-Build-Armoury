# R12: PDF names in vault notes, and a PDF scrub in sync

Branch `feature/magic-items`. Sync used `.venv` (see R6).

## 1. Vault edits (author-authorised, one line each)

Each note was backed up to `%TEMP%` first, edited with a file-edit tool, then compared byte for byte with the backup. Only the one `pdfs:` line differs in each. UTF-8, no BOM, LF kept, no non-ASCII in the new line. No PDF was renamed or moved.

| Note | New `file` |
|---|---|
| Noble Genies Palalock.md | `pdfs/theory craft - genie paladin x warlock - level 7.pdf` |
| Vengeance Lockadin.md | `pdfs/theory craft - vengance paladin x warlock - level 7.pdf` (author's spelling) |
| Hollow Warden Skirmisher.md | `pdfs/theory craft - hollow warden - level 7.pdf` |

## 2. Finding: the author's PDFs carry a personal handle at source

All three new source PDFs (and not the Bladesinger one) hold a filled-in `PLAYER NAME` form field whose value is a personal handle (author name plus a number). It sits in the field value (`/V`) and the appearance stream, once per page. The vault originals were not touched. The author may want to clear that field in the source PDFs too.

## 3. Fix in sync (`scripts/sync_builds.py`)

- `scrub_pdf()` runs on the COPIED bytes only (pypdf). It clears `/V` and empties the appearance stream of any text field whose name matches `player name`, or whose value contains a deny-listed word. It drops Info `/Author` and the XMP `/Metadata` stream, and sets a fixed file ID. Output is deterministic (a second sync reports "pdfs to copy: none").
- `pdf_leaks()` scans the OUTPUT PDF (raw bytes, decompressed streams, object strings and field values) for deny words. A hit fails the sync. A PDF pypdf cannot read also fails the sync ("cannot scrub PDF"), so nothing unscrubbed is published.
- `scripts/requirements.txt`: `pypdf==7.2.0` (the maintained successor of PyPDF2; 7.2.0 is the current release on PyPI).
- Tests: 4 new in `scripts/tests/test_sync.py` (generated PDF with filled fields: value gone, page count equal, other field kept, deterministic, deny-word field cleared, sync publishes scrubbed copy, unreadable PDF fails, surviving deny word fails). The sample fixture PDF is now a real one-page PDF, because the old hand-made one could not be parsed.
- Limit: the scrub clears text fields only. A handle typed as page content (not a form field) is only caught by the deny-word scan, which needs `PRIVACY_DENY` or `.privacy-deny.txt` set.

## 4. Verification of the published PDFs (all 4)

Searched raw bytes and every inflated stream for the author's handle, surname, first name and partner's name: 0 hits in all four. Info has no `/Author`, no XMP, no PLAYER NAME value. Page counts equal the sources (5, 6, 5, 5). In Hollow Warden, 874 form widgets remain; the 3 PLAYER NAME ones are blank and the other 223 filled values (name, class, race, stats) are kept. Page text extraction length is identical.

Rendering: I rendered every page of Hollow Warden source and output with pdfium (installed in the venv only, not a project dependency). All 5 pages are pixel-identical. That also means pdfium does not draw the handle in the source, so the render cannot show the name box going blank; the blanking is proven by the byte and field checks above, not by the image. Other viewers may draw it in the source.

Sync ran with `PRIVACY_DENY` set to the handle, surname and first name, and passed. The real vault has no deny list configured, so the sync warns "name checks are off"; the author should set one.

## 5. Commits and gates

`bd19128` code and tests, `edf2f46` builds.json, `29e5c1b` public/pdfs. Gates one at a time: typecheck clean, vitest 73 passed, pytest 65 passed, build passed. Privacy grep (author names, `C:\Users`, `G:\`) of builds.json and public: no hits. Not checked in a browser.
