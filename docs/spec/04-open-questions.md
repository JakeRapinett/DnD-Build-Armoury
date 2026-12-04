# 04 - Open questions

## Resolved

| # | Decision |
|---|---|
| Q1 | Public repo. |
| Q2 | Repo and URL name `build-armoury`. |
| Q3 | Resolved. Unicode glyph crests are the fallback; a per-build image is supported from the start through the `image` field (S8, G12). |
| Q4 | Shelf grouping is switchable (None A-Z, role, range, tier, primary stat, casting), default None (A-Z). A **casting** dimension covers casters. |
| Q5 | A two-role build appears on both role shelves, with a repeat marker. |
| Q6 | STR crest amber, DEX crest teal. |
| Q7 | Concept builds, no character or player names anywhere. |
| Q8 | PDFs are small and secondary. The main link is a public D&D Beyond build. Sync warns above 10 MB (S10). |
| Q9 | Everything is 5.5e (2024). Edition is a one-value taxonomy enum, hidden on the card. |
| Q10 | Party planner later (Phase 4). |
| Q11 | Resolved 2026-12-03. Casting values are None, Pact, Third, Half, Full. Third covers Arcane Trickster and Eldritch Knight. |
| Q12 | Resolved. Both work: the `image:` field wins, else the first image embed in the note. |

## Still open

| # | Question | Default |
|---|---|---|
| Q13 | Core details of the five launch builds (class splits, levels, roles) are drafts from the brief. Expect changes. | Treated as drafts until the author publishes (T1.3). |

## Risks

- Public site: anything in `builds.json`, an image or a PDF is world-readable. Sync strips image metadata when re-encoding and warns on PDF Author/Creator metadata. The minimal privacy check (S6) runs inside sync before any real data is committed.
- The commit author name and email are visible in `git log` once the repo is pushed.
- D&D Beyond builds must be public for friends to open them (`sheetPublic` hint).
- Keep PDFs to your own character sheets, not copied book text.
- The real vault is on a synced drive; a locked file can make the final `os.replace` fail. Sync then keeps the old output and exits non-zero.
