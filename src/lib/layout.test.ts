import { expect, test } from 'vitest';
import { layoutTimeline, type TimelineEntry } from './layout';

const entry = (id: string, start: string, end?: string, branch: TimelineEntry['branch'] = 'work') =>
  ({ id, title: id, start, end, branch });

const order = (entries: TimelineEntry[], now: string) =>
  layoutTimeline(entries, now).rows.map((row) => (row.kind === 'now' ? 'NOW' : row.entry.id));

test('rows run newest first, ties by end month, then title, with ongoing entries counted as latest', () => {
  const entries = [
    entry('old', '2025-01', '2025-05'),
    entry('b', '2026-01', '2026-02'),
    entry('a', '2026-01', '2026-02'),
    entry('short', '2026-01', '2026-01'),
    entry('ongoing', '2026-01'),
  ];
  expect(order(entries, '2026-06')).toEqual(['NOW', 'ongoing', 'a', 'b', 'short', 'old']);
});

test('Now is the top row, and entries that have not started are left out', () => {
  const entries = [entry('future', '2027-03', '2027-08'), entry('current', '2026-12', '2027-03')];
  expect(order(entries, '2026-12')).toEqual(['NOW', 'current']);
  expect(order(entries, '2027-03')).toEqual(['NOW', 'future', 'current']);
});

test('a year label appears on the first row of each year', () => {
  const entries = [entry('c', '2026-05'), entry('b', '2026-01'), entry('a', '2025-03', '2025-04')];
  const years = layoutTimeline(entries, '2026-06').rows.map((row) => (row.kind === 'entry' ? row.year : null));
  expect(years).toEqual([null, '2026', undefined, '2025']);
});

// Row numbers count from the top, and include the Now row.
const lanes = (entries: TimelineEntry[], now: string) =>
  Object.fromEntries(
    layoutTimeline(entries, now).lanes.map((l) => [l.id, { position: l.position, top: l.top, bottom: l.bottom, merges: l.merges }]),
  );

test('education entries are on the main line and get no lane', () => {
  expect(lanes([entry('term', '2026-01', '2026-05', 'education')], '2026-06')).toEqual({});
});

test('a one-month entry forks and merges at its own row', () => {
  expect(lanes([entry('later', '2026-03', '2026-03'), entry('hack', '2026-01', '2026-01')], '2026-06').hack)
    .toEqual({ position: 1, top: 2, bottom: 2, merges: true });
});

test('a lane passes every entry that started in or before its end month, then merges', () => {
  const entries = [
    entry('after', '2026-06', '2026-06', 'education'),
    entry('same-month', '2026-05', '2026-05', 'education'),
    entry('long', '2026-01', '2026-05'),
  ];
  expect(lanes(entries, '2026-08').long).toEqual({ position: 1, top: 2, bottom: 3, merges: true });
});

test('an ongoing lane stops at Now without merging', () => {
  expect(lanes([entry('startup', '2026-06')], '2026-12').startup).toEqual({ position: 1, top: 0, bottom: 1, merges: false });
});

test('a lane with a planned end stops at Now until that month has passed', () => {
  const entries = [entry('internship', '2026-12', '2027-03')];
  expect(lanes(entries, '2027-03').internship).toEqual({ position: 1, top: 0, bottom: 1, merges: false });
  expect(lanes(entries, '2027-04').internship).toEqual({ position: 1, top: 1, bottom: 1, merges: true });
});

test('two overlapping entries in one branch get separate lanes', () => {
  const result = lanes([entry('b', '2026-02', '2026-03'), entry('a', '2026-01', '2026-03')], '2026-06');
  expect([result.a.position, result.b.position]).toEqual([1, 2]);
});

test('a new lane takes the free position closest to the main line', () => {
  const entries = [
    entry('third', '2026-05', '2026-05'),
    entry('second', '2026-02', '2026-06'),
    entry('first', '2026-01', '2026-03'),
  ];
  const result = lanes(entries, '2026-08');
  expect([result.first.position, result.second.position, result.third.position]).toEqual([1, 2, 1]);
});
