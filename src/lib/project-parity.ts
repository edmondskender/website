import type { ProjectEntry } from './projects';

const STRUCTURAL_KEYS = ['filter', 'featured', 'order', 'draft'] as const;

/** Finds missing translations and changes that would alter publication or ordering. */
export function projectParityErrors(english: ProjectEntry[], german: ProjectEntry[]): string[] {
  const errors: string[] = [];
  const germanById = new Map(german.map((entry) => [entry.id, entry]));
  const englishIds = new Set(english.map((entry) => entry.id));

  for (const source of english) {
    const translated = germanById.get(source.id);
    if (!translated) {
      errors.push(`${source.id}: missing German translation`);
      continue;
    }
    const changed = STRUCTURAL_KEYS.filter((key) => source.data[key] !== translated.data[key]);
    if (changed.length) errors.push(`${source.id}: mismatched ${changed.join(', ')}`);
  }
  for (const translated of german) {
    if (!englishIds.has(translated.id)) errors.push(`${translated.id}: no English source`);
  }
  return errors;
}
