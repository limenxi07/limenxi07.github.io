import { expect, test } from 'vitest';
import { entrySchema, findPlaceholder } from './entry-schema';

const valid = { title: 'Purrsuit', organisation: 'NUS Orbital', branch: 'projects', start: '2026-05', end: '2026-08' };
const problems = (data: object) =>
  entrySchema.safeParse(data).error?.issues.map((issue) => issue.path.join('.') || issue.message) ?? [];

test('a complete entry is accepted', () => {
  expect(problems(valid)).toEqual([]);
});

test('missing or invalid fields are reported by name', () => {
  expect(problems({ ...valid, title: undefined })).toEqual(['title']);
  expect(problems({ ...valid, branch: 'hobby' })).toEqual(['branch']);
  expect(problems({ ...valid, start: '2025-13' })).toEqual(['start']);
  expect(problems({ ...valid, end: '2026-04' })).toEqual(['end']);
});

test('a misspelt field is rejected', () => {
  expect(problems({ ...valid, sumary: 'Oops' })).toHaveLength(1);
});

test('a featured entry needs a role and a summary', () => {
  expect(problems({ ...valid, featured: 1 }).sort()).toEqual(['role', 'summary']);
});

test('a summary is at most 40 words', () => {
  expect(problems({ ...valid, summary: 'word '.repeat(40) })).toEqual([]);
  expect(problems({ ...valid, summary: 'word '.repeat(41) })).toEqual(['summary']);
});

test('leftover notes are found', () => {
  expect(findPlaceholder('**To check:** dates')).toBe('To check:');
  expect(findPlaceholder('see [add dates]')).toBe('[add');
  expect(findPlaceholder('[link: GitHub]')).toBe('[link');
  expect(findPlaceholder('A [normal link](https://example.com)')).toBeUndefined();
});
