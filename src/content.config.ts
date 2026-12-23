import { glob } from 'astro/loaders';
import { defineCollection } from 'astro:content';
import { entrySchema, homeSchema } from './lib/entry-schema';

export const collections = {
  entries: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/entries' }),
    schema: ({ image }) => entrySchema(image),
  }),
  home: defineCollection({
    loader: glob({ pattern: 'home.md', base: './src/content' }),
    schema: homeSchema,
  }),
};
