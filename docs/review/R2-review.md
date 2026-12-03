# R2 review: detail panel UI, sync script, Pages workflow

Reviewer read `feature/detail-panel`, `feature/data-layer` and `feature/pages` with `git show` and `git diff`. Nothing was run. Line numbers are in the branch named in each heading. The review is by reading only, so the contrast figures are estimates and layout points are unchecked in a browser.

Overall: G1-G8 and G12 are met on paper. There is no must-fix defect in the markdown path. The main risks are a blank production site when `builds.json` is missing, a broken PDF link for file names containing `#` or `?`, and an unprotected deny-list file.

## (a) UI, `feature/detail-panel`

**Must-fix**

- **M1. A missing `builds.json` gives a blank page in production, and CI passes.** `src/lib/data.ts:15-17` throws, and `src/main.tsx:9` runs it at module load before React mounts. `tests/contract.test.ts:43` uses `skipIf(!existsSync)`, and `pages.yml` never runs sync. If the file is not committed, the deploy ships a white page. Fix: add a CI step that fails when `src/data/builds.json` is absent (`test -f`), and have `loadBuilds` return `{schema:1, builds:[]}` so the existing "No builds have been published yet" state shows. Also remove the `skipIf` in CI, for example with `process.env.CI`.

**Should-fix**

