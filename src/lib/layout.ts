export type Branch = 'education' | 'work' | 'projects' | 'community';

export interface TimelineEntry {
  id: string;
  title: string;
  branch: Branch;
  /** Months are written YYYY-MM, so they compare correctly as text. */
  start: string;
  /** Left out while ongoing. */
  end?: string;
}

export type Row<E extends TimelineEntry> =
  | { kind: 'now' }
  | { kind: 'entry'; entry: E; year?: string };

/** One off-main-line entry. Rows count from the top, including the Now row. */
export interface Lane {
  id: string;
  branch: Branch;
  /** 1 is closest to the main line. */
  position: number;
  /** The row of the entry's node, where the lane forks. */
  bottom: number;
  /** The highest row the lane reaches. */
  top: number;
  /** False while the entry is still running, when the lane stops at Now. */
  merges: boolean;
}

const ONGOING = '9999-12';

const newestFirst = (a: TimelineEntry, b: TimelineEntry) =>
  b.start.localeCompare(a.start) ||
  (b.end ?? ONGOING).localeCompare(a.end ?? ONGOING) ||
  a.title.localeCompare(b.title);

/** Lays out every entry that has started by the given month. */
export function layoutTimeline<E extends TimelineEntry>(entries: E[], now: string) {
  const sorted = entries.filter((entry) => entry.start <= now).sort(newestFirst);

  const rows: Row<E>[] = [
    { kind: 'now' },
    ...sorted.map((entry, i): Row<E> => {
      const year = entry.start.slice(0, 4);
      const isFirstOfYear = sorted[i - 1]?.start.slice(0, 4) !== year;
      return { kind: 'entry', entry, year: isFirstOfYear ? year : undefined };
    }),
  ];

  const lanes: Lane[] = [];
  // Oldest first, so each lane takes whatever the earlier ones have left free.
  for (let bottom = rows.length - 1; bottom >= 0; bottom--) {
    const row = rows[bottom];
    if (row.kind === 'now' || row.entry.branch === 'education') continue;
    const { id, branch, end = ONGOING } = row.entry;

    const merges = end < now;
    const top = merges ? rows.findIndex((r) => r.kind === 'entry' && r.entry.start <= end) : 0;

    const taken = new Set(lanes.filter((lane) => lane.top <= bottom).map((lane) => lane.position));
    let position = 1;
    while (taken.has(position)) position++;
    lanes.push({ id, branch, position, bottom, top, merges });
  }

  return { rows, lanes };
}
