# scripts

`sync_builds.py` copies published builds from the Obsidian vault into the repo. Rules are in `docs/spec/02-design.md` (Sync rules).

## Setup

```powershell
py.exe -m venv .venv
.venv\Scripts\python.exe -m pip install -r scripts\requirements.txt
```

Set `VAULT_PATH` in the environment or in `.env` (see `.env.example`). Never call `python` or `py` directly on this machine.

## Run

```powershell
.venv\Scripts\python.exe scripts\sync_builds.py --dry-run   # report only, writes nothing
.venv\Scripts\python.exe scripts\sync_builds.py             # write
```

Reads `<vault>/Builds/*.md` where `type: build` and `published: true`. Writes `src/data/builds.json`, `public/art/*.webp` plus `public/art/manifest.json`, and `public/pdfs/*.pdf`. It removes art and PDFs that no published build references. Paths in the JSON have no `public/` prefix.

Exit codes: 0 success, 1 validation, privacy or write failure (nothing is written on validation failure), 2 configuration error (no vault, vault inside the repo).

## Privacy check

Fails on LAN IPs, loopback and link-local addresses, `localhost`, Windows and POSIX user paths (`C:\Users\...`, `/home/...`), email addresses and deny-listed words in any build's output. Sync prints a warning when no deny-list words are configured, and a warning for each note in `Builds/` that is skipped (no frontmatter, `type` not exactly `build`, invalid YAML). Deny-list sources: `PRIVACY_DENY` (comma separated, env or `.env`) and a `.privacy-deny.txt` in the repo root (one word per line, `#` comments; `PRIVACY_DENY_FILE` overrides the path). `.privacy-deny.txt` is in `.gitignore`. Better, keep the list outside the repo and set `PRIVACY_DENY_FILE` to its path in `.env`. The check covers the JSON text only. It does not read inside PDFs or images.

## Known limits

- PDF Author/Creator warnings only see plain-text Info dictionaries, not compressed object streams.
- Images are never upscaled; a source narrower than 460 or 1200 px keeps its width.

## Tests

```powershell
.venv\Scripts\python.exe -m pytest scripts -q
```

Tests use only `scripts/tests/fixtures/vault` (synthetic, copied to a temp folder per test). `scripts/tests/make_fixtures.py` regenerates the PNG, PDF and notes.
