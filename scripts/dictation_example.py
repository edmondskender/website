# Draws public/projects/dictation-cleanup.svg, the before/after example on the
# "Dictation Cleanup" project page. Style: skill diagram-design, default tokens,
# same layout as docs/bilder/beispiel.svg in the diktat-aufraeumer repo.
# Run: python3 scripts/dictation_example.py
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'projects', 'dictation-cleanup.svg')
P = '#f5f5f5'; INK = '#2d3142'; MU = '#4f5d75'; AC = '#bf4520'; SOFT = '#5a6580'
ACT = 'rgba(191,69,32,0.10)'; GREY = 'rgba(45,49,66,0.07)'; BORDER = 'rgba(45,49,66,0.25)'
SANS = "'Geist', system-ui, -apple-system, 'Segoe UI', sans-serif"
MONO = "'Geist Mono', ui-monospace, 'SFMono-Regular', monospace"

# (raw, clean, kind, label); kind: ok | gone | new. Invented example, German like the model.
PAIRS = [
    ("ähm", "", "gone", "FILLER"), ("kannst", "Kannst", "ok", ""), ("du", "du", "ok", ""),
    ("die", "die", "ok", ""), ("Ergebnisse", "Ergebnisse", "ok", ""), ("bis", "bis", "ok", ""),
    ("Dienstag", "", "gone", "SELF-CORRECTION"), ("nein", "", "gone", ""), ("Mittwoch", "Mittwoch", "ok", ""),
    ("um", "um", "ok", ""), ("vierzehn", "14", "new", "NUMBER"), ("Uhr", "Uhr", "ok", ""),
    ("als", "als", "ok", ""), ("Jason", "JSON", "new", "TERM"), ("schicken", "schicken?", "new", "PUNCTUATION"),
]


def eyebrow(x, y, t, color=SOFT):
    return f'<text x="{x}" y="{y}" fill="{color}" font-size="9" font-family="{MONO}" letter-spacing="0.16em">{t}</text>'


def txt(x, y, t, size=13, color=INK, weight=400, anchor="start", extra=""):
    return f'<text x="{x}" y="{y}" fill="{color}" font-size="{size}" font-weight="{weight}" font-family="{SANS}" text-anchor="{anchor}"{extra}>{t}</text>'


def main():
    o = []
    X0, Y_LABEL, Y_RAW, Y_CLEAN, H = 112, 48, 60, 124, 32
    end = [0, 0]  # right edge of the last label per row
    o.append(eyebrow(24, Y_RAW + 20, "RAW"))
    o.append(eyebrow(24, Y_CLEAN + 20, "CLEAN"))
    x = X0
    for raw, clean, kind, label in PAIRS:
        w = round((max(len(raw), len(clean)) * 7.6 + 16) / 4) * 4
        if kind == "gone":
            o.append(f'<rect x="{x}" y="{Y_RAW}" width="{w}" height="{H}" rx="4" fill="{GREY}"/>')
            o.append(txt(x + w / 2, Y_RAW + 21, raw, color=SOFT, anchor="middle"))
            o.append(f'<line x1="{x + 6}" y1="{Y_RAW + 16}" x2="{x + w - 6}" y2="{Y_RAW + 16}" stroke="{SOFT}" stroke-width="1"/>')
        else:
            new = kind == "new"
            o.append(f'<rect x="{x}" y="{Y_RAW}" width="{w}" height="{H}" rx="4" fill="#ffffff" stroke="{BORDER}" stroke-width="1"/>')
            o.append(txt(x + w / 2, Y_RAW + 21, raw, anchor="middle"))
            dash = "" if new else ' stroke-dasharray="2,3"'
            o.append(f'<line x1="{x + w / 2}" y1="{Y_RAW + H + 4}" x2="{x + w / 2}" y2="{Y_CLEAN - 4}" stroke="{AC if new else BORDER}" stroke-width="1"{dash}/>')
            o.append(f'<rect x="{x}" y="{Y_CLEAN}" width="{w}" height="{H}" rx="4" fill="{ACT if new else "#ffffff"}" stroke="{AC if new else BORDER}" stroke-width="1"/>')
            o.append(txt(x + w / 2, Y_CLEAN + 21, clean, anchor="middle", weight=600 if new else 400, color=AC if new else INK))
        if label:
            row = 0 if x > end[0] + 8 else 1
            o.append(eyebrow(x + 2, Y_LABEL - row * 16, label, color=AC if kind == "new" else SOFT))
            end[row] = x + 2 + len(label) * (9 * 0.62 + 1.4)
        x += w + 8
    o.append(txt(X0, 188, "Removed: filler words and retracted words.  Replaced: numbers, misheard terms, punctuation.  Everything else: word for word.",
                 size=11, color=MU))
    o.append(txt(X0, 206, "Invented example.", size=11, color=SOFT, extra=' font-style="italic"'))
    width = max(960, int(x + 16), int(max(end) + 24))
    body = "\n  ".join(o)
    svg = f'''<svg viewBox="0 0 {width} 224" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="dictation-cleanup-title dictation-cleanup-desc">
  <title id="dictation-cleanup-title">A dictation before and after cleanup</title>
  <desc id="dictation-cleanup-desc">An invented German dictation: a filler word and a self-correction are removed, a number, a misheard technical term and punctuation are fixed, every other word stays.</desc>
  <rect width="{width}" height="224" fill="{P}"/>
  {body}
</svg>
'''
    with open(OUT, "w") as f:
        f.write(svg)
    print(f"{os.path.normpath(OUT)} written, {width} x 224")


if __name__ == "__main__":
    main()
