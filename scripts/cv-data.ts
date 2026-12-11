/**
 * Prints everything the CV needs as JSON, read from the website's own data:
 * src/data/{site,experience,skills,cv}.ts and the project files. Called by
 * scripts/build_cv.py, so the CV and the site share one source.
 *
 *   node scripts/cv-data.ts
 */
import { readFileSync } from 'node:fs';
import { site } from '../src/data/site.ts';
import { experience } from '../src/data/experience.ts';
import { toolSections, spokenLanguages } from '../src/data/skills.ts';
import { cvProjects } from '../src/data/cv.ts';

// Flat, single-line frontmatter fields only, so no YAML parser is needed.
const field = (src: string, key: string) => {
  const raw = src.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'))?.[1].trim();
  return raw?.replace(/^'(.*)'$/, '$1').replace(/^"(.*)"$/, '$1').replace(/''/g, "'");
};

const projects = cvProjects.map((p) => {
  const src = readFileSync(`src/content/projects/${p.id}.md`, 'utf8').split(/^---$/m)[1];
  if (field(src, 'draft') === 'true') throw new Error(`${p.id} is a draft; take it off the CV first`);
  return {
    ...p,
    title: field(src, 'title'),
    org: field(src, 'org'),
    period: field(src, 'period'),
    summary: field(src, 'summary'),
  };
});

const skills = toolSections.flatMap((s) =>
  s.groups.map((g) => ({
    en: g.name ?? s.name,
    de: g.name ? g.de : s.de,
    tools: g.tools.map((t) => t.name).join(', '),
  })),
);

console.log(JSON.stringify({ site, experience, projects, skills, spokenLanguages }, null, 2));
