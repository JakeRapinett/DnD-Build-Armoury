import json
import shutil
import sys
from pathlib import Path

import pytest
from PIL import Image

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
sys.path.insert(0, str(REPO / "scripts"))
import sync_builds as sb  # noqa: E402

FIXTURE_VAULT = HERE / "fixtures" / "vault"


class Env:
    def __init__(self, tmp: Path):
        self.root = tmp / "repo"
        self.vault = tmp / "vault"
        shutil.copytree(REPO / "shared", self.root / "shared")
        shutil.copytree(FIXTURE_VAULT, self.vault)

    def run(self, *extra):
        return sb.main(["--repo-root", str(self.root), "--vault", str(self.vault), *extra])

    @property
    def out(self):
        return self.root / "src" / "data" / "builds.json"

    def data(self):
        return json.loads(self.out.read_text(encoding="utf-8"))

    def note(self, name):
        return self.vault / "Builds" / name

    def edit(self, name, old, new):
        p = self.note(name)
        t = p.read_text(encoding="utf-8")
        assert old in t
        p.write_text(t.replace(old, new), encoding="utf-8", newline="\n")


@pytest.fixture
def env(tmp_path, monkeypatch):
    monkeypatch.delenv("PRIVACY_DENY", raising=False)
    monkeypatch.delenv("PRIVACY_DENY_FILE", raising=False)
    return Env(tmp_path)


def test_happy_path(env):
    assert env.run() == 0
    d = env.data()
    assert d["schema"] == 1 and "generated" not in d
    assert [b["id"] for b in d["builds"]] == ["alpha-striker", "beta-support"]
    a = d["builds"][0]
    assert a["image"] == {"card": "art/alpha-striker-card.webp", "full": "art/alpha-striker-full.webp"}
    assert a["pdfs"] == [{"label": "Level 5", "file": "pdfs/sample.pdf"}]
    assert a["pitch"] == "Pitch with a Some Note and an alias link."
    assert a["coreLoop"].startswith("- Step one") and "![[" not in a["coreLoop"] and "### Sub heading stays" in a["coreLoop"]
    assert "Random" not in json.dumps(a)
    assert a["classes"][1] == {"class": "Wizard", "subclass": "Bladesinger", "level": "X"}
    assert list(a)[:3] == ["id", "name", "tagline"]
    b = d["builds"][1]
    assert b["role"] == ["Support", "Control"] and b["id"] == "beta-support" and b["name"] == "Béta Support"
    assert (env.root / "public" / "pdfs" / "sample.pdf").is_file()


def test_output_bytes_utf8_lf_no_bom(env):
    env.run()
    raw = env.out.read_bytes()
    assert not raw.startswith(b"\xef\xbb\xbf") and b"\r" not in raw and raw.endswith(b"\n")
    assert "Béta" in raw.decode("utf-8")


def test_idempotent_and_skip_unchanged(env):
    env.run()
    first = env.out.read_bytes()
    art = env.root / "public" / "art" / "alpha-striker-card.webp"
    m1 = art.stat().st_mtime_ns
    assert env.run() == 0
    assert env.out.read_bytes() == first
    assert art.stat().st_mtime_ns == m1


def test_images_resized_and_stripped(env):
    env.run()
    card = env.root / "public" / "art" / "alpha-striker-card.webp"
    full = env.root / "public" / "art" / "alpha-striker-full.webp"
    with Image.open(card) as c, Image.open(full) as f:
        assert c.size == (460, 575) and f.size == (1200, 1500)
        assert not c.info.get("exif") and not c.info.get("icc_profile")
    assert b"SECRET-GENERATOR-PROMPT" not in card.read_bytes() + full.read_bytes()
    manifest = json.loads((env.root / "public" / "art" / "manifest.json").read_text())
    assert set(manifest) == {"alpha-striker", "beta-support"}


def test_dry_run_writes_nothing(env, capsys):
    assert env.run("--dry-run") == 0
    assert not (env.root / "src").exists() and not (env.root / "public").exists()
    out = capsys.readouterr().out
    assert "published builds: 2" in out and "skipped unpublished: 1" in out


def test_orphans_removed(env):
    env.run()
    art, pdfs = env.root / "public" / "art", env.root / "public" / "pdfs"
    (art / "old-card.webp").write_bytes(b"x")
    (pdfs / "old.pdf").write_bytes(b"x")
    (pdfs / ".gitkeep").write_bytes(b"")
    env.run()
    assert not (art / "old-card.webp").exists() and not (pdfs / "old.pdf").exists()
    assert (art / "manifest.json").exists() and (pdfs / ".gitkeep").exists()


