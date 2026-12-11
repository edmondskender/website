/**
 * One-off generator for public/og.png (1200×630), the social preview image.
 * Renders a small HTML page with the site's fonts, colours and the hero's
 * point cloud (same seed), and screenshots it with Playwright's Chromium.
 *
 *   node scripts/og-image.ts
 */
import { chromium } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { CLOUD, generateClusters } from '../src/lib/cloud.ts';
import { site } from '../src/data/site.ts';
import { featuredProjects, projectFilters, type ProjectEntry } from '../src/lib/projects.ts';

const W = 1200;
const H = 630;
// Inlined as data URLs: a page set via setContent may not load file:// fonts.
const font = (pkg: string, file: string) =>
  `data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/${pkg}/files/${file}`).toString('base64')}`;

// One cluster per featured topic, as in the hero. The few frontmatter fields
// needed are read with plain regexes, so this script needs no YAML parser.
const DIR = 'src/content/projects';
const field = (src: string, key: string) => src.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'))?.[1].trim();
const entries = readdirSync(DIR)
  .filter((f) => f.endsWith('.md'))
  .map((f) => {
    const src = readFileSync(`${DIR}/${f}`, 'utf8').split(/^---$/m)[1];
    return {
      data: {
        filter: field(src, 'filter'),
        featured: field(src, 'featured') === 'true',
        draft: field(src, 'draft') === 'true',
        order: Number(field(src, 'order') ?? 99),
      },
    } as unknown as ProjectEntry;
  });
const topics = projectFilters(featuredProjects(entries)).length;
const points = generateClusters(CLOUD.seed, topics, CLOUD.perCluster);
const box = { x: 700, y: 95, size: 440 };
const toBox = (v: number) => (CLOUD.pad + v * (1 - 2 * CLOUD.pad)) * box.size;
const circles = points
  .map(
    (p) =>
      `<circle cx="${(box.x + toBox(p.x)).toFixed(1)}" cy="${(box.y + toBox(p.y)).toFixed(1)}" r="2.6" />`,
  )
  .join('');

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Geist Sans'; font-weight: 400; src: url('${font('geist-sans', 'geist-sans-latin-400-normal.woff2')}'); }
@font-face { font-family: 'Geist Sans'; font-weight: 600; src: url('${font('geist-sans', 'geist-sans-latin-600-normal.woff2')}'); }
@font-face { font-family: 'Geist Mono'; font-weight: 400; src: url('${font('geist-mono', 'geist-mono-latin-400-normal.woff2')}'); }
html, body { margin: 0; width: ${W}px; height: ${H}px; background: #0a0b0d; overflow: hidden; }
body { position: relative; font-family: 'Geist Sans', sans-serif; color: #e8eaed; }
svg { position: absolute; inset: 0; }
circle { fill: #6cc4b6; opacity: 0.75; }
.text { position: absolute; left: 80px; top: 0; bottom: 0; width: 640px;
        display: flex; flex-direction: column; justify-content: center; }
.mono { font-family: 'Geist Mono', monospace; font-size: 26px; color: #6cc4b6; margin: 0 0 40px; }
h1 { font-size: 76px; font-weight: 600; letter-spacing: -0.02em; line-height: 1.05; margin: 0 0 20px; }
.role { font-size: 34px; margin: 0 0 14px; }
.loc { font-size: 26px; color: #9aa1ab; margin: 0; }
.url { position: absolute; left: 80px; bottom: 56px; font-family: 'Geist Mono', monospace;
       font-size: 22px; color: #9aa1ab; }
</style></head><body>
<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${circles}</svg>
<div class="text">
  <p class="mono">ES_</p>
  <h1>${site.name}</h1>
  <p class="role">${site.role.replace('&', '&amp;')}</p>
  <p class="loc">${site.location}</p>
</div>
<div class="url">edmondskender.netlify.app</div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').length);
if (loaded < 3) throw new Error(`only ${loaded} of 3 fonts loaded`);
await page.screenshot({ path: 'public/og.png', type: 'png' });
await browser.close();
console.log('wrote public/og.png');
