import { useEffect, useState } from 'react';
import { formatDates } from '../lib/dates';
import { layoutTimeline, type Branch, type Lane, type TimelineEntry } from '../lib/layout';

export interface Entry extends TimelineEntry {
  organisation: string;
}

const BRANCH_NAMES: Record<Branch, string> = {
  school: 'School',
  work: 'Work',
  projects: 'Projects',
  community: 'Community',
};

// Each row draws its own slice of the graph. Lines stretch with the row and curves stay a fixed
// size near the node, so the graph cannot drift out of line with the text. Sizes are in pixels.
const MAIN_X = 8;
const LANE_GAP = 13;
const MERGE_Y = 26;
const NODE_Y = 40;
const FORK_Y = 74;
const NOW_Y = 22;

const laneX = (position: number) => MAIN_X + position * LANE_GAP;
const colour = (branch: Branch) => `var(--color-branch-${branch})`;
const curve = (fromX: number, fromY: number, toX: number, toY: number) => {
  const middle = (fromY + toY) / 2;
  return `M ${fromX} ${fromY} C ${fromX} ${middle}, ${toX} ${middle}, ${toX} ${toY}`;
};

function LaneSlice({ lane, row }: { lane: Lane; row: number }) {
  const x = laneX(lane.position);
  const forks = row === lane.bottom;
  const merges = row === lane.top && lane.ending === 'merge';
  const stops = row === lane.top && lane.ending === 'now';
  return (
    <g stroke={colour(lane.branch)} strokeWidth={2} strokeDasharray={lane.future ? '4 3' : undefined} fill="none">
      {forks && <path d={curve(MAIN_X, FORK_Y, x, NODE_Y)} />}
      <line x1={x} x2={x} y1={merges ? MERGE_Y : stops ? NOW_Y : 0} y2={forks ? NODE_Y : '100%'} />
      {merges && <path d={curve(x, MERGE_Y, MAIN_X, 0)} />}
    </g>
  );
}

export default function Timeline({ entries, buildMonth }: { entries: Entry[]; buildMonth: string }) {
  // The page is built with the build month, then corrected to the visitor's month.
  const [now, setNow] = useState(buildMonth);
  useEffect(() => {
    const today = new Date();
    setNow(`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`);
  }, []);

  const { rows, lanes } = layoutTimeline(entries, now);
  const graphWidth = laneX(Math.max(0, ...lanes.map((lane) => lane.position))) + 8;

  return (
    <ol>
      {rows.map((row, index) => {
        const isNow = row.kind === 'now';
        const nodeX = isNow
          ? MAIN_X
          : laneX(lanes.find((lane) => lane.id === row.entry.id)?.position ?? 0);
        return (
          <li
            key={isNow ? 'now' : row.entry.id}
            className={`relative ${isNow ? 'h-11' : 'min-h-32 pb-2'}`}
            style={{ paddingLeft: graphWidth + 8 }}
          >
            <svg aria-hidden="true" className="absolute top-0 left-0 h-full" width={graphWidth}>
              <line x1={MAIN_X} x2={MAIN_X} y1={0} y2="100%" stroke={colour('school')} strokeWidth={3} />
              {lanes
                .filter((lane) => lane.top <= index && index <= lane.bottom)
                .map((lane) => (
                  <LaneSlice key={lane.id} lane={lane} row={index} />
                ))}
              {isNow ? (
                <line x1={0} x2={graphWidth} y1={NOW_Y} y2={NOW_Y} stroke="var(--color-ink)" strokeWidth={2} />
              ) : (
                <circle
                  cx={nodeX}
                  cy={NODE_Y}
                  r={5}
                  stroke={colour(row.entry.branch)}
                  strokeWidth={2}
                  fill={row.future ? 'var(--color-page)' : colour(row.entry.branch)}
                />
              )}
            </svg>
            {isNow ? (
              <p className="pt-2.5 text-sm font-bold">Now</p>
            ) : (
              <>
                <p className="h-7 pt-1 text-sm font-bold">{row.year}</p>
                <h2 className="leading-6 font-semibold">{row.entry.title}</h2>
                <p className="text-sm">{row.entry.organisation}</p>
                <p className="text-sm text-muted">
                  <span style={{ color: colour(row.entry.branch) }}>{BRANCH_NAMES[row.entry.branch]}</span>
                  {' · '}
                  {formatDates(row.entry.start, row.entry.end)}
                </p>
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
}