def test_unpublish_removes_assets(env):
    env.run()
    env.edit("Alpha Striker.md", "published: true", "published: false")
    env.run()
    assert [b["id"] for b in env.data()["builds"]] == ["beta-support"]
    assert not (env.root / "public" / "pdfs" / "sample.pdf").exists()
    assert not (env.root / "public" / "art" / "alpha-striker-card.webp").exists()


@pytest.mark.parametrize("old,new,msg", [
    ("casting: Full", "casting: Quarter", "casting"),
    ("tier: Tier 2", "tier: Tier 9", "tier"),
    ("tagline: SAMPLE tagline alpha", "tagline:", "tagline"),
    ("role: [Striker]", "role: [Wizard]", "role"),
    ("level: X}", "level: x}", "classes[2].level"),
    ("online_level: 5", "online_level: 25", "online_level"),
    ("https://www.dndbeyond.com/characters/1", "https://dnd.beyond/x", "dndbeyond_url"),
    ("https://www.dndbeyond.com/characters/1", "https://www.dndbeyond.com.evil.test/x", "dndbeyond_url"),
    ("pdfs/sample.pdf", "pdfs/missing.pdf", "pdfs[1].file"),
    ("pdfs/sample.pdf", "../outside.pdf", "outside the vault"),
    ("## Pitch", "## Nothing", "Pitch"),
])
def test_validation_errors(env, capsys, old, new, msg):
    env.edit("Alpha Striker.md", old, new)
    (env.vault.parent / "outside.pdf").write_bytes(b"%PDF-")
    assert env.run() == 1
    err = capsys.readouterr().err
    assert "Alpha Striker.md" in err and msg in err
    assert not env.out.exists()


def test_duplicate_name_case_insensitive(env, capsys):
    env.edit("Beta Support.md", "name: Béta Support", "name: ALPHA striker")
    assert env.run() == 1
    assert "duplicate" in capsys.readouterr().err


def test_slug_collision(env, capsys):
    env.edit("Beta Support.md", "name: Béta Support", "name: Alpha  Striker!")
    assert env.run() == 1
    assert "collides" in capsys.readouterr().err


def test_image_ambiguous_and_dot_folders(env, capsys):
    hidden = env.vault / ".trash"
    hidden.mkdir()
    shutil.copy(env.vault / "images" / "test-art.png", hidden / "test-art.png")
    assert env.run() == 0  # dot-folder copy ignored
    (env.vault / "pdfs" / "test-art.png").write_bytes((env.vault / "images" / "test-art.png").read_bytes())
    assert env.run() == 1
    assert "matched 2 files" in capsys.readouterr().err


def test_image_missing(env, capsys):
    env.edit("Beta Support.md", "image: test-art.png", "image: nope.png")
    assert env.run() == 1
    assert "matched 0 files" in capsys.readouterr().err


@pytest.mark.parametrize("text,kind", [
    ("Host at 192.168.1.20 now", "LAN IP"),
    ("Host 10.0.0.5", "LAN IP"),
    ("Host 172.20.3.4", "LAN IP"),
    ("mail me@example.com", "email"),
])
def test_privacy_blocks(env, capsys, text, kind):
    env.edit("Alpha Striker.md", "- A caveat", f"- {text}")
    assert env.run() == 1
    assert kind in capsys.readouterr().err
    assert not env.out.exists()


def test_privacy_allows_public_ip_and_versions(env):
    env.edit("Alpha Striker.md", "- A caveat", "- 8.8.8.8 and 172.32.0.1 and v1.2.3.4")
    assert env.run() == 0


def test_privacy_deny_env_and_file(env, capsys, monkeypatch):
    monkeypatch.setenv("PRIVACY_DENY", "testfolk, other")
    assert env.run() == 1
    assert "deny-listed word 'testfolk'" in capsys.readouterr().err
    monkeypatch.delenv("PRIVACY_DENY")
    (env.root / ".privacy-deny.txt").write_text("# comment\nTESTFOLK\n", encoding="utf-8")
    assert env.run() == 1
    assert "deny-listed" in capsys.readouterr().err


def test_refuses_vault_inside_repo(env, capsys):
    inside = env.root / "vault-copy"
    shutil.copytree(env.vault, inside)
    assert sb.main(["--repo-root", str(env.root), "--vault", str(inside)]) == 2
    assert "inside the repo" in capsys.readouterr().err


