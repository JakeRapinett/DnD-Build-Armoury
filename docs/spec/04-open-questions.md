# 04 - Open questions

## Resolved (2026-12-03)

| # | Decision |
|---|---|
| Q1 | Public repo. |
| Q2 | Repo and URL name `build-armoury`. |
| Q3 | Unicode crest glyphs now. Per-build AI-generated image later, via the `image` field (see 02-design, Images). |
| Q4 | Shelf grouping is switchable (role, range, tier, primary stat, casting), default role. A new **casting** dimension covers casters (assumption: None, Pact, Half, Full; see 02-design). |
| Q5 | A two-role build appears on both role shelves, with a repeat marker. |
| Q6 | STR crest amber, DEX crest teal. |
| Q7 | Concept builds, no character or player names anywhere. |
| Q8 | PDFs are small and secondary. The main link is a public D&D Beyond build. Sync still warns above 10 MB. |
| Q9 | Everything is 5.5e (2024). Edition stays in the data, hidden on the card. |
| Q10 | Party planner later (Phase 4). |

## Still open

| # | Question | Default |
|---|---|---|
| Q11 | Casting dimension values. Is None / Pact / Half / Full right, or do you want Caster / Half-caster / Non-caster? | None / Pact / Half / Full |
| Q12 | Image workflow: drop files in the vault `images/` folder and reference by file name, or paste into the note and let sync find the first image embed? | Both work: `image:` field wins, else first `![[...]]` embed in the note. |
| Q13 | Core details of the five launch builds (class splits, levels, roles) are my starting point from your brief. Expect changes. | Treated as drafts until you publish. |

## Risks

- Public site: anything in `builds.json`, an image or a PDF is world-readable. Images need a check for embedded metadata (AI generators often write prompts into PNG text chunks). Sync strips metadata when re-encoding.
- D&D Beyond builds must be public for friends to open them (`sheet_public` hint).
- Keep PDFs to your own character sheets, not copied book text.
