#!/usr/bin/env python3
"""Sync published build notes from the Obsidian vault into the repo.

Reads <VAULT_PATH>/Builds/*.md, validates published notes, and writes
src/data/builds.json, public/art/*.webp (+ manifest.json) and public/pdfs/*.pdf.
Rules: docs/spec/02-design.md, "Sync rules". Run with the venv interpreter:
  .venv\\Scripts\\python.exe scripts\\sync_builds.py [--dry-run]
Exit codes: 0 ok, 1 validation/privacy/write failure, 2 configuration error.
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
import re
import sys
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path

import yaml
from jsonschema import Draft202012Validator
from PIL import Image, ImageOps

REPO_ROOT = Path(__file__).resolve().parent.parent

IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif"}
CARD_WIDTH, FULL_WIDTH, WEBP_QUALITY = 460, 1200, 82
ENCODE_VERSION = f"webp-q{WEBP_QUALITY}-{CARD_WIDTH}-{FULL_WIDTH}-v1"
PDF_WARN_BYTES = 10 * 1024 * 1024
DNDBEYOND_PREFIX = "https://www.dndbeyond.com/"
KEEP_FILES = {".gitkeep"}
MANIFEST = "manifest.json"
TEMPLATES_DIR = "99 - Templates"

SECTIONS = {"pitch": "pitch", "signature moment": "signatureMoment",
            "signature kit": "signatureKit", "core loop": "coreLoop",
            "key milestones": "milestones", "party synergy": "partySynergy",
            "weaknesses & watch-outs": "weaknesses",
            "table caveats": "weaknesses",  # legacy heading, same field
            "recommended magic items": "recommendedMagicItems",
            "backstory": "backstory"}

LAN_IP_RE = re.compile(
    r"(?<![\d.])(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}"
    r"|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}"
    r"|192\.168\.\d{1,3}\.\d{1,3})(?![\d.]*\d)")
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+")
# Y6: user home paths, loopback / link-local addresses and localhost. The check runs on
# json.dumps text, so a Windows backslash may appear doubled.
USER_PATH_RE = re.compile(
    r"(?i)(?:\b[a-z]:\\{1,2}(?:users|documents and settings)\\{1,2}[^\s\\\"]+"
    r"|(?<![\w.])/(?:home|users)/[^\s/\"]+)")
LOCAL_HOST_RE = re.compile(
    r"(?i)(?<![\d.])(?:127\.\d{1,3}\.\d{1,3}\.\d{1,3}|169\.254\.\d{1,3}\.\d{1,3})(?![\d.]*\d)"
    r"|(?<![\w.-])localhost(?![\w-])")


class ConfigError(Exception):
    pass


@dataclass
class Plan:
    builds: list = field(default_factory=list)
    errors: list = field(default_factory=list)
    warnings: list = field(default_factory=list)
    skipped: list = field(default_factory=list)
    art: dict = field(default_factory=dict)       # filename -> bytes to write
    art_keep: set = field(default_factory=set)    # filenames that must exist
    manifest: dict = field(default_factory=dict)
    pdfs: dict = field(default_factory=dict)      # filename -> source Path
    pdf_out: dict = field(default_factory=dict)   # filename -> scrubbed bytes to publish
    manifest_old: dict = field(default_factory=dict)
    art_dir: Path = Path(".")


# ---------------------------------------------------------------- config

def read_dotenv(path: Path) -> dict:
    out = {}
    if path.is_file():
        for line in path.read_text(encoding="utf-8-sig").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            out[k.strip()] = v.strip().strip('"').strip("'")
    return out


def is_inside(child: Path, parent: Path) -> bool:
    child, parent = child.resolve(), parent.resolve()
    return child == parent or parent in child.parents


def load_deny_list(root: Path, env: dict) -> list:
    words = [w.strip() for w in env.get("PRIVACY_DENY", "").split(",")]
    deny_file = Path(env.get("PRIVACY_DENY_FILE") or root / ".privacy-deny.txt")
    if deny_file.is_file():
        for line in deny_file.read_text(encoding="utf-8-sig").splitlines():
            line = line.strip()
            if line and not line.startswith("#"):
                words.append(line)
    return sorted({w for w in words if w}, key=str.casefold)


# ---------------------------------------------------------------- parsing

def slugify(name: str) -> str:
    s = unicodedata.normalize("NFKD", name.lower())
    s = s.encode("ascii", "ignore").decode("ascii")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def split_frontmatter(text: str):
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    if not text.startswith("---\n"):
        return None, text
    end = text.find("\n---", 4)
    if end == -1:
        return None, text
    after = text[end + 4:]
    if after and not after.startswith("\n"):
        return None, text
    return text[4:end], after.lstrip("\n")


EMBED_OR_LINK_RE = re.compile(r"(!?)\[\[([^\]\|]*)(?:\|([^\]]*))?\]\]")


def embed_target(target: str) -> str:
    return target.split("|")[0].strip()


def convert_obsidian(text: str) -> str:
    """Remove image embeds, turn other wikilinks/embeds into plain text."""
    def repl(m):
        bang, target, alias = m.group(1), m.group(2).strip(), m.group(3)
        if bang and Path(target).suffix.lower() in IMAGE_EXTS:
            return ""
        return (alias.strip() if alias and alias.strip() else target)
    return EMBED_OR_LINK_RE.sub(repl, text)


def first_image_embed(body: str):
    for m in EMBED_OR_LINK_RE.finditer(body):
        if m.group(1) and Path(m.group(2).strip()).suffix.lower() in IMAGE_EXTS:
            return m.group(2).strip()
    return None


def parse_sections(body: str) -> dict:
    raw: dict = {}
    current = None
    in_fence = False
    for line in body.split("\n"):
        if re.match(r"^\s*(```|~~~)", line):
            in_fence = not in_fence
        m = None if in_fence else re.match(r"^##(?!#)\s+(.*?)\s*#*\s*$", line)
        if m:
            key = SECTIONS.get(m.group(1).strip().lower())
            current = key if key and key not in raw else None
            if current:
                raw[current] = []
            continue
        if current:
            raw[current].append(line)
    return {k: convert_obsidian("\n".join(v)).strip() for k, v in raw.items()}


# ---------------------------------------------------------------- vault index

def index_vault(vault: Path) -> dict:
    idx: dict = {}
    for dirpath, dirnames, filenames in os.walk(vault):
        dirnames[:] = [d for d in dirnames if not d.startswith(".")]
        if Path(dirpath) == vault:  # Z4: template images must not clash with real ones
            dirnames[:] = [d for d in dirnames if d.casefold() != TEMPLATES_DIR.casefold()]
        for f in filenames:
            idx.setdefault(f.lower(), []).append(Path(dirpath) / f)
    return idx


def pdf_metadata_warning(data: bytes):
    for key in (b"Author", b"Creator"):
        for m in re.finditer(rb"/" + key + rb"\s*(\((?:\\.|[^)\\])*\)|<[0-9A-Fa-f\s]*>)", data):
            val = m.group(1)[1:-1].strip()
            if val:
                return key.decode()
    # shortcut: only plain-text Info dicts are scanned; compressed object streams are not.
    return None


# ---------------------------------------------------------------- pdf scrub

# Form fields whose values hold a person's handle. Matched on the field's full name.
PDF_PERSONAL_FIELD = re.compile(r"player\s*name", re.I)
PDF_EMPTY_APPEARANCE = b"/Tx BMC EMC"


def _field_name(obj) -> str:
    parts = []
    while obj is not None:
        t = obj.get("/T")
        if t:
            parts.append(str(t))
        obj = obj.get("/Parent")
        obj = obj.get_object() if obj is not None else None
    return ".".join(reversed(parts))


def scrub_pdf(data: bytes, deny: list = ()) -> bytes:
    """Return a copy of a PDF with personal form values, /Author and XMP removed.

    A text field is cleared (value and appearance stream) when its name matches
    PDF_PERSONAL_FIELD or its value contains a deny-listed word. Only the copy is
    changed; the vault original is never written. Output is deterministic.
    """
    from pypdf import PdfReader, PdfWriter
    from pypdf.generic import NameObject, TextStringObject

    reader = PdfReader(io.BytesIO(data))
    writer = PdfWriter(clone_from=reader)
    low = [w.casefold() for w in deny]
    for page in writer.pages:
        for ref in page.get("/Annots") or []:
            a = ref.get_object()
            if a.get("/Subtype") != "/Widget":
                continue
            holder = a if "/V" in a else (a.get("/Parent").get_object() if a.get("/Parent") else a)
            val = holder.get("/V")
            val_s = str(val) if val is not None and not hasattr(val, "get_data") else ""
            if not val_s:
                continue
            if PDF_PERSONAL_FIELD.search(_field_name(a)) or any(w in val_s.casefold() for w in low):
                holder[NameObject("/V")] = TextStringObject("")
                ap = a.get("/AP")
                n = ap.get("/N") if ap else None
                n = n.get_object() if n is not None else None
                if n is not None and hasattr(n, "set_data"):
                    n.set_data(PDF_EMPTY_APPEARANCE)
    info = writer._info.get_object() if writer._info is not None else None
    if info is not None and "/Author" in info:
        del info["/Author"]
    if "/Metadata" in writer._root_object:
        del writer._root_object["/Metadata"]
    # Fixed file ID so the same input gives the same bytes.
    from pypdf.generic import ByteStringObject, ArrayObject
    fid = ByteStringObject(hashlib.md5(data).digest())
    writer._ID = ArrayObject([fid, fid])
    out = io.BytesIO()
    writer.write(out)
    return out.getvalue()


def pdf_leaks(data: bytes, deny: list) -> list:
    """Deny-listed words found in a PDF's raw bytes, decompressed streams or object strings."""
    from pypdf import PdfReader
    from pypdf.generic import IndirectObject

    if not deny:
        return []
    reader = PdfReader(io.BytesIO(data))
    blobs = [data.decode("latin-1")]
    ids = set(reader.xref.get(0, {})) | set(getattr(reader, "xref_objStm", {}))
    for n in sorted(ids):
        try:
            o = IndirectObject(n, 0, reader).get_object()
            if o is None:
                continue
            if hasattr(o, "get_data"):
                blobs.append(o.get_data().decode("latin-1"))
            blobs.append(repr(o))
        except Exception:  # unreadable object: the raw scan above still covers it
            continue
    text = "\n".join(blobs).replace("\x00", "").casefold()
    return [w for w in deny if w.casefold() in text]