def test_vault_from_dotenv(env, monkeypatch):
    monkeypatch.delenv("VAULT_PATH", raising=False)
    (env.root / ".env").write_text(f'VAULT_PATH="{env.vault}"\n', encoding="utf-8")
    assert sb.main(["--repo-root", str(env.root)]) == 0


def test_missing_vault_path(env, monkeypatch, capsys):
    monkeypatch.delenv("VAULT_PATH", raising=False)
    assert sb.main(["--repo-root", str(env.root)]) == 2


def test_pdf_basename_collision(env, capsys):
    other = env.vault / "other"
    other.mkdir()
    (other / "sample.pdf").write_bytes(b"%PDF-2")
    env.edit("Beta Support.md", "pdfs:\n", "pdfs:\n  - {label: B, file: other/sample.pdf}\n")
    assert env.run() == 1
    assert "public name" in capsys.readouterr().err


def test_pdf_metadata_and_size_warnings(env, capsys):
    p = env.vault / "pdfs" / "sample.pdf"
    from pypdf import PdfReader, PdfWriter
    w = PdfWriter(clone_from=PdfReader(p))
    w.add_metadata({"/Creator": "Someone"})
    with open(p, "wb") as fh:
        w.write(fh)
    assert env.run() == 0
    assert "/Creator" in capsys.readouterr().out
    p.write_bytes(p.read_bytes() + b"0" * (11 * 1024 * 1024))  # trailing padding, still readable
    assert env.run() == 0
    assert "10 MB" in capsys.readouterr().out


def test_locked_replace_keeps_old_and_fails(env, monkeypatch, capsys):
    env.run()
    old = env.out.read_bytes()
    env.edit("Alpha Striker.md", "SAMPLE tagline alpha", "changed tagline")

    def boom(a, b):
        raise PermissionError("locked")
    monkeypatch.setattr(sb.os, "replace", boom)
    assert env.run() == 1
    assert env.out.read_bytes() == old
    assert not list(env.out.parent.glob("*.tmp"))


def test_wikilink_and_slug_helpers():
    assert sb.slugify("  Béta -- Ünï  Build! ") == "beta-uni-build"
    assert sb.slugify("日本") == ""
    assert sb.convert_obsidian("a [[x|y]] b [[z]] ![[pic.PNG|200]] ![[note]]") == "a y b z  note"


# ---- R2 review fixes ----

@pytest.mark.parametrize("text,kind", [
    (r"see C:\Users\someone\Documents", "user path"),
    ("see /home/someone/notes", "user path"),
    ("see /Users/someone/notes", "user path"),
    ("host 127.0.0.1", "loopback"),
    ("host 169.254.10.2", "loopback"),
    ("open http://localhost:3000", "loopback"),
])
def test_privacy_new_patterns_block(env, capsys, text, kind):  # Y6
    env.edit("Alpha Striker.md", "- A caveat", f"- {text}")
    assert env.run() == 1
    assert kind in capsys.readouterr().err


def test_privacy_new_patterns_allow_plain_text(env):  # Y6
    env.edit("Alpha Striker.md", "- A caveat", "- the home page, a users guide, 1127.0.0.1x")
    assert env.run() == 0


def test_deny_file_env_outside_repo(env, capsys, monkeypatch, tmp_path):  # Y1
    f = tmp_path / "outside-deny.txt"
    f.write_text("testfolk\n", encoding="utf-8")
    monkeypatch.setenv("PRIVACY_DENY_FILE", str(f))
    assert env.run() == 1
    assert "deny-listed word 'testfolk'" in capsys.readouterr().err


def test_gitignore_lists_deny_file():  # Y1
    assert ".privacy-deny.txt" in (REPO / ".gitignore").read_text(encoding="utf-8").split()


def test_empty_deny_list_warns(env, capsys):  # Y2
    assert env.run() == 0
    assert "no deny-list words configured" in capsys.readouterr().out


def test_deny_list_present_no_warning(env, capsys, monkeypatch):  # Y2
    monkeypatch.setenv("PRIVACY_DENY", "nobody-here")
    assert env.run() == 0
    assert "no deny-list words" not in capsys.readouterr().out


