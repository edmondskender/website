"""Build both CVs from the website's own data.

Usage:
  .venv/bin/python -I scripts/build_cv.py                 # both CVs, default places
  .venv/bin/python -I scripts/build_cv.py out.pdf [--lang de] [--contact "line"]

All content comes from scripts/cv-data.ts, which reads src/data/{site,
experience,skills,cv}.ts and the project files; nothing is written here. Run
by itself before every local `npm run build` (prebuild, scripts/cv.ts).

Default places: English to public/cv-edmond-skender.pdf (the file the website
offers), German to the git-ignored referenzen/cv_edmond_skender_de.pdf. If the
git-ignored referenzen/cv-copy.txt exists, each line "<lang> <path>" copies
that CV there too (e.g. into an applications folder).

The public header carries only city, e-mail and links. For a private copy with
more contact details, pass them with --contact and write it to referenzen/;
never put them in tracked files.

Typeset with PyMuPDF's Story (HTML + CSS) in Geist, the website's font, taken
from the @fontsource packages in node_modules (WOFF, unpacked here to TTF).
"""

import json
import shutil
import struct
import subprocess
import sys
import tempfile
import zlib
from html import escape
from pathlib import Path

import pymupdf

ROOT = Path(__file__).resolve().parent.parent
OUT = {"en": ROOT / "public/cv-edmond-skender.pdf", "de": ROOT / "referenzen/cv_edmond_skender_de.pdf"}
COPY_LIST = ROOT / "referenzen/cv-copy.txt"

LABELS = {
    "en": dict(title="CV", headings=("Experience", "Education", "Projects", "Skills"), languages="Languages"),
    "de": dict(
        title="Lebenslauf",
        headings=("Berufserfahrung", "Ausbildung", "Projekte", "Kenntnisse"),
        languages="Sprachen",
    ),
}


def load_data() -> dict:
    out = subprocess.run(["node", "scripts/cv-data.ts"], cwd=ROOT, check=True, capture_output=True, text=True)
    return json.loads(out.stdout)


def check_german(d: dict) -> None:
    """Every German text must exist: better a failed build than English in the German CV."""
    missing = []
    for e in d["experience"]:
        de = e.get("de") or {}
        if not de.get("role") or not de.get("org") or (de.get("cv") is None and de.get("text") is None):
            missing.append(f"experience '{e['role']}' (src/data/experience.ts)")
    for p in d["projects"]:
        if not p.get("de", {}).get("title") or not p["de"].get("text"):
            missing.append(f"project '{p['id']}' (src/data/cv.ts)")
    for s in d["skills"]:
        if not s.get("de"):
            missing.append(f"skills group '{s['en']}' (src/data/skills.ts)")
    for l in d["spokenLanguages"]:
        if not l.get("de"):
            missing.append(f"language '{l['name']}' (src/data/skills.ts)")
    if missing:
        sys.exit("German CV: missing German text for\n  " + "\n  ".join(missing))


def content(d: dict, lang: str) -> dict:
    """Rows for one language: experience, education, projects, skills."""
    de = lang == "de"

    def period(p: str) -> str:
        return "seit " + p.removesuffix(" – present") if de and p.endswith(" – present") else p

    work, education = [], []
    for e in d["experience"]:
        t = e["de"] if de else e
        if e["kind"] == "work":
            work.append((period(e["period"]), t["role"], t["org"], t.get("cv") or [t["text"]]))
        else:
            education.append((period(e["period"]), t["role"], t["org"], t.get("text") or ""))

    projects = []
    for p in d["projects"]:
        year = p["period"].split()[-1][-4:]
        if de:
            t = p["de"]
            projects.append((year, t["title"], t.get("org") or p.get("org") or "", t["text"], p["stack"]))
        else:
            en = p.get("en") or {}
            projects.append(
                (year, p["title"], en.get("org") or p.get("org") or "", en.get("text") or p["summary"], p["stack"])
            )

    skills = [((s["de"] if de else s["en"][0].upper() + s["en"][1:]), s["tools"]) for s in d["skills"]]
    spoken = ", ".join(l["de"] if de else f"{l['name']} ({l['level']})" for l in d["spokenLanguages"])
    skills.append((LABELS[lang]["languages"], spoken))
    return dict(LABELS[lang], experience=work, education=education, projects=projects, skills=skills)


