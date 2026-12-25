import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const pages = (readdirSync('dist', { recursive: true }) as string[]).filter((file) => file.endsWith('.html'));

describe('chat in a build without CHAT_API_URL', () => {
  it('is on no page, so nobody meets a chat that cannot answer', () => {
    expect(pages.length).toBeGreaterThan(10);
    for (const page of pages) expect(readFileSync(join('dist', page), 'utf8'), page).not.toMatch(/chat/i);
  });

  it('still has a privacy page in both languages, without a word about the chat', () => {
    expect(pages).toContain(join('privacy', 'index.html'));
    expect(pages).toContain(join('de', 'privacy', 'index.html'));
  });
});
