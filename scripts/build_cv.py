"""Build the public CV (public/cv-edmond-skender.pdf) from the content below.

Usage: .venv/bin/python -I scripts/build_cv.py [out.pdf] [--contact "line"]

The content mirrors the website (src/data/*.ts and src/content/projects) and
is the single source of the CV. The public header carries only city, e-mail
and links. For a private copy with more contact details, pass them with
--contact and write it to the git-ignored referenzen/ folder; never put them
in this file.

Typeset with PyMuPDF's Story (HTML + CSS) in Geist, the website's font, taken
from the @fontsource packages in node_modules (WOFF, unpacked here to TTF).
"""

import struct
import sys
import tempfile
import zlib
from html import escape
from pathlib import Path

import pymupdf

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/cv-edmond-skender.pdf"

NAME = "Edmond Skender"
ROLE = "Data Scientist & ML Engineer"
EMAIL = "skender.edmond@gmail.com"
LINKS = [
    ("Regensburg", None),
    (EMAIL, f"mailto:{EMAIL}"),
    ("edmondskender.netlify.app", "https://edmondskender.netlify.app"),
    ("GitHub", "https://github.com/edmondskender"),
    ("LinkedIn", "https://www.linkedin.com/in/edmond-skender-635807223"),
]

EXPERIENCE = [
    (
        "10/2026 – present",
        "Working Student, Data Science",
        "Witt Gruppe, Weiden",
        [
            "Grouping customer-service e-mails by their reason to spot customer problems and trends early.",
            "Cleaned the e-mails and masked personal data; summarised each one with an OpenAI model via the "
            "company's Azure API and embedded the summaries, comparing Azure and local Sentence Transformers models.",
            "Clustered with BERTopic, UMAP and HDBSCAN at coarse, medium and fine levels and evaluated cluster "
            "stability across the hierarchy; results presented weekly to customer service.",
        ],
    ),
    (
        "03/2026 – 08/2026",
        "Tutor, Programming with Python",
        "OTH Regensburg",
        ["Taught Python fundamentals as well as NumPy, pandas and scikit-learn."],
    ),
    (
        "04/2025 – 09/2025",
        "Working Student, System Engineering",
        "Inova Semiconductors, Munich",
        [
            "System engineering of microchips with C++ and SystemC.",
            "Built a Python CLI that migrates issues, comments and attachments from Gitea to GitLab via their "
            "REST APIs, safely restartable thanks to duplicate detection and upload caching.",
        ],
    ),
    (
        "08/2024 – 03/2025",
        "Intern, Predictive Maintenance",
        "BMW Group, Regensburg",
        [
            "Analysed active-current and barcode-quality data from connected conveyor systems in Splunk.",
            "Replaced static limits with device-specific, rolling thresholds computed in Splunk SPL.",
            "Built monitoring dashboards and automated alerts to catch faults early and minimise downtime.",
        ],
    ),
    (
        "03/2024 – 12/2024",
        "Student Assistant, Artificial Intelligence",
        "University Hospital Regensburg",
        [
            "Feasibility study on real-time detection of anatomical structures for laparoscopic surgery.",
            "Trained YOLO models on annotated datasets and ran live detection on video with CUDA and OpenCV.",
        ],
    ),
]

EDUCATION = [
    ("10/2026 – present", "M.Sc. Data Science", "University of Regensburg", "Focus: Machine Learning and Statistics."),
    (
        "10/2022 – 09/2026",
        "B.Sc. Artificial Intelligence and Data Science",
        "OTH Regensburg",
        "Expected grade: 2.0 (German scale). Bachelor thesis graded 1.3.",
    ),
    ("09/2019 – 08/2022", "Abitur (evening school)", "Abendgymnasium Regensburg", "General university entrance qualification."),
]

