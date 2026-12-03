# R4: image fallback

## Problem
A build whose image URL 404s showed a broken-image icon and alt text in the card crest and in the detail panel.

## Change
- `src/components/card/useImageOk.ts` (new): `imageUsable(url, failedUrl)` is the pure rule (usable unless that exact URL failed). `useImageOk(url)` stores the failed URL and returns `ok`, `onError` and `onLoad`. `onLoad` also marks a zero-width decode as failed. Because the failure is keyed by URL, changing the build or its image URL resets it with no effect or reset code.
- `BuildCard.tsx`: renders the `<img>` only while `ok`; otherwise the existing stat-tinted glyph crest. The crest box is sized by CSS, so its height does not change.
- `DetailPanel.tsx`: the hook runs before the early return. The art block is not rendered after an error, so no broken icon or alt text remains.

## Test
`tests/image-fallback.test.ts` covers the pure rule: no URL, unfailed URL, failed URL, and reset on URL change. There is no render test, because the repo has no DOM testing library.

## Gate
`typecheck`, `npm test` (51 passed, 1 skipped) and `build` all pass.

## Limits
- An image that stalls without firing `error` is not detected. Add a timeout if that shows up.
- Not checked in a browser, as requested.
- The detail art is removed on failure, so the panel content shifts up by the image height. This is intended.
