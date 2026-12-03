# D&D Build Armory — Project Brief

## 1. Concept
A zero-cost, static web gallery hosted on **GitHub Pages** that serves as a curated character inspiration hub for our D&D 5.5e group. Rather than burying players in dense spreadsheets or unorganized D&D Beyond links, each build is presented as an executive "baseball card" highlighting its party role, combat loop, level milestones, and table caveats—paired with direct links to the live D&D Beyond sheet and a permanent milestone PDF snapshot.

**Obsidian** serves as the private, single-source-of-truth authoring studio, decoupling day-to-day theory-crafting from the public static site.

---

## 2. Core Goals
* **Fast Party Composition Planning:** Give players an at-a-glance way to browse proven builds before a new campaign or one-shot so the party covers key roles without accidental overlap.
* **Zero Hosting & Maintenance Overhead:** Run 100% statically on GitHub Pages with no backend, database, or recurring hosting fees.
* **Frictionless Publishing Workflow:** Write and refine builds natively in Obsidian Markdown; publish updates to the live gallery via a single sync script and Git push.
* **Snapshot Permanence:** Pair live D&D Beyond character links with exported milestone PDFs so homebrew spells, custom items, and peak level snapshots remain readable even if live sheets are edited later.

---

## 3. Architecture & Dual-Setup Vision

### Single Source of Truth (Obsidian → GitHub Pages)
Keeping `.git` outside the Obsidian vault prevents cloud-sync conflicts while keeping private campaign notes separate from public builds.

```text
[Obsidian Vault: Build-Armory/]          [GitHub Pages Repo: dnd-build-armory]
 ├── _template-build.md                  ├── scripts/sync_builds.py  (Parser & Validator)
 ├── bladesinger-blender.md    ──sync──▶ ├── src/data/builds.json    (Compiled Payload)
 ├── hollow-warden.md                    ├── public/pdfs/*.pdf       (Milestone Snapshots)
 └── pdfs/*.pdf                          └── index.html / App        (Filterable Gallery UI)
```

1. **Author in Obsidian:** Each build lives in a single Markdown file using standardized YAML frontmatter and structured headings (`## Pitch`, `## Core Loop`, `## Key Milestones`). A `published: true/false` flag controls visibility.
2. **Sync & Validate:** A lightweight Python script parses published notes, validates required metadata tags, copies referenced PDFs, and outputs a unified `builds.json` file.
3. **Static Frontend & Auto-Deploy:** Pushing to `main` triggers a GitHub Action that deploys the static gallery, where client-side JavaScript handles instant tag filtering and search.

---

## 4. Metadata & Filter Taxonomy
To keep the gallery fast to scan when building a party, every build card is indexed across five clean filter dimensions:

| Dimension | Allowed Tags | Purpose |
| :--- | :--- | :--- |
| **Party Role** | `Striker`, `Frontline Tank`, `Control`, `Support` | Balances party responsibilities |
| **Engagement Range** | `Melee`, `Ranged`, `Skirmisher` | Clarifies frontline vs. backline positioning |
| **Build Structure** | `Mono-Class`, `Multiclass` | Flags multiclass complexity and dip requirements |
| **Primary Stat** | `INT`, `CHA`, `WIS`, `DEX`, `STR` | Helps diversify skill coverage and gear needs |
| **Power Curve** | `Online Lvl 3–4`, `Tier 2 Powerhouse`, `Tier 3 Scaling` | Matches builds to one-shot or campaign level bands |

* **Table Notes Callout:** Each card also surfaces a small badge listing any homebrew spells/items (e.g., *Spirit Shroud*, custom *Mage Armor* toggle) or setting-specific feats so players know what to confirm with the DM beforehand.

---

## 5. Initial Roster Ready for Launch
1. **Bladesinger Blender** (`Fighter 1 / Bladesinger Wizard X` — Shadar-kai) — *INT Melee Striker / Skirmisher*
2. **Noble Genies Palalock** (`Oath of the Noble Genies Paladin 6 / Warlock X`) — *CHA Frontline Tank / Support*
3. **Vengeance Lockadin** (`Oath of Vengeance Paladin 6 / Warlock X`) — *CHA Crit-Fishing Melee Striker*
4. **Undead Death Knight** (`Paladin 1 / Undead Warlock X`) — *CHA Melee Control / Striker*
5. **Hollow Warden Skirmisher** (`Hollow Warden Ranger X` / Cleric Dip Option) — *WIS Melee Skirmisher / Control*

---

## 6. Next Steps
1. Finalize the `_template-build.md` Obsidian note template and frontmatter schema.
2. Write the `sync_builds.py` ingestion script to compile Markdown notes and PDFs into `builds.json`.
3. Build the responsive single-page gallery UI with multi-tag filtering and deploy to GitHub Pages.