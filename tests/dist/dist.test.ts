import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { site } from '../../src/data/site';

const DIST = 'dist';
const SITE_URL = 'https://edmondskender.de';

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );

const all = walk(DIST);
const htmlFiles = all.filter((f) => f.endsWith('.html'));
const sitemaps = all.filter((f) => /^sitemap-.*\.xml$/.test(relative(DIST, f)));
const checked = [...htmlFiles, ...sitemaps];
const read = (f: string) => readFileSync(f, 'utf8');

/** Regexes from the git-ignored .private-patterns (required: the check is meaningless without it). */
const privatePatterns = () =>
  readFileSync('.private-patterns', 'utf8')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .map((l) => new RegExp(l));

/** Hashed build asset names are random; a year-like digit run in a hash is not private data. */
const withoutAssetNames = (s: string) => s.replace(/\/_astro\/[^"'\s)>]+/g, '/_astro/…');

const attr = (html: string, re: RegExp) => html.match(re)?.[1];
const meta = (html: string, key: 'name' | 'property', value: string) =>
  attr(html, new RegExp(`<meta[^>]*${key}="${value}"[^>]*content="([^"]*)"`)) ??
  attr(html, new RegExp(`<meta[^>]*content="([^"]*)"[^>]*${key}="${value}"`));

describe('dist output', () => {
  it('has pages and a sitemap to check', () => {
    expect(htmlFiles.length).toBeGreaterThan(2);
    expect(sitemaps.length).toBeGreaterThan(0);
  });

  it('contains no private data', () => {
    const patterns = privatePatterns();
    expect(patterns.length).toBeGreaterThan(0);
    for (const f of checked) {
      const text = withoutAssetNames(read(f));
      for (const re of patterns) expect(re.test(text), `${f} matches a private pattern`).toBe(false);
    }
  });

  it('contains nothing from the old site and no Google Fonts requests', () => {
    for (const f of checked) {
      const text = read(f);
      expect(text, f).not.toContain('Kostenlos');
      expect(text, f).not.toContain('fonts.googleapis');
    }
  });

  it('publishes the Witt project and drops the removed food-waste concept', () => {
    expect(existsSync(join(DIST, 'work/witt-email-topic-modeling/index.html'))).toBe(true);
    for (const f of checked) expect(read(f), f).not.toContain('Food-Waste');
  });

  it('home page has contact links, availability and the CV link', () => {
    const home = read(join(DIST, 'index.html'));
    expect(home).toContain(`mailto:${site.email}`);
    expect(home).toContain(site.links.linkedin);
    expect(home).toContain(site.availability);
    expect(home).toContain('href="/cv-edmond-skender.pdf"');
  });

  it('every internal link resolves to a file', () => {
    const broken: string[] = [];
    for (const f of htmlFiles) {
      for (const [, href] of read(f).matchAll(/href="(\/[^"]*)"/g)) {
        const path = decodeURI(href.split('#')[0].split('?')[0]);
        const target = join(DIST, path);
        const ok =
          existsSync(join(target, 'index.html')) ||
          (existsSync(target) && !path.endsWith('/')) ||
          existsSync(`${target}.html`);
        if (!ok) broken.push(`${relative(DIST, f)} → ${href}`);
      }
    }
    expect(broken).toEqual([]);
  });

  it('links to pages in their canonical form with a trailing slash (no redirect)', () => {
    const offending: string[] = [];
    for (const f of htmlFiles) {
      for (const [, href] of read(f).matchAll(/href="(\/[^"#?]*)/g)) {
        const last = href.split('/').pop() ?? '';
        if (href !== '/' && !href.endsWith('/') && !last.includes('.')) offending.push(`${relative(DIST, f)} → ${href}`);
      }
    }
    expect(offending).toEqual([]);
  });

  it('has a robots.txt that points to the sitemap index', () => {
    const robots = read(join(DIST, 'robots.txt'));
    expect(robots).toMatch(/^User-agent: \*$/m);
    expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap-index.xml`);
    expect(existsSync(join(DIST, 'sitemap-index.xml'))).toBe(true);
  });

  it('every page has a title and a description', () => {
    for (const f of htmlFiles) {
      const html = read(f);
      expect(attr(html, /<title>([^<]*)<\/title>/)?.trim(), f).toBeTruthy();
      expect(meta(html, 'name', 'description')?.trim(), f).toBeTruthy();
    }
  });

  it('every page has Open Graph meta with an absolute image URL and a theme colour', () => {
    for (const f of htmlFiles) {
      const html = read(f);
      expect(meta(html, 'property', 'og:title'), f).toBe(attr(html, /<title>([^<]*)<\/title>/));
      expect(meta(html, 'property', 'og:description'), f).toBe(meta(html, 'name', 'description'));
      expect(meta(html, 'property', 'og:image'), f).toBe(`${SITE_URL}/og.png`);
      expect(meta(html, 'property', 'og:image:width'), f).toBe('1200');
      expect(meta(html, 'property', 'og:image:height'), f).toBe('630');
      expect(meta(html, 'name', 'twitter:card'), f).toBe('summary_large_image');
      expect(meta(html, 'name', 'theme-color'), f).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('indexable pages have an absolute canonical URL; the 404 page is noindex', () => {
    for (const f of htmlFiles) {
      const html = read(f);
      const rel = relative(DIST, f);
      const canonical = attr(html, /<link[^>]*rel="canonical"[^>]*href="([^"]*)"/);
      if (rel === '404.html' || rel === 'de/404/index.html') {
        expect(canonical, f).toBeUndefined();
        expect(meta(html, 'name', 'robots'), f).toBe('noindex');
        continue;
      }
      const path = `/${rel.replace(/index\.html$/, '')}`;
      expect(canonical, f).toBe(`${SITE_URL}${path}`);
      expect(meta(html, 'property', 'og:url'), f).toBe(canonical);
    }
  });

  it('ships a 1200×630 PNG as the OG image', () => {
    const png = readFileSync(join(DIST, 'og.png'));
    expect(png.subarray(1, 4).toString()).toBe('PNG');
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(630);
  });
});
