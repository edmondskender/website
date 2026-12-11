import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { site } from '../../src/data/site';
import { experience } from '../../src/data/experience';
import { cvProjects } from '../../src/data/cv';
import { toolSections } from '../../src/data/skills';

const OUT = `public${site.cvPath}`;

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

  it('shows city, e-mail, website, GitHub and LinkedIn in the header, with working links', () => {
    const cv = inspect(OUT);
    const header = cv.pages[0].split('\n').slice(0, 4).join(' ');
    for (const s of ['Regensburg', site.email, 'GitHub', 'LinkedIn']) expect(header).toContain(s);
    expect(cv.links).toContain(site.links.github);
    expect(cv.links).toContain(site.links.linkedin);
    expect(cv.links).toContain(`mailto:${site.email}`);
  });

  it('agrees with the website on every experience entry', () => {
    const text = inspect(OUT).pages.join('\n');
    for (const e of experience) {
      expect(text, e.role).toContain(e.role);
      expect(text, e.role).toContain(e.period);
    }
  });

  it('lists the CV projects under their website titles, and every tool from the skills graph', () => {
    const text = inspect(OUT).pages.join('\n').replace(/\s+/g, ' ');
    for (const { id } of cvProjects) {
      const title = readFileSync(`src/content/projects/${id}.md`, 'utf8').match(/^title: (.+)$/m)![1];
      expect(text, id).toContain(title);
    }
    for (const t of toolSections.flatMap((s) => s.groups.flatMap((g) => g.tools))) expect(text, t.name).toContain(t.name);
  });

  it('is up to date with scripts/build_cv.py', () => {
    const tmp = join(mkdtempSync(join(tmpdir(), 'cv-')), 'cv.pdf');
    execFileSync('.venv/bin/python', ['-I', 'scripts/build_cv.py', tmp]);
    expect(inspect(OUT).pages).toEqual(inspect(tmp).pages);
  });

  it('builds a German version with the same periods', () => {
    const tmp = join(mkdtempSync(join(tmpdir(), 'cv-')), 'cv-de.pdf');
    execFileSync('.venv/bin/python', ['-I', 'scripts/build_cv.py', tmp, '--lang', 'de']);
    const cv = inspect(tmp);
    const text = cv.pages.join('\n');
    expect(text).toContain('Berufserfahrung');
    for (const e of experience) expect(text, e.period).toContain(e.period.replace(/^(\S+) – present$/, 'seit $1'));
    for (const re of privatePatterns()) expect(text, String(re)).not.toMatch(re);
  });
});