# ---------------------------------------------------------------- build assembly

def need_str(fm, key, errs):
    v = fm.get(key)
    if not isinstance(v, str) or not v.strip():
        # Z7: say what YAML parsed it as (an unquoted 1984 is an int, 2024-05-01 a date)
        got = f", got {type(v).__name__} {v!r} (quote it in YAML)" if v is not None and not isinstance(v, str) else ""
        errs.append(f"{key}: required, non-empty text{got}")
        return None
    return v.strip()


def need_enum(fm, key, allowed, errs, label=None):
    v = fm.get(key)
    if v not in allowed or isinstance(v, (list, dict)):
        errs.append(f"{label or key}: {v!r} is not one of {', '.join(allowed)}")
        return None
    return v


def need_multi(fm, key, allowed, errs):
    v = fm.get(key)
    if not isinstance(v, list) or not v:
        errs.append(f"{key}: required, list with at least one of {', '.join(allowed)}")
        return None
    bad = [x for x in v if x not in allowed]
    if bad:
        errs.append(f"{key}: {bad!r} not in {', '.join(allowed)}")
        return None
    if len(set(v)) != len(v):
        errs.append(f"{key}: duplicate values")
        return None
    return list(v)


def build_from_note(path: Path, fm: dict, body: str, tax: dict, vault: Path,
                    vindex: dict, plan: Plan, state: dict):
    errs: list = []
    name = need_str(fm, "name", errs)
    tagline = need_str(fm, "tagline", errs)
    species = need_str(fm, "species", errs)
    edition = need_enum(fm, "edition", tax["edition"], errs)
    structure = need_enum(fm, "structure", tax["structure"], errs)
    stat = need_enum(fm, "primary_stat", tax["primaryStat"], errs)
    casting = need_enum(fm, "casting", tax["casting"], errs)
    tier = need_enum(fm, "tier", tax["tier"], errs)
    role = need_multi(fm, "role", tax["role"], errs)
    rng = need_multi(fm, "range", tax["range"], errs)

    ol = fm.get("online_level")
    if isinstance(ol, bool) or not isinstance(ol, int) or not 1 <= ol <= 20:
        errs.append(f"online_level: {ol!r} must be an integer 1-20")

    # Optional: absent, null or empty is valid; a non-empty value must still be a D&D Beyond link.
    url = fm.get("dndbeyond_url")
    if isinstance(url, str) and not url.strip():
        url = None
    if url is not None and (not isinstance(url, str) or not url.startswith(DNDBEYOND_PREFIX)
                            or len(url) <= len(DNDBEYOND_PREFIX)):
        errs.append(f"dndbeyond_url: when present must start with {DNDBEYOND_PREFIX}")

    background = fm.get("background")
    if isinstance(background, str) and not background.strip():
        background = None
    if background is not None:
        if not isinstance(background, str):
            errs.append(f"background: must be text, got {type(background).__name__} {background!r} (quote it in YAML)")
            background = None
        else:
            background = background.strip()

    # Optional text fields: absent, null or empty is valid and the key is omitted; a non-string is an error.
    optional_text = {}
    for fm_key in ("character_name", "image_alt"):
        v = fm.get(fm_key)
        if isinstance(v, str) and not v.strip():
            v = None
        if v is not None and not isinstance(v, str):
            errs.append(f"{fm_key}: must be text, got {type(v).__name__} {v!r} (quote it in YAML)")
        elif v is not None:
            optional_text[fm_key] = v.strip()

    sheet_public = fm.get("sheet_public", False)
    if not isinstance(sheet_public, bool):
        errs.append("sheet_public: must be true or false")

    classes = []
    raw_classes = fm.get("classes")
    if not isinstance(raw_classes, list) or not raw_classes:
        errs.append("classes: required, at least one entry")
    else:
        for i, c in enumerate(raw_classes, 1):
            if not isinstance(c, dict) or not isinstance(c.get("class"), str) or not c["class"].strip():
                errs.append(f"classes[{i}]: needs a 'class' name")
                continue
            lvl = c.get("level")
            if lvl != "X" and (isinstance(lvl, bool) or not isinstance(lvl, int) or not 1 <= lvl <= 20):
                errs.append(f"classes[{i}].level: {lvl!r} must be an integer 1-20 or exactly 'X'")
                continue
            entry = {"class": c["class"].strip()}
            sub = c.get("subclass")
            if sub is not None:
                if not isinstance(sub, str) or not sub.strip():
                    errs.append(f"classes[{i}].subclass: must be non-empty text when present")
                    continue
                entry["subclass"] = sub.strip()
            entry["level"] = lvl
            classes.append(entry)

    notes = fm.get("table_notes") or []
    if not isinstance(notes, list) or any(not isinstance(n, str) or not n.strip() for n in notes):
        errs.append("table_notes: must be a list of non-empty text")
        notes = []

    sections = parse_sections(body)
    if not sections.get("pitch"):
        errs.append("Pitch: the '## Pitch' section is required and must not be empty")

    # slug
    bid = None
    if name:
        bid = slugify(name)
        if not bid:
            errs.append("name: produces an empty slug")
            bid = None
        else:
            key = name.casefold()
            if key in state["names"]:
                errs.append(f"name: duplicate of {state['names'][key]}")
            elif bid in state["slugs"]:
                errs.append(f"name: slug '{bid}' collides with {state['slugs'][bid]}")
            else:
                state["names"][key] = path.name
                state["slugs"][bid] = path.name

    # pdfs
    pdfs = []
    raw_pdfs = fm.get("pdfs") or []
    if not isinstance(raw_pdfs, list):
        errs.append("pdfs: must be a list of {label, file}")
        raw_pdfs = []
    for i, p in enumerate(raw_pdfs, 1):
        if not isinstance(p, dict) or not isinstance(p.get("label"), str) or not p["label"].strip() \
                or not isinstance(p.get("file"), str) or not p["file"].strip():
            errs.append(f"pdfs[{i}]: needs 'label' and 'file'")
            continue
        src = (vault / p["file"]).resolve()
        if not is_inside(src, vault):
            errs.append(f"pdfs[{i}].file: '{p['file']}' resolves outside the vault")
            continue
        if not src.is_file() or src.suffix.lower() != ".pdf":
            errs.append(f"pdfs[{i}].file: '{p['file']}' is not an existing .pdf file")
            continue
        # Y5: the public name is a slug, so # ? spaces and case never reach a URL
        pub_name = (slugify(src.stem) or "file") + ".pdf"
        prev = state["pdf_names"].get(pub_name)
        if prev is not None and prev != src:
            errs.append(f"pdfs[{i}].file: public name '{pub_name}' (from '{src.name}') also used by a different file ({prev.relative_to(vault).as_posix()})")
            continue
        state["pdf_names"][pub_name] = src
        plan.pdfs[pub_name] = src
        pdfs.append({"label": p["label"].strip(), "file": f"pdfs/{pub_name}"})

    # image
    image = None
    img_name = fm.get("image")
    if img_name is not None and (not isinstance(img_name, str) or not img_name.strip()):
        errs.append("image: must be a file name")
        img_name = None
    # Z3: accept "[[x.png]]" as well as "x.png"
    img_name = embed_target(img_name).removeprefix("[[").removesuffix("]]").strip() if img_name else first_image_embed(body)
    if img_name and bid:
        if Path(img_name).suffix.lower() not in IMAGE_EXTS:
            errs.append(f"image: '{img_name}' is not a png, jpg, jpeg, webp or gif")
        else:
            hits = vindex.get(Path(img_name).name.lower(), [])
            if len(hits) != 1:
                errs.append(f"image: '{img_name}' matched {len(hits)} files in the vault (need exactly 1)")
            else:
                image = encode_image(hits[0], bid, plan, errs)

    if errs:
        for e in errs:
            plan.errors.append(f"{path.name}: {e}")
        return None

    build = {
        "id": bid, "name": name,
        **({"characterName": optional_text["character_name"]} if "character_name" in optional_text else {}),
        "tagline": tagline, "edition": edition,
        "species": species, **({"background": background} if background else {}), "classes": classes, "role": role, "range": rng,
        "structure": structure, "primaryStat": stat, "casting": casting,
    }
    if image:
        build["image"] = image
    if "image_alt" in optional_text:
        build["imageAlt"] = optional_text["image_alt"]
    build["onlineLevel"] = ol
    build["tier"] = tier
    if url:
        build["dndbeyondUrl"] = url
    build.update({
        "sheetPublic": sheet_public, "pdfs": pdfs, "tableNotes": [n.strip() for n in notes],
        "pitch": sections["pitch"], "signatureMoment": sections.get("signatureMoment", ""),
        "signatureKit": sections.get("signatureKit", ""), "coreLoop": sections.get("coreLoop", ""),
        "milestones": sections.get("milestones", ""), "partySynergy": sections.get("partySynergy", ""),
        "weaknesses": sections.get("weaknesses", ""),
    })
    if sections.get("recommendedMagicItems"):
        build["recommendedMagicItems"] = sections["recommendedMagicItems"]
    if sections.get("backstory"):
        build["backstory"] = sections["backstory"]  # last key: the panel shows it last
    return build


