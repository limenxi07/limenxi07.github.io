import { glob } from 'astro/loaders';
import { defineCollection } from 'astro:content';
import { aboutSchema, entrySchema, homeSchema } from './lib/entry-schema';

export const collections = {
  entries: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/entries' }),
    schema: ({ image }) => entrySchema(image),
  }),
  home: defineCollection({
    loader: glob({ pattern: 'home.md', base: './src/content' }),
    schema: homeSchema,
  }),
  about: defineCollection({
    loader: glob({ pattern: 'about.md', base: './src/content' }),
    schema: aboutSchema,
  }),
};
