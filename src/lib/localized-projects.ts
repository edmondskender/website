import { getCollection } from 'astro:content';
import type { Locale } from '../i18n/locales';
import type { ProjectEntry } from './projects';

export async function getLocalizedProjects(locale: Locale): Promise<ProjectEntry[]> {
  return locale === 'de' ? await getCollection('projectsDe') : await getCollection('projects');
}
