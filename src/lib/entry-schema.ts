import { z } from 'astro/zod';
import type { SchemaContext } from 'astro:content';

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use a year and month, such as 2026-05');
const links = z.array(z.strictObject({ label: z.string(), url: z.url() }));

export const homeSchema = z.strictObject({ name: z.string().min(1), intro: z.string().min(1), links });

/** The page's text is the body of the file. */
export const aboutSchema = z.strictObject({ email: z.email() });

/** Astro passes in `image`, which checks that the file exists. */
export const entrySchema = (image: SchemaContext['image']) =>
  z
    .strictObject({
      title: z.string().min(1),
      organisation: z.string().min(1),
      branch: z.enum(['education', 'work', 'projects', 'community']),
      role: z.string().optional(),
      start: month,
      /** Leave out while ongoing. */
      end: month.optional(),
      /** Set to false for provisional dates. The build lists them as a reminder. */
      datesConfirmed: z.boolean().optional(),
      /** Sets the order on Home. */
      featured: z.number().int().min(1).max(4).optional(),
      summary: z
        .string()
        .refine((text) => text.trim().split(/\s+/).length <= 40, 'Use at most 40 words')
        .optional(),
      tools: z.array(z.string()).optional(),
      links: links.optional(),
      /** A file beside the entry, such as ./purrsuit.png. Shown on Home. */
      image: image().optional(),
      imageDescription: z.string().optional(),
    })
    .superRefine((entry, ctx) => {
      const problem = (field: string, message: string) => ctx.addIssue({ code: 'custom', path: [field], message });
      if (entry.end && entry.end < entry.start) problem('end', 'The end is before the start');
      if (entry.featured && !entry.role) problem('role', 'A featured entry needs a role');
      if (entry.featured && !entry.summary) problem('summary', 'A featured entry needs a summary');
      if (entry.image && !entry.imageDescription?.trim()) problem('imageDescription', 'An image needs a description');
    });

/** Returns the first leftover drafting note in the text, if there is one. */
export const findPlaceholder = (text: string) =>
  ['To check:', '[add', '[link'].find((note) => text.toLowerCase().includes(note.toLowerCase()));