def encode_image(src: Path, bid: str, plan: Plan, errs: list):
    card, full = f"{bid}-card.webp", f"{bid}-full.webp"
    try:
        data = src.read_bytes()
    except OSError as e:
        errs.append(f"image: cannot read '{src.name}': {e}")
        return None
    digest = hashlib.sha256(data).hexdigest()
    plan.manifest[bid] = {"hash": digest, "settings": ENCODE_VERSION}
    plan.art_keep.update({card, full})
    if plan.manifest_old.get(bid) == plan.manifest[bid] and all((plan.art_dir / f).is_file() for f in (card, full)):
        return {"card": f"art/{card}", "full": f"art/{full}"}
    try:
        with Image.open(io.BytesIO(data)) as im:
            im = ImageOps.exif_transpose(im)
            im = im.convert("RGBA" if "A" in im.getbands() or "transparency" in im.info else "RGB")
            for fname, width in ((card, CARD_WIDTH), (full, FULL_WIDTH)):
                w = min(width, im.width)
                h = max(1, round(im.height * w / im.width))
                out = io.BytesIO()
                im.resize((w, h), Image.LANCZOS).save(out, "WEBP", quality=WEBP_QUALITY, method=6)
                plan.art[fname] = out.getvalue()
    except Exception as e:  # Pillow raises many types for bad images
        errs.append(f"image: cannot decode '{src.name}': {e}")
        return None
    return {"card": f"art/{card}", "full": f"art/{full}"}


