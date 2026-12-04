import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const stories = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/stories' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      genre: z.string(),
      cover: image(),
      parts: z.number(),
      publishedAt: z.coerce.date(),
    }),
});

const parts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/parts' }),
  schema: z.object({
    story: z.string(),
    part: z.number(),
    title: z.string(),
    words: z.number(),
  }),
});

export const collections = { stories, parts };
