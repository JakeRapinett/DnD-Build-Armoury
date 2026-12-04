"""Regenerate the binary and note fixtures under scripts/tests/fixtures/vault.

Run once with the venv interpreter; the output is committed. All content is synthetic.
"""
from pathlib import Path

from PIL import Image, PngImagePlugin

V = Path(__file__).parent / "fixtures" / "vault"
URL = "dndbeyond_url: https://www.dndbeyond.com/characters/1\n"

NOTE = """---
type: build
published: {pub}
name: {name}
tagline: {tagline}
edition: "5.5e (2024)"
classes:
  - {{class: Fighter, level: 1}}
  - {{class: Wizard, subclass: Bladesinger, level: X}}
species: Testfolk
{background}role: [{role}]
range: [Melee, Skirmisher]
structure: Multiclass
primary_stat: INT
casting: Full
{image}online_level: 5
tier: Tier 2
{url}sheet_public: true
pdfs:
{pdfs}table_notes:
  - SAMPLE table note
tags: [build]
---
# {name}

{embed}## Pitch

Pitch with a [[Some Note]] and an [[Other Note|alias]] link.

## Signature Moment

SAMPLE moment.

## Signature Kit

- SAMPLE kit item

## core loop

- Step one
![[test-art.png|300]]
### Sub heading stays

## Key Milestones

| Level | What | Why |
| :--- | :--- | :--- |
| 1 | A | B |

## Party Synergy

- SAMPLE synergy

## {weak_heading}

- A caveat

{magic}## Random Extras

Ignored.
"""


def main():
    (V / "Builds").mkdir(parents=True, exist_ok=True)
    (V / "images").mkdir(exist_ok=True)
    (V / "pdfs").mkdir(exist_ok=True)

    (V / "Builds" / "Alpha Striker.md").write_text(NOTE.format(
        pub="true", name="Alpha Striker", background="background: Scribe (Skilled)\n", url=URL,
        weak_heading="Weaknesses & Watch-Outs", magic="## Recommended Magic Items\n\n- **Rare:** *Sample Cloak* (SAMPLE).\n\n", tagline="SAMPLE tagline alpha", role="Striker", image="",
        pdfs="  - {label: Level 5, file: pdfs/sample.pdf}\n", embed="![[test-art.png]]\n\n"),
        encoding="utf-8", newline="\n")
    (V / "Builds" / "Beta Support.md").write_text(NOTE.format(
        pub="true", name="Béta Support", background="", url="", weak_heading="Table Caveats", magic="", tagline="SAMPLE tagline beta", role="Support, Control",
        image="image: test-art.png\n", pdfs="", embed=""),
        encoding="utf-8", newline="\n")
    (V / "Builds" / "Draft Build.md").write_text(NOTE.format(
        pub="false", name="", background="", url=URL, weak_heading="Table Caveats", magic="", tagline="", role="", image="", pdfs="", embed=""),
        encoding="utf-8", newline="\n")
    (V / "Builds" / "Plain Note.md").write_text("---\ntype: note\n---\n# Not a build\n", encoding="utf-8", newline="\n")

    im = Image.new("RGB", (1600, 2000), (40, 90, 160))
    info = PngImagePlugin.PngInfo()
    info.add_text("prompt", "SECRET-GENERATOR-PROMPT")
    im.save(V / "images" / "test-art.png", pnginfo=info)

    from pypdf import PdfWriter  # a real one-page PDF: the sync's PDF scrub must be able to read it
    w = PdfWriter()
    w.add_blank_page(200, 200)
    with open(V / "pdfs" / "sample.pdf", "wb") as fh:
        w.write(fh)


if __name__ == "__main__":
    main()