- **S1. `encodeURI` breaks file names containing `#` or `?`.** `detail/logic.ts:21,25` use `encodeURI`, which leaves `#` and `?` unescaped, so `Foo #1.pdf` becomes a fragment. Sync accepts any PDF base name (`sync_builds.py:311`). Fix: encode each path segment with `encodeURIComponent`, or make sync slugify copied file names (better, since it also removes case and space pitfalls).
- **S2. A `#anchor` link in vault markdown wipes the view.** `Markdown.tsx:18-22` lets `href="#foo"` through. The hash router then decodes it as an empty state, which clears filters and closes the panel. Fix: render `#` links as plain text, or drop the branch.
- **S3. The mobile filter drawer stays focusable while closed.** `shell.css:28-32` hides it only with `transform`, so Tab walks into off-screen controls. The open drawer has no focus move, no trap and no focus return to the toggle on Esc (`App.tsx:29`). Fix: `visibility:hidden` when closed at 900px or below (or `inert`), and focus the first control on open.
- **S4. Border contrast is low.** `--edge` is about 1.6:1 against `--panel` in dark (#4a3826 on #251b14) and about 2.4:1 in light (#b89b62 on #f8eed3). WCAG 1.4.11 needs 3:1 where a border is the only boundary, as on select, search and `.btn`. Text and chip text pass (dim text is about 7:1 in both themes). I did not read `base.css`. Fix: use a stronger `--edge-control` token for form controls.
- **S5. The header can wrap on desktop and overlap the sticky panel.** `shell.css:20` hard-codes `top:56px; height:calc(100vh - 56px)`, but `.app-header` has no wrap rule above 900px. At 901 px with the sidebar and panel open, `main` is only about 288 px wide. Fix: measure the header height into a CSS variable, or allow wrapping and use `top: var(--header-h)`.

**Nits**

- N1. `DetailPanel.tsx:25` keeps the first `opener`, so after moving between cards focus returns to the first card on close. Update `opener` whenever focus is on a card.
- N2. `DetailPanel.tsx:47` computes `modal` once per render. It is stale after a resize across 900px until the next render. Use a `matchMedia` listener or state.
- N3. `role="complementary"` on an `<aside>` is redundant. `.detail-art` has no width or height attributes, which causes layout shift.
- N4. `keyAction` (`logic.ts:51-53`) lets `/` focus search behind the open help modal. Return null when `helpOpen`.
- N5. A stale `b=` is ignored in state (`hash.ts:57-58`) but stays in the address bar until the next write. Call `writeHash('replace')` after the initial decode.
- N6. `.md table {display:block}` (`detail.css:17`) drops table semantics for assistive technology. Wrap the table in a scroll div instead.
- N7. Protocol-relative links (`//host`) pass `safeUrl`. They are low risk with `noopener`, but filter them if links are meant to be http(s) only.
- N8. `Esc` also closes the panel while typing in search (`logic.ts:45-50`). This is probably acceptable.

**Checked, no finding**

- Markdown: no `rehype-raw`, so inline HTML is shown as text and `<script>` or `<img onerror>` never becomes DOM. `img` is replaced by its alt text, so `data:` image URLs never load. `safeUrl` strips whitespace and control characters before the scheme test, and entity-encoded schemes are decoded by the parser first. External links get `target=_blank rel="noopener noreferrer"`.
- Hash: filters use `replaceState` and selection uses `pushState`. An equal hash is skipped, so there are no duplicate history entries. Back is handled by `popstate`. An unknown `b` is dropped. Values and `q` are percent-encoded per item, so commas and `&` round-trip.
- Base path: `assetUrl` resolves against `BASE_URL`. Base `./` works because routing is hash-only. `--base /build-armoury/` is also fine.
- Fonts are bundled by `@fontsource`, with no runtime network calls (D3).

## (b) `sync_builds.py`, `feature/data-layer`

**Should-fix**

- **Y1. `.privacy-deny.txt` is not in `.gitignore`** (`.gitignore` on both branches; default path `sync_builds.py:86`). A deny list of personal names that gets committed to a public repo leaks exactly what it guards against. Fix: gitignore it, and prefer the env var or `PRIVACY_DENY_FILE` outside the repo.
- **Y2. An empty deny list passes silently** (S6). Print a warning when no words are configured.
- **Y3. Build notes can be dropped without any message.** `collect` skips notes with no frontmatter, a `---` run longer than three dashes (`split_frontmatter:107-112`), or `type` not exactly `build` (`:462`). It also skips notes with invalid YAML unless a plain `type: build` line is found (`:459`). `type: "build"`, `Build` or a YAML typo then vanishes. Fix: warn for any note in `Builds/` that is skipped for these reasons, naming the reason.
- **Y4. Some file reads are not guarded.** `plan.pdfs` reads (`:482`, `:532`, `:557`) and `src.read_bytes()` raise a traceback on an `OSError`. This is realistic on a Google Drive vault with online-only files. Fix: catch `OSError` and report `file: message`.
- **Y5. Public file names are not sanitised.** `pdfs/{src.name}` is copied as is (`:312`). See S1. A slugify step would also fix case-insensitive collisions on Windows.
- **Y6. The privacy check covers few patterns.** It has no Windows or POSIX user paths (`C:\Users\`, `/home/`), loopback or link-local addresses, or `localhost`, and it only checks the JSON text. The README admits PDFs and images are not read. PDF Author and Creator only warn (S10 allows that). Add a path pattern.

**Nits**

- Z1. Writes are per-file atomic but not transactional across files. A failure part way leaves art updated and `builds.json` old (`:553-566`). A re-run fixes it.
- Z2. `manifest_old` that is valid JSON but not a dict raises `AttributeError` at `:362`. Add `isinstance`.
- Z3. `image: "[[x.png]]"` gives the error `'x.png]]' is not a png...`. Strip `[[ ]]` or word the message.
- Z4. The vault index includes `99 - Templates`. An image with the same name there gives "matched 2 files". Exclude the template folder.
- Z5. `[[Note#Heading]]` without an alias is shown as raw `Note#Heading` text (`:129`).
- Z6. `first_image_embed` also scans code fences and unrelated sections. `os.walk` ignores symlinked folders but a symlinked file could point outside the vault. Resolve and check `is_inside` for images too (only PDFs are checked, `:300`).
- Z7. Unquoted YAML dates and bare numbers become `date` or `int` and give the generic "required, non-empty text" message (for example `name: 1984`). Name the type in the error.

**Checked, no finding**

- Path traversal for PDFs: absolute paths and `..` are caught by `is_inside` after `resolve()`.
- `X` level, empty lists (`table_notes:`, `pdfs:`, `role: []`) and booleans masquerading as ints are handled.
- Output is deterministic: sorted by casefold name then id, `ensure_ascii=False`, LF, no BOM, `os.replace`. The tmp file is removed on failure. There is no `generated` field.
- Nothing is written when any error exists. Exit codes are 0, 1 and 2.
- Stale PDF and art removal is in place. The vault inside the repo is refused. BOM and CRLF in notes are handled.

## (c) Pages workflow, `feature/pages`

- Versions: `checkout@v7`, `setup-node@v7`, `configure-pages@v6`, `upload-pages-artifact@v5` and `deploy-pages@v5` all exist as tags on the actions repos today (`git ls-remote`). They are major-version tags, not SHA-pinned. That is acceptable for first-party `actions/*`. Optional hardening: pin SHAs and add Dependabot for `github-actions`.
- Permissions are right: workflow-level `contents: read, pages: write, id-token: write`. The build job does not need `pages`/`id-token`, so scope them to the deploy job (nit).
- `concurrency: pages` with `cancel-in-progress: false`, `environment: github-pages` with `page_url`, Node from `with: node-version: 22`, `npm ci` and a committed lock file all match D5. Spec D5 says Node 22 *with `.nvmrc`*. Use `node-version-file: .nvmrc` so the two cannot drift (should-fix, low).
- Base path: `base: './'` works under `/build-armoury/` because routing is hash-only. D2 asks for a `vite preview --base` check. Nothing in CI does that. This is optional, since a relative base removes the need.
- CI needs: see M1. Add a `test -f src/data/builds.json` step (and, if art or PDFs are expected, a check that every `image.*` and `pdfs[].file` path in the JSON exists under `public/`). Add `tsc` (already in `npm run build`). Add a `pull_request` trigger that runs test and build without deploying, so the review gate is real. No Python tests run in CI. Add `pytest scripts/tests` if sync tests should be enforced.
- 5 MB output cap: nothing measures it. Add a `du` check if it matters.
