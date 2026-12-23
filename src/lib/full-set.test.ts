import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { layoutTimeline, type Branch } from './layout';

const dir = 'src/content/entries';
const entries = readdirSync(dir).map((file) => {
  const text = readFileSync(`${dir}/${file}`, 'utf8');
  const field = (name: string) => text.match(new RegExp(`^${name}: (.+)$`, 'm'))?.[1];
  return { id: file, title: field('title')!, branch: field('branch') as Branch, start: field('start')!, end: field('end') };
});

test('the real entries never share a lane at the same row, and need at most 7 lanes', () => {
  const { rows, lanes } = layoutTimeline(entries, '2026-12');
  for (let row = 0; row < rows.length; row++) {
    const positions = lanes.filter((l) => l.top <= row && row <= l.bottom).map((l) => l.position);
    expect(new Set(positions).size).toBe(positions.length);
  }
  expect(Math.max(...lanes.map((l) => l.position))).toBeLessThanOrEqual(7);
});
