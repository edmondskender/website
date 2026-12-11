import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { PROJECT_FILTERS } from './lib/projects';

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    org: z.string().optional(),
    period: z.string(),
    summary: z.string().max(160),
    tags: z.array(z.string()),
    filter: z.enum(PROJECT_FILTERS),
    metric: z.string().optional(),
    featured: z.boolean(),
    order: z.number(),
    draft: z.boolean().default(false),
    links: z.array(z.object({ label: z.string(), href: z.string() })).optional(),
  }),
});

export const collections = { projects };
