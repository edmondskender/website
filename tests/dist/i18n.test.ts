import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const DIST = 'dist';
const SITE = 'https://edmondskender.de';
const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  );
const htmlFiles = walk(DIST).filter((file) => file.endsWith('.html'));
const read = (file: string) => readFileSync(file, 'utf8');
const attr = (html: string, expression: RegExp) => html.match(expression)?.[1];

describe('localized dist output', () => {
  it('emits the German home, 404 and the same eight project routes as English', () => {
    expect(existsSync(join(DIST, 'de/index.html'))).toBe(true);
    expect(existsSync(join(DIST, 'de/404/index.html'))).toBe(true);
    const projects = (locale: string) =>
      readdirSync(join(DIST, locale, 'work'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && existsSync(join(DIST, locale, 'work', entry.name, 'index.html')))
        .map((entry) => entry.name)
        .sort();
    expect(projects('de')).toHaveLength(8);
    expect(projects('de')).toEqual(projects('.'));
  });

  it('sets language, canonical and reciprocal alternate links on every indexable page', () => {
    for (const file of htmlFiles) {
      const rel = relative(DIST, file);
      const html = read(file);
      const is404 = rel === '404.html' || rel === 'de/404/index.html';
      const isGerman = rel === 'de/404/index.html' || rel.startsWith('de/');
      expect(attr(html, /<html[^>]*lang="([^"]+)"/), rel).toBe(isGerman ? 'de' : 'en');
      if (is404) {
        expect(html, rel).toContain('name="robots" content="noindex"');
        expect(html, rel).not.toContain('rel="canonical"');
        expect(html, rel).not.toContain('rel="alternate"');
        continue;
      }

      const path = `/${rel.replace(/index\.html$/, '')}`;
      const englishPath = path.replace(/^\/de(?=\/|$)/, '') || '/';
      const germanPath = englishPath === '/' ? '/de/' : `/de${englishPath}`;
      expect(attr(html, /<link[^>]*rel="canonical"[^>]*href="([^"]*)"/), rel).toBe(`${SITE}${path}`);
      const alternate = (locale: string) =>
        attr(html, new RegExp(`<link[^>]*rel="alternate"[^>]*hreflang="${locale}"[^>]*href="([^"]*)"`));
      expect(alternate('en'), rel).toBe(`${SITE}${englishPath}`);
      expect(alternate('de'), rel).toBe(`${SITE}${germanPath}`);
      expect(alternate('x-default'), rel).toBe(`${SITE}${englishPath}`);
    }
  });

  it('includes German pages and language alternatives in the sitemap but no 404', () => {
    const sitemaps = readdirSync(DIST).filter((file) => /^sitemap-.*\.xml$/.test(file));
    const xml = sitemaps.map((file) => read(join(DIST, file))).join('\n');
    expect(xml).toContain(`<loc>${SITE}/de/</loc>`);
    expect(xml).toContain(`<loc>${SITE}/de/work/bmw-anomaly-detection/</loc>`);
    expect(xml).toContain('hreflang="de-DE"');
    expect(xml).toContain(`href="${SITE}/de/work/bmw-anomaly-detection/"`);
    expect(xml).not.toContain(`${SITE}/404`);
    expect(xml).not.toContain(`${SITE}/de/404`);
  });

  it('keeps the English CV URL on German pages and emits no private reference path', () => {
    const home = read(join(DIST, 'de/index.html'));
    expect(home).toContain('CV (PDF, Englisch)');
    expect(home).toContain('href="/cv-edmond-skender.pdf"');
    const sitemaps = readdirSync(DIST).filter((file) => /^sitemap-.*\.xml$/.test(file)).map((file) => join(DIST, file));
    for (const file of [...htmlFiles, ...sitemaps]) expect(read(file), file).not.toContain('referenzen/');
  });
});