# ---------------------------------------------------------------- checks

def privacy_check(build: dict, deny: list) -> list:
    text = json.dumps(build, ensure_ascii=False)
    out = []
    for m in LAN_IP_RE.finditer(text):
        out.append(f"privacy: LAN IP address '{m.group(0)}'")
    for m in EMAIL_RE.finditer(text):
        out.append(f"privacy: email address '{m.group(0)}'")
    for m in USER_PATH_RE.finditer(text):
        out.append(f"privacy: user path '{m.group(0)}'")
    for m in LOCAL_HOST_RE.finditer(text):
        out.append(f"privacy: loopback or local address '{m.group(0)}'")
    for w in deny:
        if re.search(r"(?<!\w)" + re.escape(w) + r"(?!\w)", text, re.IGNORECASE):
            out.append(f"privacy: deny-listed word '{w}'")
    return out


def schema_check(builds: list, schema: dict) -> list:
    errs = []
    v = Draft202012Validator(schema)
    for e in v.iter_errors({"schema": 1, "builds": builds}):
        path = list(e.absolute_path)
        who = builds[path[1]]["name"] if len(path) > 1 and path[0] == "builds" else "builds.json"
        errs.append(f"{who}: schema: {'/'.join(map(str, path[2:]))} {e.message}")
    return errs