def test_skipped_notes_warn_with_reason(env, capsys):  # Y3
    env.note("No Frontmatter.md").write_text("just text\n", encoding="utf-8")
    env.note("Wrong Type.md").write_text('---\ntype: "Build"\npublished: true\n---\nx\n', encoding="utf-8")
    env.note("Bad Yaml.md").write_text("---\nname: [unclosed\n---\nx\n", encoding="utf-8")
    assert env.run() == 0
    out = capsys.readouterr().out
    assert "No Frontmatter.md: skipped, no valid" in out
    assert "Wrong Type.md: skipped, type is 'Build'" in out
    assert "Bad Yaml.md: skipped, frontmatter is not valid YAML" in out
    assert "Plain Note.md: skipped, type is 'note'" in out


def test_unreadable_pdf_reports_file(env, monkeypatch, capsys):  # Y4
    real = Path.read_bytes

    def flaky(self):
        if self.suffix == ".pdf":
            raise OSError("online-only file")
        return real(self)
    monkeypatch.setattr(Path, "read_bytes", flaky)
    assert env.run() == 1
    err = capsys.readouterr().err
    assert "sample.pdf: cannot read PDF: online-only file" in err
    assert not env.out.exists()


def test_pdf_names_are_slugged(env):  # Y5
    shutil.copy(env.vault / "pdfs" / "sample.pdf", env.vault / "pdfs" / "Foo #1.PDF")
    env.edit("Beta Support.md", "pdfs:\n", "pdfs:\n  - {label: B, file: 'pdfs/Foo #1.PDF'}\n")
    assert env.run() == 0
    assert {"label": "B", "file": "pdfs/foo-1.pdf"} in env.data()["builds"][1]["pdfs"]
    assert (env.root / "public" / "pdfs" / "foo-1.pdf").is_file()


def test_pdf_slug_collision(env, capsys):  # Y5
    (env.vault / "other").mkdir()
    shutil.copy(env.vault / "pdfs" / "sample.pdf", env.vault / "other" / "Sample!.pdf")
    env.edit("Beta Support.md", "pdfs:\n", "pdfs:\n  - {label: B, file: other/Sample!.pdf}\n")
    assert env.run() == 1
    assert "public name 'sample.pdf'" in capsys.readouterr().err


def test_manifest_not_a_dict_is_ignored(env):  # Z2
    art = env.root / "public" / "art"
    art.mkdir(parents=True)
    (art / "manifest.json").write_text("[1, 2]", encoding="utf-8")
    assert env.run() == 0


def test_image_wikilink_name_accepted(env):  # Z3
    env.edit("Beta Support.md", "type: build\n", "type: build\nimage: '[[test-art.png]]'\n")
    assert env.run() == 0
    assert "image" in env.data()["builds"][1]


def test_templates_folder_excluded_from_image_index(env):  # Z4
    tpl = env.vault / "99 - Templates"
    tpl.mkdir()
    shutil.copy(env.vault / "images" / "test-art.png", tpl / "test-art.png")
    assert env.run() == 0


def test_unquoted_number_names_its_type(env, capsys):  # Z7
    env.edit("Alpha Striker.md", "name: Alpha Striker", "name: 1984")
    assert env.run() == 1
    assert "got int 1984" in capsys.readouterr().err


# ---- template v2 (R5)

def test_new_sections_and_background(env):
    assert env.run() == 0
    a = env.data()["builds"][0]
    assert a["background"] == "Scribe (Skilled)"
    assert a["signatureMoment"] == "SAMPLE moment."
    assert a["signatureKit"] == "- SAMPLE kit item"
    assert a["partySynergy"] == "- SAMPLE synergy"
    assert a["weaknesses"] == "- A caveat"
    assert "caveats" not in a
    keys = list(a)
    assert keys.index("background") == keys.index("species") + 1


def test_legacy_table_caveats_heading_maps_to_weaknesses(env):
    assert env.run() == 0
    b = env.data()["builds"][1]  # fixture note still uses '## Table Caveats'
    assert b["weaknesses"] == "- A caveat"
    assert "background" not in b
    assert b["signatureMoment"] == "SAMPLE moment."  # present in the generated note, so mapped too


def test_absent_sections_are_empty_strings(env):
    p = env.note("Beta Support.md")
    t = p.read_text(encoding="utf-8")
    p.write_text(t[: t.index("## Signature Moment")] + "## Key Milestones\n\n| A |\n| :-- |\n| 1 |\n", encoding="utf-8", newline="\n")
    assert env.run() == 0
    b = env.data()["builds"][1]
    for k in ("signatureMoment", "signatureKit", "coreLoop", "partySynergy", "weaknesses"):
        assert b[k] == ""
    assert b["pitch"] and b["milestones"]


