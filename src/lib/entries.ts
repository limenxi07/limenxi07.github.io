import { getCollection } from 'astro:content';
import { findPlaceholder } from './entry-schema';

/** Loads every entry, and stops the build if one still has drafting notes in it. */
export async function loadEntries() {
  const entries = await getCollection('entries');
  for (const { id, data, body } of entries) {
    const note = findPlaceholder(JSON.stringify(data) + (body ?? ''));
    if (note) throw new Error(`src/content/entries/${id}.md still contains "${note}"`);
  }
  const provisional = entries.filter((entry) => entry.data.datesConfirmed === false).map((entry) => entry.id);
  if (provisional.length) console.warn(`Dates to confirm: ${provisional.join(', ')}`);
  return entries;
}
