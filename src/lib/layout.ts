export type Branch = 'school' | 'work' | 'projects' | 'community';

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
  | { kind: 'entry'; entry: E; future: boolean; year?: string };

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
  ending: 'merge' | 'now' | 'open';
  future: boolean;
}

const ONGOING = '9999-12';

const newestFirst = (a: TimelineEntry, b: TimelineEntry) =>
  b.start.localeCompare(a.start) ||
  (b.end ?? ONGOING).localeCompare(a.end ?? ONGOING) ||
  a.title.localeCompare(b.title);

export function layoutTimeline<E extends TimelineEntry>(entries: E[], now: string) {
  const sorted = [...entries].sort(newestFirst);
  const nowRow = sorted.filter((entry) => entry.start > now).length;

  const rows: Row<E>[] = sorted.map((entry, i) => {
    const year = entry.start.slice(0, 4);
    const isFirstOfYear = sorted[i - 1]?.start.slice(0, 4) !== year;
    return { kind: 'entry', entry, future: entry.start > now, year: isFirstOfYear ? year : undefined };
  });
  rows.splice(nowRow, 0, { kind: 'now' });

  const lanes: Lane[] = [];
  // Oldest first, so each lane takes whatever the earlier ones have left free.
  for (let bottom = rows.length - 1; bottom >= 0; bottom--) {
    const row = rows[bottom];
    if (row.kind === 'now' || row.entry.branch === 'school') continue;
    const { entry, future } = row;

    let top: number;
    let ending: Lane['ending'];
    if (entry.end) {
      const end = entry.end;
      top = rows.findIndex((r) => (r.kind === 'now' ? now : r.entry.start) <= end);
      ending = 'merge';
    } else {
      top = future ? 0 : nowRow;
      ending = future ? 'open' : 'now';
    }

    const taken = new Set(lanes.filter((lane) => lane.top <= bottom).map((lane) => lane.position));
    let position = 1;
    while (taken.has(position)) position++;
    lanes.push({ id: entry.id, branch: entry.branch, position, bottom, top, ending, future });
  }

  return { rows, lanes };
}