def test_recommended_magic_items_section(env):
    assert env.run() == 0
    a, b = env.data()["builds"][:2]
    assert a["recommendedMagicItems"] == "- **Rare:** *Sample Cloak* (SAMPLE)."
    assert "recommendedMagicItems" not in b  # key omitted when the section is absent
    # heading match tolerates case, spacing and trailing hashes, like the other sections
    env.edit("Alpha Striker.md", "## Recommended Magic Items", "##   recommended MAGIC items ##")
    assert env.run() == 0
    assert env.data()["builds"][0]["recommendedMagicItems"] == "- **Rare:** *Sample Cloak* (SAMPLE)."
    # an empty section is omitted too
    env.edit("Alpha Striker.md", "- **Rare:** *Sample Cloak* (SAMPLE).\n", "")
    assert env.run() == 0
    assert "recommendedMagicItems" not in env.data()["builds"][0]


def test_dndbeyond_url_optional(env):
    assert env.run() == 0
    assert "dndbeyondUrl" not in env.data()["builds"][1]  # Beta has no url line
    env.edit("Alpha Striker.md", "dndbeyond_url: https://www.dndbeyond.com/characters/1\n", "dndbeyond_url:\n")
    assert env.run() == 0
    assert "dndbeyondUrl" not in env.data()["builds"][0]


def test_dndbeyond_url_present_still_validated(env, capsys):
    env.edit("Beta Support.md", "sheet_public: true", "dndbeyond_url: https://example.test/x\nsheet_public: true")
    assert env.run() == 1
    assert "dndbeyond_url" in capsys.readouterr().err


def test_background_must_be_text(env, capsys):
    env.edit("Alpha Striker.md", "background: Scribe (Skilled)", "background: 1984")
    assert env.run() == 1
    assert "background" in capsys.readouterr().err

# ---- character profile (R17)

def add_profile(env, alt=True):
    fields = "character_name: Test Hero\n" + ("image_alt: A test portrait\n" if alt else "")
    env.edit("Alpha Striker.md", "background: Scribe (Skilled)\n", "background: Scribe (Skilled)\n" + fields)
    env.edit("Alpha Striker.md", "## Random Extras", "## Backstory\n\nBorn in a **test** vault. See [[Some Note]].\n![[test-art.png]]\n\n## Random Extras")


def test_profile_fields_and_backstory_output(env):
    add_profile(env)
    assert env.run() == 0
    a, b = env.data()["builds"][:2]
    assert a["characterName"] == "Test Hero"
    assert a["imageAlt"] == "A test portrait"
    assert a["backstory"] == "Born in a **test** vault. See Some Note."  # wikilink flattened, image embed removed
    assert "character_name" not in a and "image_alt" not in a  # camelCase only
    keys = list(a)
    assert keys.index("characterName") == keys.index("name") + 1
    assert keys[-1] == "backstory"
    for k in ("characterName", "imageAlt", "backstory"):  # all optional: keys omitted when absent
        assert k not in b
    assert a["name"] == "Alpha Striker"  # build name, and so the sort key, is unchanged


def test_profile_fields_optional_and_empty_omitted(env):
    add_profile(env, alt=False)
    env.edit("Alpha Striker.md", "character_name: Test Hero", "character_name:")
    assert env.run() == 0
    a = env.data()["builds"][0]
    assert "characterName" not in a and "imageAlt" not in a


@pytest.mark.parametrize("field", ["character_name", "image_alt"])
def test_profile_fields_must_be_text(env, capsys, field):
    env.edit("Alpha Striker.md", "background: Scribe (Skilled)\n", f"background: Scribe (Skilled)\n{field}: 1984\n")
    assert env.run() == 1
    assert field in capsys.readouterr().err


def test_empty_backstory_section_is_omitted(env):
    env.edit("Alpha Striker.md", "## Random Extras", "## Backstory\n\n\n## Random Extras")
    assert env.run() == 0
    assert "backstory" not in env.data()["builds"][0]


@pytest.mark.parametrize("where", ["backstory", "character_name"])
def test_privacy_covers_backstory_and_character_name(env, capsys, where):
    if where == "backstory":
        env.edit("Alpha Striker.md", "## Random Extras", "## Backstory\n\nMail hero@example.com or 192.168.1.5.\n\n## Random Extras")
    else:
        env.edit("Alpha Striker.md", "background: Scribe (Skilled)\n", "background: Scribe (Skilled)\ncharacter_name: hero@example.com\n")
    assert env.run() == 1
    err = capsys.readouterr().err
    assert "privacy" in err and "example.com" in err