def header_links(site: dict, contact: str | None) -> list[tuple[str, str | None]]:
    links = [
        (site["city"], None),
        (site["email"], f"mailto:{site['email']}"),
        (site["url"].removeprefix("https://"), site["url"]),
        ("GitHub", site["links"]["github"]),
        ("LinkedIn", site["links"]["linkedin"]),
    ]
    if contact:
        links.insert(1, (contact, None))
    return links

CSS = """
@font-face { font-family: geist; src: url(geist-400.ttf); }
@font-face { font-family: geist; src: url(geist-600.ttf); font-weight: bold; }
@font-face { font-family: geistmono; src: url(geist-mono-400.ttf); }
* { font-family: geist; color: #1d2126; }
body { font-size: 9.4pt; line-height: 1.35; }
h1 { font-size: 22pt; font-weight: bold; margin: 0; }
.role { font-size: 11pt; color: #2b7a6f; margin: 2pt 0 4pt 0; }
.contact { font-size: 8.6pt; color: #555c66; margin: 0 0 6pt 0; }
.contact a { color: #555c66; text-decoration: none; }
h2 { font-size: 10.5pt; font-weight: bold; margin: 12pt 0 4pt 0; padding-bottom: 2pt;
     border-bottom: 0.6pt solid #2b7a6f; }
table { width: 100%; border-collapse: collapse; }
td { vertical-align: top; padding: 0 0 7pt 0; }
td.when { width: 92pt; font-family: geistmono; font-size: 8pt; color: #6b727c; padding-top: 1pt; }
.title { font-weight: bold; }
.org { color: #555c66; }
.stack { font-family: geistmono; font-size: 7.6pt; color: #2b7a6f; }
ul { margin: 1pt 0 0 0; padding-left: 10pt; }
li { margin: 0 0 1pt 0; }
"""


def woff_to_ttf(woff: bytes) -> bytes:
    """Unpack a WOFF 1.0 font (zlib per table) into a plain sfnt, without GSUB."""
    flavor = woff[4:8]
    (num,) = struct.unpack(">H", woff[12:14])
    entries = []
    for i in range(num):
        tag, off, clen, olen, csum = struct.unpack(">4sIIII", woff[44 + 20 * i : 64 + 20 * i])
        if tag == b"GSUB":
            # No ligatures: Geist's "tt" and "fi" glyphs extract as odd characters,
            # which breaks copying text and CV parsers.
            continue
        data = woff[off : off + clen]
        entries.append((tag, csum, zlib.decompress(data) if clen < olen else data))
    entries.sort(key=lambda e: e[0])
    num = len(entries)
    pow2 = 1 << (num.bit_length() - 1)
    head = struct.pack(">4sHHHH", flavor, num, pow2 * 16, pow2.bit_length() - 1, num * 16 - pow2 * 16)
    offset = 12 + 16 * num
    directory, body = b"", b""
    for tag, csum, data in entries:
        directory += struct.pack(">4sIII", tag, csum, offset + len(body), len(data))
        body += data + b"\0" * (-len(data) % 4)
    return head + directory + body



