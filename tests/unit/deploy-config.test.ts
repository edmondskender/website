import { readFileSync } from 'node:fs';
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
});
