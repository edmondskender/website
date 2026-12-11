"""Make the public CV: replace the private contact line on page 1.

Usage: .venv/bin/python -I scripts/redact_cv.py <in.pdf> <out.pdf>

The line on page 1 that matches any regex in the git-ignored
`.private-patterns` is redacted (text really removed, not just covered) and
re-set as "Regensburg · <email> · GitHub · LinkedIn" with links. The new line
reuses the CV's own embedded Calibri subset, so it looks like the original.
Everything else stays untouched.
"""

import re
import sys
from pathlib import Path

import pymupdf

EMAIL = "skender.edmond@gmail.com"
LINKS = {
    EMAIL: f"mailto:{EMAIL}",
    "GitHub": "https://github.com/edmondskender",
    "LinkedIn": "https://www.linkedin.com/in/edmond-skender-635807223",
}
NEW_LINE = f"Regensburg · {EMAIL} · GitHub · LinkedIn"
ROOT = Path(__file__).resolve().parent.parent
# For glyphs the CV's font subset lacks (the "@"): a humanist sans close to Calibri.
FALLBACK_FONT = "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf"
FALLBACK_SCALE = 0.9  # Noto Sans runs larger than Calibri at the same size.


def private_patterns() -> list[re.Pattern]:
    path = ROOT / ".private-patterns"
    if not path.exists():
        sys.exit(f"missing {path}: it lists what must be removed")
    lines = [l.strip() for l in path.read_text().splitlines()]
    return [re.compile(l) for l in lines if l and not l.startswith("#")]


def find_private_line(page: pymupdf.Page, patterns: list[re.Pattern]) -> dict:
    hits = []
    for block in page.get_text("dict")["blocks"]:
        for line in block.get("lines", []):
            text = "".join(s["text"] for s in line["spans"])
            if any(p.search(text) for p in patterns):
                hits.append(line)
    if len(hits) != 1:
        sys.exit(f"expected exactly one private line on page 1, found {len(hits)}")
    return hits[0]


def unicode_to_cid(doc: pymupdf.Document, font_xref: int) -> dict[str, int]:
    """Reverse the font's ToUnicode CMap (bfchar and bfrange entries)."""
    tu = int(re.search(r"/ToUnicode (\d+) 0 R", doc.xref_object(font_xref)).group(1))
    cmap = doc.xref_stream(tu).decode("latin-1")
    out: dict[str, int] = {}

    def uni(hexstr: str) -> str:
        return bytes.fromhex(hexstr).decode("utf-16-be")

    for body in re.findall(r"beginbfchar(.*?)endbfchar", cmap, re.S):
        for cid, u in re.findall(r"<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>", body):
            out.setdefault(uni(u), int(cid, 16))
    for body in re.findall(r"beginbfrange(.*?)endbfrange", cmap, re.S):
        for lo, hi, dst in re.findall(r"<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>", body):
            start = int(dst, 16)
            for i, cid in enumerate(range(int(lo, 16), int(hi, 16) + 1)):
                out.setdefault(chr(start + i), cid)
        for lo, hi, arr in re.findall(r"<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*\[(.*?)\]", body, re.S):
            for cid, u in zip(range(int(lo, 16), int(hi, 16) + 1), re.findall(r"<([0-9A-Fa-f]+)>", arr)):
                out.setdefault(uni(u), cid)
    return out


def cid_widths(doc: pymupdf.Document, font_xref: int) -> dict[int, float]:
    """Glyph advances (1/1000 em) from the descendant CIDFont's /W array."""
    desc = int(re.search(r"/DescendantFonts \[\s*(\d+) 0 R", doc.xref_object(font_xref)).group(1))
    w = re.search(r"/W \[(.*?)\]\s*(/|>>)", doc.xref_object(desc), re.S).group(1)
    tokens = re.findall(r"\[|\]|[-\d.]+", w)
    out: dict[int, float] = {}
    i = 0
    while i < len(tokens):
        first = int(tokens[i])
        if tokens[i + 1] == "[":
            j = i + 2
            while tokens[j] != "]":
                out[first + j - i - 2] = float(tokens[j])
                j += 1
            i = j + 1
        else:
            for cid in range(first, int(tokens[i + 1]) + 1):
                out[cid] = float(tokens[i + 2])
            i += 3
    return out


def main(src: str, dst: str) -> None:
    doc = pymupdf.open(src)
    page = doc[0]
    line = find_private_line(page, private_patterns())
    span = line["spans"][0]
    rect = pymupdf.Rect(line["bbox"])
    origin = pymupdf.Point(span["origin"])
    size = span["size"]

    # The embedded font the line was set in, and its resource name on the page.
    font = next(f for f in page.get_fonts() if f[3].split("+")[-1] == span["font"])
    font_xref, resource = font[0], font[4]
    cids = unicode_to_cid(doc, font_xref)
    widths = cid_widths(doc, font_xref)
    fallback = pymupdf.Font(fontfile=FALLBACK_FONT)

    # Remove the old links on that line, then really remove its text.
    for link in page.get_links():
        if pymupdf.Rect(link["from"]).intersects(rect):
            page.delete_link(link)
    page.add_redact_annot(rect + (-1, -1, 1, 1))
    page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_NONE)

    # Set the new line with the same font, size and baseline (PDF y is bottom-up).
    # Runs of glyphs the subset has go into one raw text stream; any other
    # glyph is drawn with the fallback font at the running x position.
    y = page.rect.height - origin.y
    x = origin.x
    ops = []
    xs = []  # left edge of every character, plus the line's right end
    for ch in NEW_LINE:
        xs.append(x)
        if ch in cids:
            cid = cids[ch]
            ops.append(f"1 0 0 1 {x:.3f} {y:.3f} Tm <{cid:04X}> Tj")
            x += widths.get(cid, 0) / 1000 * size
        else:
            fsize = size * FALLBACK_SCALE
            page.insert_text((x, origin.y), ch, fontsize=fsize, fontname="cvfallback", fontfile=FALLBACK_FONT)
            x += fallback.text_length(ch, fontsize=fsize)
    xs.append(x)
    stream = f"q 0 g BT /{resource} {size:g} Tf " + " ".join(ops) + " ET Q\n"
    xref = doc.get_new_xref()
    doc.update_object(xref, "<<>>")
    doc.update_stream(xref, stream.encode())
    contents = page.get_contents() + [xref]
    doc.xref_set_key(page.xref, "Contents", "[" + " ".join(f"{x} 0 R" for x in contents) + "]")

    # Links over the new words, from the positions they were set at.
    for word, uri in LINKS.items():
        i = NEW_LINE.index(word)
        area = pymupdf.Rect(xs[i], rect.y0, xs[i + len(word)], rect.y1)
        page.insert_link({"kind": pymupdf.LINK_URI, "from": area, "uri": uri})

    doc.subset_fonts()  # embed only the fallback glyphs actually used
    doc.save(dst, garbage=4, deflate=True, clean=True)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
