import { expect, test } from 'vitest';
import { formatDates } from './dates';

test('dates read naturally', () => {
  expect(formatDates('2026-01', '2026-01')).toBe('Jan 2026');
  expect(formatDates('2026-05', '2026-08')).toBe('May – Aug 2026');
  expect(formatDates('2025-08', '2026-05')).toBe('Aug 2025 – May 2026');
  expect(formatDates('2026-06')).toBe('Jun 2026 – Present');
});
