import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const major = (v: string) => Number(v.replace(/^[^\d]*/, '').split('.')[0]);

describe('netlify.toml', () => {
  it('pins a Node version that satisfies the installed Astro', () => {
    const toml = readFileSync('netlify.toml', 'utf8');
    const pinned = toml.match(/NODE_VERSION\s*=\s*"([^"]+)"/)?.[1];
    expect(pinned, 'NODE_VERSION in [build.environment]').toBeDefined();
    const astro = JSON.parse(readFileSync('node_modules/astro/package.json', 'utf8'));
    const required = major(astro.engines.node); // ">=22.23.4" → 22
    // A bare major ("24") makes Netlify use that line's latest release.
    expect(pinned).toMatch(/^\d+$/);
    expect(major(pinned!)).toBeGreaterThan(required);
  });

  it('serves the German 404 only for unresolved German paths', () => {
    const toml = readFileSync('netlify.toml', 'utf8');
    const rule = toml.match(/\[\[redirects\]\][\s\S]*?from\s*=\s*"\/de\/\*"[\s\S]*?to\s*=\s*"\/de\/404\/index\.html"[\s\S]*?status\s*=\s*404/);
    expect(rule).not.toBeNull();
  });

  it('caches the hashed build assets in /_astro/ for good', () => {
    const toml = readFileSync('netlify.toml', 'utf8');
    const block = toml.match(/for\s*=\s*"\/_astro\/\*"[\s\S]*?Cache-Control\s*=\s*"([^"]+)"/)?.[1];
    expect(block, 'a [[headers]] rule for /_astro/*').toBeDefined();
    expect(block).toMatch(/immutable/);
    expect(block).toMatch(/max-age=31536000/);
  });

  it('names the chat API, so the published site has the chat', () => {
    const toml = readFileSync('netlify.toml', 'utf8');
    const environment = toml.match(/\[build\.environment\]([\s\S]*?)\n\[/)?.[1];
    expect(environment).toMatch(/^\s*CHAT_API_URL = "https:\/\/[\w.-]+\.run\.app"$/m);
  });

  it('protects every page with security headers', () => {
    const toml = readFileSync('netlify.toml', 'utf8');
    const block = toml.match(/for\s*=\s*"\/\*"\s*\[headers\.values\]([\s\S]*?)(?:\n\s*\n|\n\[|$)/)?.[1];
    expect(block, 'a [[headers]] rule for /*').toBeDefined();
    expect(block).toContain(`Content-Security-Policy = "frame-ancestors 'none'"`);
    expect(block).toContain('X-Content-Type-Options = "nosniff"');
    expect(block).toContain('Referrer-Policy = "strict-origin-when-cross-origin"');
  });
});

describe('repository', () => {
  it('tracks every test file (no ignore rule shadows a test directory)', () => {
    const tracked = execFileSync('git', ['ls-files', 'tests'], { encoding: 'utf8' }).split('\n');
    const onDisk = readdirSync('tests', { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile() && /\.(test|spec)\.ts$/.test(e.name))
      .map((e) => relative('.', join(e.parentPath, e.name)));
    expect(onDisk).toContain('tests/dist/dist.test.ts');
    for (const f of onDisk) expect(tracked, `${f} is not tracked by git`).toContain(f);
  });
});