PROJECTS = [
    (
        "2026",
        "Bachelor Thesis – Overparameterization & Generalization",
        "OTH Regensburg · grade 1.3",
        "Experimental study of model complexity, interpolation and generalization: double descent in ridgeless "
        "regression and on MNIST with random Fourier features vs. MLPs.",
        "Python, PyTorch, NumPy, scikit-learn, pandas",
    ),
    (
        "2026",
        "CIFAR-10 – MLP vs. CNN",
        "M.Sc. course Modern Machine Learning",
        "Ablation study from an MLP baseline (51.0%) to a compact, regularised CNN (82.6% test accuracy): "
        "optimisers, depth, convolutional blocks, BatchNorm, Dropout and data augmentation, three seeds each.",
        "JAX, Flax, Optax",
    ),
    (
        "2025",
        "Schula – Detecting Crossed-out Words in Handwriting",
        "OTH Regensburg · team project of five",
        "My part: annotated handwritten student texts and trained a YOLO detector for crossed-out words, placed "
        "before OCR in a pipeline that matches answers to a marking scheme; it clearly improved OCR accuracy.",
        "Python, YOLO, OpenCV",
    ),
    (
        "2024",
        "Custom Image Class and Finite Automaton in C++",
        "github.com/edmondskender",
        "An RGB image class with PNG loading and saving, pixel access, manual memory management and copy/move "
        "semantics; a deterministic finite automaton loaded from a text file.",
        "C++, png++, CMake",
    ),
]

SKILLS = [
    ("Computer vision", "YOLO, OpenCV, CUDA"),
    ("Data & classic ML", "NumPy, scikit-learn, pandas"),
    ("Deep learning", "PyTorch, Flax"),
    ("NLP", "Sentence Transformers, BERTopic, HDBSCAN"),
    ("C++", "C++, SystemC"),
    ("Platforms", "Splunk, PostgreSQL"),
    ("Languages", "German (native), English (very good), Albanian (good)"),
]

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


def html() -> str:
    e = escape
    contact = " · ".join(f'<a href="{e(href)}">{e(t)}</a>' if href else e(t) for t, href in LINKS)
    out = [f"<h1>{e(NAME)}</h1>", f'<p class="role">{e(ROLE)}</p>', f'<p class="contact">{contact}</p>']

    out.append("<h2>Experience</h2><table>")
    for when, title, org, bullets in EXPERIENCE:
        items = "".join(f"<li>{e(b)}</li>" for b in bullets)
        out.append(
            f'<tr><td class="when">{e(when)}</td><td><div class="title">{e(title)}</div>'
            f'<div class="org">{e(org)}</div><ul>{items}</ul></td></tr>'
        )
    out.append("</table>")

    out.append("<h2>Education</h2><table>")
    for when, title, org, note in EDUCATION:
        out.append(
            f'<tr><td class="when">{e(when)}</td><td><div class="title">{e(title)}</div>'
            f'<div class="org">{e(org)}</div><div>{e(note)}</div></td></tr>'
        )
    out.append("</table>")

    out.append("<h2>Projects</h2><table>")
    for when, title, org, text, stack in PROJECTS:
        out.append(
            f'<tr><td class="when">{e(when)}</td><td><div class="title">{e(title)}</div>'
            f'<div class="org">{e(org)}</div><div>{e(text)}</div><div class="stack">{e(stack)}</div></td></tr>'
        )
    out.append("</table>")

    out.append("<h2>Skills</h2><table>")
    for group, items in SKILLS:
        out.append(f'<tr><td class="when">{e(group)}</td><td>{e(items)}</td></tr>')
    out.append("</table>")
    return "<body>" + "".join(out) + "</body>"


def main() -> None:
    args = sys.argv[1:]
    contact = None
    if "--contact" in args:
        i = args.index("--contact")
        contact = args[i + 1]
        del args[i : i + 2]
    out = Path(args[0]) if args else OUT
    if contact:
        LINKS.insert(1, (contact, None))

    fonts = ROOT / "node_modules/@fontsource"
    with tempfile.TemporaryDirectory() as tmp:
        for name, src in [
            ("geist-400.ttf", "geist-sans/files/geist-sans-latin-400-normal.woff"),
            ("geist-600.ttf", "geist-sans/files/geist-sans-latin-600-normal.woff"),
            ("geist-mono-400.ttf", "geist-mono/files/geist-mono-latin-400-normal.woff"),
        ]:
            (Path(tmp) / name).write_bytes(woff_to_ttf((fonts / src).read_bytes()))

        story = pymupdf.Story(html(), user_css=CSS, archive=pymupdf.Archive(tmp))
        page = pymupdf.paper_rect("a4")
        frame = page + (48, 46, -48, -46)
        doc = story.write_with_links(lambda n, filled: (page, frame, None))

    doc.set_metadata({"title": f"{NAME} – CV", "author": NAME, "creator": "scripts/build_cv.py", "producer": ""})
    doc.save(out, garbage=4, deflate=True)
    print(f"wrote {out} ({doc.page_count} pages)")


if __name__ == "__main__":
    main()
