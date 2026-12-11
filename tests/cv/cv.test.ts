import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { site } from '../../src/data/site';

const OUT = `public${site.cvPath}`;
const SRC = 'referenzen/cv_edmond_skender.pdf';

/** Regexes from the git-ignored .private-patterns (required: the check is meaningless without it). */
const privatePatterns = () =>
  readFileSync('.private-patterns', 'utf8')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .map((l) => new RegExp(l));

/** Text, link targets and metadata of a PDF, read with PyMuPDF from .venv. */
const inspect = (path: string) =>
  JSON.parse(
    execFileSync('.venv/bin/python', [
      '-I',
      '-c',
      `import sys, json, pymupdf
d = pymupdf.open(sys.argv[1])
print(json.dumps({
  "pages": [p.get_text(sort=True) for p in d],
  "links": [l.get("uri") for p in d for l in p.get_links() if l.get("uri")],
  "meta": json.dumps(d.metadata) + (d.xref_xml_metadata() and d.xref_object(d.xref_xml_metadata()) or ""),
}))`,
      path,
    ]).toString(),
  ) as { pages: string[]; links: string[]; meta: string };

describe('public CV', () => {
  it('exists where the site links to it', () => {
    expect(existsSync(OUT)).toBe(true);
  });

  it('contains no private data in text, links or metadata', () => {
    const cv = inspect(OUT);
    const everything = [...cv.pages, ...cv.links, cv.meta].join('\n');
    expect(privatePatterns().length).toBeGreaterThan(0);
    for (const re of privatePatterns()) expect(everything, String(re)).not.toMatch(re);
  });

  it('shows city, e-mail, GitHub and LinkedIn in the header, with working links', () => {
    const cv = inspect(OUT);
    // The "@" is set in a fallback font; PyMuPDF's extractor reads the font
    // switch as a gap. pdftotext and the mailto link have it exact.
    const header = cv.pages[0].split('\n').slice(0, 3).join(' ').replace(/\s+@/, '@');
    for (const s of ['Regensburg', site.email, 'GitHub', 'LinkedIn']) expect(header).toContain(s);
    expect(cv.links).toContain(site.links.github);
    expect(cv.links).toContain(site.links.linkedin);
    expect(cv.links).toContain(`mailto:${site.email}`);
  });

  it.skipIf(!existsSync(SRC))('keeps everything below the header unchanged', () => {
    const src = inspect(SRC);
    const cv = inspect(OUT);
    expect(cv.pages.length).toBe(src.pages.length);
    const body = (page: string) => page.slice(page.indexOf('Experience'));
    expect(body(cv.pages[0])).toEqual(body(src.pages[0]));
    expect(cv.pages.slice(1)).toEqual(src.pages.slice(1));
  });
});