def html(site: dict, c: dict, links: list) -> str:
    e = escape
    contact = " · ".join(f'<a href="{e(href)}">{e(t)}</a>' if href else e(t) for t, href in links)
    out = [f"<h1>{e(site['name'])}</h1>", f'<p class="role">{e(site["role"])}</p>', f'<p class="contact">{contact}</p>']
    h_exp, h_edu, h_proj, h_skills = c["headings"]

    out.append(f"<h2>{e(h_exp)}</h2><table>")
    for when, title, org, bullets in c["experience"]:
        items = "".join(f"<li>{e(b)}</li>" for b in bullets)
        out.append(
            f'<tr><td class="when">{e(when)}</td><td><div class="title">{e(title)}</div>'
            f'<div class="org">{e(org)}</div><ul>{items}</ul></td></tr>'
        )
    out.append("</table>")

    out.append(f"<h2>{e(h_edu)}</h2><table>")
    for when, title, org, note in c["education"]:
        out.append(
            f'<tr><td class="when">{e(when)}</td><td><div class="title">{e(title)}</div>'
            f'<div class="org">{e(org)}</div>' + (f"<div>{e(note)}</div>" if note else "") + "</td></tr>"
        )
    out.append("</table>")

    out.append(f"<h2>{e(h_proj)}</h2><table>")
    for when, title, org, text, stack in c["projects"]:
        org_div = f'<div class="org">{e(org)}</div>' if org else ""
        out.append(
            f'<tr><td class="when">{e(when)}</td><td><div class="title">{e(title)}</div>'
            f'{org_div}<div>{e(text)}</div><div class="stack">{e(stack)}</div></td></tr>'
        )
    out.append("</table>")

    out.append(f"<h2>{e(h_skills)}</h2><table>")
    for group, items in c["skills"]:
        out.append(f'<tr><td class="when">{e(group)}</td><td>{e(items)}</td></tr>')
    out.append("</table>")
    return "<body>" + "".join(out) + "</body>"


def build(d: dict, lang: str, out: Path, contact: str | None = None) -> None:
    c = content(d, lang)
    site = d["site"]
    fonts = ROOT / "node_modules/@fontsource"
    with tempfile.TemporaryDirectory() as tmp:
        for name, src in [
            ("geist-400.ttf", "geist-sans/files/geist-sans-latin-400-normal.woff"),
            ("geist-600.ttf", "geist-sans/files/geist-sans-latin-600-normal.woff"),
            ("geist-mono-400.ttf", "geist-mono/files/geist-mono-latin-400-normal.woff"),
        ]:
            (Path(tmp) / name).write_bytes(woff_to_ttf((fonts / src).read_bytes()))
        story = pymupdf.Story(html(site, c, header_links(site, contact)), user_css=CSS, archive=pymupdf.Archive(tmp))
        page = pymupdf.paper_rect("a4")
        frame = page + (48, 46, -48, -46)
        doc = story.write_with_links(lambda n, filled: (page, frame, None))
    doc.set_metadata(
        {"title": f"{site['name']} – {c['title']}", "author": site["name"], "creator": "scripts/build_cv.py", "producer": ""}
    )
    out.parent.mkdir(parents=True, exist_ok=True)
    doc.save(out, garbage=4, deflate=True)
    print(f"wrote {out.relative_to(ROOT) if out.is_relative_to(ROOT) else out} ({doc.page_count} pages)")


def take(args: list[str], flag: str) -> str | None:
    if flag not in args:
        return None
    i = args.index(flag)
    value = args[i + 1]
    del args[i : i + 2]
    return value


def main() -> None:
    args = sys.argv[1:]
    lang = take(args, "--lang") or "en"
    contact = take(args, "--contact")
    d = load_data()
    check_german(d)
    if args:
        build(d, lang, Path(args[0]), contact)
        return
    for l, out in OUT.items():
        build(d, l, out)
    if COPY_LIST.exists():
        for line in COPY_LIST.read_text().splitlines():
            if line.strip() and not line.startswith("#"):
                l, target = line.split(maxsplit=1)
                shutil.copyfile(OUT[l], Path(target).expanduser())
                print(f"copied {l} CV to {target}")


if __name__ == "__main__":
    main()
