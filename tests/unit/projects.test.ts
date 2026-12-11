import { describe, expect, it } from 'vitest';
import {
  isWideCard,
  featuredProjects,
  matchesFilter,
  moreProjects,
  projectFilters,
  visibleProjects,
  type ProjectEntry,
} from '../../src/lib/projects';

function entry(id: string, data: Partial<ProjectEntry['data']>): ProjectEntry {
  return {
    id,
    data: {
      title: id,
      period: '2025',
      summary: 'summary',
      tags: [],
      filter: 'software',
      featured: false,
      order: 99,
      draft: false,
      ...data,
    },
  };
}

const fixture: ProjectEntry[] = [
  entry('draft-nlp', { featured: true, order: 0, draft: true, filter: 'nlp' }),
  entry('second', { featured: true, order: 2, filter: 'computer vision' }),
  entry('first', { featured: true, order: 1, filter: 'time series' }),
  entry('extra', { featured: false, order: 1, filter: 'computer vision' }),
];

describe('visibleProjects', () => {
  it('drops drafts', () => {
    expect(visibleProjects(fixture).map((p) => p.id)).not.toContain('draft-nlp');
  });
});

describe('featuredProjects', () => {
  it('returns featured, non-draft projects sorted by order', () => {
    expect(featuredProjects(fixture).map((p) => p.id)).toEqual(['first', 'second']);
  });
});

describe('moreProjects', () => {
  it('returns only visible non-featured projects', () => {
    expect(moreProjects(fixture).map((p) => p.id)).toEqual(['extra']);
  });
});

describe('projectFilters', () => {
  it('lists unique filters in first-seen order', () => {
    const filters = projectFilters(featuredProjects(fixture).concat(moreProjects(fixture)));
    expect(filters).toEqual(['time series', 'computer vision']);
  });

  it('excludes a filter only a draft uses', () => {
    expect(projectFilters(visibleProjects(fixture))).not.toContain('nlp');
  });
});

describe('matchesFilter', () => {
  const p = fixture[1];
  it('matches everything for "all"', () => {
    expect(matchesFilter(p, 'all')).toBe(true);
  });
  it('matches its own filter', () => {
    expect(matchesFilter(p, 'computer vision')).toBe(true);
  });
  it('does not match another filter', () => {
    expect(matchesFilter(p, 'nlp')).toBe(false);
  });
});

describe('isWideCard', () => {
  const layout = (total: number) => Array.from({ length: total }, (_, i) => isWideCard(i, total));

  it('makes the first two cards full width', () => {
    expect(layout(4)).toEqual([true, true, false, false]);
  });

  it('never leaves a half-width card alone in the last row', () => {
    expect(layout(5)).toEqual([true, true, false, false, true]);
    expect(layout(3)).toEqual([true, true, true]);
    expect(layout(6)).toEqual([true, true, false, false, false, false]);
    expect(layout(7)).toEqual([true, true, false, false, false, false, true]);
  });

  it('handles one or two cards', () => {
    expect(layout(1)).toEqual([true]);
    expect(layout(2)).toEqual([true, true]);
  });
});
