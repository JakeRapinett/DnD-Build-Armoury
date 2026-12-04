# Setup

Step-by-step for Windows (PowerShell). Placeholders: `<user>` is your GitHub username, `<vault>` is the path to your Obsidian vault.

## 1. Install

- Node.js 22 (see `.nvmrc`) and Git.
- Python 3 via the `py.exe` launcher. Use `py`, not `python`: on Windows the bare `python` command can resolve to a Store alias that does nothing.

```powershell
npm.cmd ci
```

Use `npm.cmd` in PowerShell if `npm` is blocked by the execution policy.

## 2. Python environment for sync

```powershell
py -m venv .venv
.venv\Scripts\python.exe -m pip install -r scripts\requirements.txt
```

## 3. Point sync at the vault

```powershell
Copy-Item .env.example .env
```

Edit `.env` and set `VAULT_PATH=<vault>`. `.env` is gitignored. The vault must be outside this repo; sync refuses a path inside it.

## 4. Run sync

Dry run first. It prints what would change and writes nothing.

```powershell
npm.cmd run sync -- --dry-run
npm.cmd run sync
```

Sync writes three generated outputs, all of which you commit:

- `src/data/builds.json`
- `public/art/` (WebP card and full images)
- `public/pdfs/` (PDFs referenced by published builds)

Only notes marked published reach these outputs.

## 5. Run locally

```powershell
npm.cmd run dev        # dev server
npm.cmd test           # tests, including the builds.json schema check
npm.cmd run build      # type check and production build into dist/
```

Check the sub-path build before the first deploy. The site is served under `/build-armoury/` on GitHub Pages:

```powershell
npm.cmd run build
npx.cmd vite preview --base /build-armoury/
```

Open the printed URL and confirm the gallery, fonts, an image and a PDF link load, and that refreshing a selected build keeps working.

## 6. Before the first deploy

The CI runner has no vault and no Python. It builds from what is committed. Before pushing:

1. Run `npm.cmd run sync`.
2. Commit `src/data/builds.json`, `public/art/` and `public/pdfs/`.

`src/data/builds.json` is required at runtime. If it is absent, the production build still succeeds (the data file is loaded through a glob), but the deployed site would show the empty state ("No builds have been published yet"). CI therefore fails when the file is absent or when an image or PDF path in it has no file under `public/` (`scripts/check_data.mjs`). In CI, `npm test` validates the file against `shared/builds.schema.json`, so a malformed file fails the workflow before anything is deployed.

## 7. Create the repo and push

Create a public repository named `build-armoury` on GitHub (empty, no README), then:

```powershell
git remote add origin https://github.com/<user>/build-armoury.git
git push -u origin main
```

## 8. Enable Pages

Repo Settings, Pages, Source: **GitHub Actions**. The workflow `.github/workflows/pages.yml` runs on every push to `main` (and runs tests and build, without deploying, on pull requests) and can be started manually from the Actions tab (`workflow_dispatch`).

The site appears at `https://<user>.github.io/build-armoury/`.

## 9. Privacy checklist

The repo and the site are public. Before each push:

- Only published builds are in `src/data/builds.json`, `public/art/` and `public/pdfs/`. Open the PDFs and images you are about to commit.
- No vault path, real names, emails or IP addresses in committed files. `.env` stays untracked (`git status` should not list it).
- Image metadata is stripped by sync; do not copy images into `public/` by hand.
- PDFs can carry author metadata and embedded names. Check their properties.
- Search the diff: `git diff --cached` and `git grep -i "<your name>"`.
- Weaknesses & watch-outs, Recommended Magic Items and table notes written in the vault are published verbatim for published builds.

## 10. Add images and PDFs

Everything is authored in the vault; do not edit `public/` by hand.

- Image: set `image` in the build note's frontmatter, or embed the first image with `![[file.png]]`. Sync finds it by file name in the vault and writes WebP files to `public/art/`.
- PDF: list it under `pdfs` in the frontmatter, with the path relative to the vault root. Sync copies it to `public/pdfs/`. The copied file is renamed to a lowercase slug of its name (`Foo #1.pdf` becomes `foo-1.pdf`). Two PDFs that slug to the same name are an error.
- Run `npm.cmd run sync -- --dry-run`, then `npm.cmd run sync`, commit the changes and push. Files no published build references are removed from `public/` by sync.
