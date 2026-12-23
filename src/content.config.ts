import { glob } from 'astro/loaders';
import { defineCollection } from 'astro:content';
import { entrySchema } from './lib/entry-schema';

export const collections = {
  entries: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/entries' }),
    schema: entrySchema,
  }),
};
