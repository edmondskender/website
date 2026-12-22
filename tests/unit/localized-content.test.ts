import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { experience } from '../../src/data/experience';
import { quotes } from '../../src/data/quotes';
import { site } from '../../src/data/site';
import { extraTargets, projectLabels, projectLabelsDe } from '../../src/data/skills';
import { projectParityErrors } from '../../src/lib/project-parity';
import type { ProjectEntry } from '../../src/lib/projects';

function entry(id: string, data: Partial<ProjectEntry['data']> = {}): ProjectEntry {
  return {
    id,
    data: {
      title: id,
      period: '2025',
      summary: 'summary',
      tags: [],
      filter: 'software',
      featured: false,
      order: 1,
      draft: false,
      ...data,
    },
  };
}

describe('projectParityErrors', () => {
  it('accepts structurally identical English and German collections', () => {
    const english = [entry('a'), entry('b', { featured: true, filter: 'nlp', order: 2 })];
    expect(projectParityErrors(english, english.map((item) => ({ ...item, data: { ...item.data } })))).toEqual([]);
  });

  it('reports missing and extra translations by ID', () => {
    const errors = projectParityErrors([entry('missing-de')], [entry('extra-de')]);
    expect(errors).toHaveLength(2);
    expect(errors.join('\n')).toContain('missing-de');
    expect(errors.join('\n')).toContain('extra-de');
  });

  it.each([
    ['filter', { filter: 'nlp' }],
    ['featured', { featured: true }],
    ['order', { order: 2 }],
    ['draft', { draft: true }],
  ] as const)('reports a structural mismatch in %s', (field, change) => {
    const errors = projectParityErrors([entry('same-id')], [entry('same-id', change)]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('same-id');
    expect(errors[0]).toContain(field);
  });
});

describe('actual localized project files', () => {
  const englishDir = 'src/content/projects';
  const germanDir = 'src/content/projects-de';
  const ids = (dir: string) => readdirSync(dir).filter((file) => file.endsWith('.md')).sort();
  const field = (id: string, dir: string, key: string) => {
    const source = readFileSync(join(dir, id), 'utf8').split(/^---$/m)[1];
    const value = source.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'))?.[1].trim();
    return key === 'draft' ? (value ?? 'false') : value;
  };

  it('has one German Markdown file per English project', () => {
    expect(ids(englishDir)).toHaveLength(11);
    expect(ids(germanDir)).toEqual(ids(englishDir));
  });

  it.each(['filter', 'featured', 'order', 'draft'])('keeps %s identical in every file pair', (key) => {
    for (const id of ids(englishDir)) {
      expect(field(id, germanDir, key), `${id}: ${key}`).toBe(field(id, englishDir, key));
    }
  });
});

describe('localized website data', () => {
  it('has German website text for every experience entry', () => {
    for (const item of experience) {
      expect(item.de.role, item.role).toBeTruthy();
      expect(item.de.org, item.role).toBeTruthy();
      expect('text' in item.de, item.role).toBe(true);
    }
  });

  it('has a complete German rendering for every quote', () => {
    for (const quote of quotes) {
      expect(quote.de.text).toBeTruthy();
      expect(quote.de.source).toBeTruthy();
      expect(quote.de.role).toBeTruthy();
    }
  });

  it('has German labels for extra skills targets and projects', () => {
    for (const target of extraTargets) {
      expect(target.de.label).toBeTruthy();
      expect(target.de.title).toBeTruthy();
    }
    expect(Object.keys(projectLabelsDe).sort()).toEqual(Object.keys(projectLabels).sort());
  });

  it('has a German availability statement without changing the English one', () => {
    expect(site.availabilityDe).toContain('Werkstudentenstellen');
    expect(site.availability).toContain('working student roles');
  });
});
