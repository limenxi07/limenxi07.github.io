import { getCollection, getEntry } from 'astro:content';
import { findPlaceholder } from './entry-schema';

/** Stops the build if a file still has drafting notes in it. */
function rejectNotes(file: string, content: string) {
  const note = findPlaceholder(content);
  if (note) throw new Error(`src/content/${file}.md still contains "${note}"`);
}

export async function loadHome() {
  const { data } = (await getEntry('home', 'home'))!;
  rejectNotes('home', JSON.stringify(data));
  return data;
}

export async function loadAbout() {
  const about = (await getEntry('about', 'about'))!;
  rejectNotes('about', JSON.stringify(about.data) + (about.body ?? ''));
  return about;
}

export async function loadEntries() {
  const entries = await getCollection('entries');
  for (const { id, data, body } of entries) {
    rejectNotes(`entries/${id}`, JSON.stringify(data) + (body ?? ''));
  }
  const provisional = entries.filter((entry) => entry.data.datesConfirmed === false).map((entry) => entry.id);
  if (provisional.length) console.warn(`Dates to confirm: ${provisional.join(', ')}`);
  return entries;
}
