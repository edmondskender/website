export const PROJECT_FILTERS = [
  'computer vision',
  'nlp',
  'time series',
  'ml theory',
  'software',
] as const;

export type ProjectFilter = (typeof PROJECT_FILTERS)[number];

export interface ProjectData {
  title: string;
  org?: string;
  period: string;
  summary: string;
  tags: string[];
  filter: ProjectFilter;
  metric?: string;
  featured: boolean;
  order: number;
  draft: boolean;
  links?: { label: string; href: string }[];
}

export interface ProjectEntry {
  id: string;
  data: ProjectData;
}

const byOrder = <T extends ProjectEntry>(a: T, b: T) => a.data.order - b.data.order;

export function visibleProjects<T extends ProjectEntry>(all: T[]): T[] {
  return all.filter((p) => !p.data.draft);
}

export function featuredProjects<T extends ProjectEntry>(all: T[]): T[] {
  return visibleProjects(all)
    .filter((p) => p.data.featured)
    .sort(byOrder);
}

export function moreProjects<T extends ProjectEntry>(all: T[]): T[] {
  return visibleProjects(all)
    .filter((p) => !p.data.featured)
    .sort(byOrder);
}

export function projectFilters(projects: ProjectEntry[]): ProjectFilter[] {
  const seen: ProjectFilter[] = [];
  for (const p of projects) {
    if (!seen.includes(p.data.filter)) seen.push(p.data.filter);
  }
  return seen;
}

export function matchesFilter(project: { data: { filter: string } }, active: string): boolean {
  return active === 'all' || project.data.filter === active;
}

const WIDE_CARDS = 3;

/**
 * Card layout in the two-column grid: the first three cards span the full width,
 * the rest pair up; if one would be left alone in the last row, it spans too.
 */
export function isWideCard(index: number, total: number): boolean {
  if (index < WIDE_CARDS) return true;
  return index === total - 1 && (total - WIDE_CARDS) % 2 === 1;
}