def test_privacy_deny_word_in_backstory(env, capsys, monkeypatch):
    monkeypatch.setenv("PRIVACY_DENY", "Zorblax")
    env.edit("Alpha Striker.md", "## Random Extras", "## Backstory\n\nZorblax was here.\n\n## Random Extras")
    assert env.run() == 1
    assert "Zorblax" in capsys.readouterr().err


# ---------------------------------------------------------------- PDF scrub

def make_form_pdf(handle="testplayer123", pages=2):
    """A small PDF with a filled PLAYER NAME field and a filled CHARACTER field per page."""
    import io
    from pypdf import PdfWriter
    from pypdf.generic import (ArrayObject, DictionaryObject, FloatObject, NameObject,
                               NumberObject, StreamObject, TextStringObject)
    w = PdfWriter()
    fields = ArrayObject()
    for i in range(pages):
        page = w.add_blank_page(200, 200)
        annots = ArrayObject()
        for k, (name, val, y) in enumerate((("PLAYER NAME", handle, 150), ("CHARACTER", "Vex", 100))):
            ap = StreamObject()
            ap[NameObject("/Type")] = NameObject("/XObject")
            ap[NameObject("/Subtype")] = NameObject("/Form")
            ap[NameObject("/BBox")] = ArrayObject([FloatObject(0), FloatObject(0), FloatObject(100), FloatObject(14)])
            ap.set_data(f"BT /Helv 8 Tf 2 4 Td ({val}) Tj ET".encode())
            d = DictionaryObject({
                NameObject("/Type"): NameObject("/Annot"), NameObject("/Subtype"): NameObject("/Widget"),
                NameObject("/FT"): NameObject("/Tx"),
                NameObject("/T"): TextStringObject(name if i == 0 else f"{name}{i}"),
                NameObject("/V"): TextStringObject(val),
                NameObject("/Rect"): ArrayObject([NumberObject(10), NumberObject(y), NumberObject(110), NumberObject(y + 14)]),
                NameObject("/AP"): DictionaryObject({NameObject("/N"): w._add_object(ap)}),
            })
            ref = w._add_object(d)
            annots.append(ref)
            fields.append(ref)
        page[NameObject("/Annots")] = annots
    w._root_object[NameObject("/AcroForm")] = DictionaryObject({NameObject("/Fields"): fields})
    w.add_metadata({"/Author": handle, "/Title": "Sheet"})
    buf = io.BytesIO()
    w.write(buf)
    return buf.getvalue()


def test_scrub_pdf_clears_handle_keeps_pages_and_other_fields():
    from pypdf import PdfReader
    import io
    src = make_form_pdf()
    assert sb.pdf_leaks(src, ["testplayer123", "testplayer"])  # the fixture really leaks
    out = sb.scrub_pdf(src)
    assert sb.pdf_leaks(out, ["testplayer123", "testplayer", "player123"]) == []
    r = PdfReader(io.BytesIO(out))
    assert len(r.pages) == 2
    f = r.get_fields()
    assert f["PLAYER NAME"].get("/V") in ("", None) and f["PLAYER NAME1"].get("/V") in ("", None)
    assert f["CHARACTER"]["/V"] == "Vex"
    assert "/Author" not in (r.metadata or {})
    assert sb.scrub_pdf(src) == out  # deterministic


def test_scrub_pdf_clears_field_matching_deny_word():
    out = sb.scrub_pdf(make_form_pdf(), ["vex"])
    assert sb.pdf_leaks(out, ["vex"]) == []


def test_sync_publishes_scrubbed_pdf_and_fails_on_unscrubbable(env, capsys):
    (env.vault / "pdfs" / "sample.pdf").write_bytes(make_form_pdf())
    assert env.run() == 0
    out = (env.root / "public" / "pdfs" / "sample.pdf").read_bytes()
    assert sb.pdf_leaks(out, ["testplayer123"]) == []
    (env.vault / "pdfs" / "sample.pdf").write_bytes(b"not a pdf")
    assert env.run() == 1
    assert "cannot scrub PDF" in capsys.readouterr().err


def test_sync_fails_when_deny_word_survives_in_pdf(env, monkeypatch, capsys):
    (env.vault / "pdfs" / "sample.pdf").write_bytes(make_form_pdf())
    monkeypatch.setenv("PRIVACY_DENY", "Sheet")  # lives in /Title, which scrub keeps
    assert env.run() == 1
    assert "left in output PDF" in capsys.readouterr().err