def render(builds: list) -> bytes:
    doc = {"schema": 1, "builds": builds}
    return (json.dumps(doc, indent=2, ensure_ascii=False) + "\n").encode("utf-8")


# ---------------------------------------------------------------- IO

def atomic_write(path: Path, data: bytes):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".tmp")
    try:
        tmp.write_bytes(data)
        os.replace(tmp, path)
    except OSError:
        try:
            tmp.unlink()
        except OSError:
            pass
        raise


def stale_files(directory: Path, keep: set) -> list:
    if not directory.is_dir():
        return []
    return sorted(p for p in directory.iterdir()
                  if p.is_file() and p.name not in keep and p.name not in KEEP_FILES)


# ---------------------------------------------------------------- main

def collect(vault: Path, root: Path, tax: dict, schema: dict, deny: list) -> Plan:
    plan = Plan()
    plan.art_dir = root / "public" / "art"
    try:
        plan.manifest_old = json.loads((plan.art_dir / MANIFEST).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        plan.manifest_old = {}
    if not isinstance(plan.manifest_old, dict):  # Z2
        plan.manifest_old = {}
    if not deny:  # Y2
        plan.warnings.append("privacy: no deny-list words configured (PRIVACY_DENY or a deny file), so name checks are off")
    builds_dir = vault / "Builds"
    if not builds_dir.is_dir():
        raise ConfigError(f"no Builds folder in vault: {builds_dir}")
    vindex = index_vault(vault)
    state = {"names": {}, "slugs": {}, "pdf_names": {}}
    for note in sorted(builds_dir.glob("*.md"), key=lambda p: p.name.lower()):
        try:
            text = note.read_text(encoding="utf-8-sig")
        except (OSError, UnicodeDecodeError) as e:
            plan.errors.append(f"{note.name}: cannot read: {e}")
            continue
        fm_text, body = split_frontmatter(text)
        # Y3: a note in Builds/ that is not picked up gets a warning with the reason
        if fm_text is None:
            plan.warnings.append(f"{note.name}: skipped, no valid '---' frontmatter block at the top (exactly three dashes)")
            continue
        try:
            fm = yaml.safe_load(fm_text)
        except yaml.YAMLError as e:
            if re.search(r"^type:\s*build\s*$", fm_text, re.M):
                plan.errors.append(f"{note.name}: invalid YAML frontmatter: {str(e).splitlines()[0]}")
            else:
                plan.warnings.append(f"{note.name}: skipped, frontmatter is not valid YAML: {str(e).splitlines()[0]}")
            continue
        if not isinstance(fm, dict):
            plan.warnings.append(f"{note.name}: skipped, frontmatter is not a set of key: value lines")
            continue
        if fm.get("type") != "build":
            plan.warnings.append(f"{note.name}: skipped, type is {fm.get('type')!r}, expected exactly 'build'")
            continue
        pub = fm.get("published")
        if pub is not True:
            if pub not in (False, None):
                plan.errors.append(f"{note.name}: published: {pub!r} must be true or false")
            else:
                plan.skipped.append(note.name)
            continue
        b = build_from_note(note, fm, body, tax, vault, vindex, plan, state)
        if b:
            for msg in privacy_check(b, deny):
                plan.errors.append(f"{note.name}: {msg}")
            plan.builds.append(b)
    plan.builds.sort(key=lambda b: (b["name"].casefold(), b["id"]))
    if not plan.errors:
        plan.errors.extend(schema_check(plan.builds, schema))

    total = 0
    for name, src in sorted(plan.pdfs.items()):
        try:
            data = src.read_bytes()
        except OSError as e:  # Y4: e.g. an online-only file on a cloud drive
            plan.errors.append(f"{src.name}: cannot read PDF: {e}")
            continue
        total += len(data)
        try:
            out = scrub_pdf(data, deny)
            leaks = pdf_leaks(out, deny)
        except Exception as e:  # fail closed: an unreadable PDF is never published
            plan.errors.append(f"{src.name}: cannot scrub PDF: {type(e).__name__}: {e}")
            continue
        if leaks:
            plan.errors.append(f"{src.name}: privacy: deny-listed word(s) left in output PDF: {', '.join(leaks)}")
            continue
        plan.pdf_out[name] = out
        who = pdf_metadata_warning(out)
        if who:
            plan.warnings.append(f"pdf: '{name}' has a non-empty /{who} entry; check it is safe to publish")
    if total > PDF_WARN_BYTES:
        plan.warnings.append(f"pdf: referenced PDFs total {total / 1048576:.1f} MB, over the 10 MB guideline")
    return plan


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--dry-run", action="store_true", help="report what would change; write nothing")
    ap.add_argument("--vault", help="vault path (default: VAULT_PATH from env or .env)")
    ap.add_argument("--repo-root", default=str(REPO_ROOT), help=argparse.SUPPRESS)
    args = ap.parse_args(argv)

    root = Path(args.repo_root).resolve()
    env = {**read_dotenv(root / ".env"), **os.environ}
    try:
        vault_s = args.vault or env.get("VAULT_PATH", "")
        if not vault_s:
            raise ConfigError("VAULT_PATH is not set (environment, .env or --vault)")
        vault = Path(vault_s).expanduser().resolve()
        if not vault.is_dir():
            raise ConfigError(f"vault not found: {vault}")
        if is_inside(vault, root):
            raise ConfigError(f"refusing to run: vault {vault} is inside the repo {root}")
        tax = json.loads((root / "shared" / "taxonomy.json").read_text(encoding="utf-8"))
        schema = json.loads((root / "shared" / "builds.schema.json").read_text(encoding="utf-8"))
        deny = load_deny_list(root, env)
        plan = collect(vault, root, tax, schema, deny)
    except ConfigError as e:
        print(f"error: {e}", file=sys.stderr)
        return 2

    for w in plan.warnings:
        print(f"warning: {w}")
    if plan.errors:
        for e in plan.errors:
            print(f"error: {e}", file=sys.stderr)
        print(f"sync failed: {len(plan.errors)} problem(s); nothing written.", file=sys.stderr)
        return 1

    out_json = root / "src" / "data" / "builds.json"
    art_dir, pdf_dir = root / "public" / "art", root / "public" / "pdfs"
    data = render(plan.builds)
    manifest_bytes = (json.dumps(dict(sorted(plan.manifest.items())), indent=2) + "\n").encode("utf-8")

    try:
        pdf_todo = [n for n, s in sorted(plan.pdfs.items())
                    if not (pdf_dir / n).is_file() or (pdf_dir / n).read_bytes() != plan.pdf_out[n]]
    except OSError as e:  # Y4
        print(f"error: {getattr(e, 'filename', None) or 'pdf'}: {e}", file=sys.stderr)
        return 1
    art_stale = stale_files(art_dir, plan.art_keep | {MANIFEST})
    pdf_stale = stale_files(pdf_dir, set(plan.pdfs))
    json_changed = not out_json.is_file() or out_json.read_bytes() != data
    manifest_changed = not (art_dir / MANIFEST).is_file() or (art_dir / MANIFEST).read_bytes() != manifest_bytes
    if not plan.manifest and not (art_dir / MANIFEST).is_file():
        manifest_changed = False

    print(f"published builds: {len(plan.builds)}; skipped unpublished: {len(plan.skipped)}")
    for n in plan.skipped:
        print(f"  skipped {n} (published is not true)")
    for b in plan.builds:
        print(f"  build {b['id']}")
    print(f"builds.json: {'would change' if json_changed else 'unchanged'}" if args.dry_run
          else f"builds.json: {'updated' if json_changed else 'unchanged'}")
    print(f"art to write: {sorted(plan.art) or 'none'}; art to remove: {[p.name for p in art_stale] or 'none'}")
    print(f"pdfs to copy: {pdf_todo or 'none'}; pdfs to remove: {[p.name for p in pdf_stale] or 'none'}")
    if args.dry_run:
        print("dry run: nothing written.")
        return 0

    try:
        for name, blob in plan.art.items():
            atomic_write(art_dir / name, blob)
        for name in pdf_todo:
            atomic_write(pdf_dir / name, plan.pdf_out[name])  # OSError handled below (Y4)
        if manifest_changed:
            atomic_write(art_dir / MANIFEST, manifest_bytes)
        if json_changed:
            atomic_write(out_json, data)
        for p in art_stale + pdf_stale:
            p.unlink()
    except OSError as e:
        print(f"error: write failed: {e}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
