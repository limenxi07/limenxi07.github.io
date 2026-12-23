import { useEffect, useState } from 'react';
import { formatDates } from '../lib/dates';
import { layoutTimeline, type Branch, type Lane, type TimelineEntry } from '../lib/layout';

export interface Entry extends TimelineEntry {
  organisation: string;
  summary?: string;
  /** HTML made from the entry's Markdown body. */
  reflection?: string;
  tools?: string[];
  links?: { label: string; url: string }[];
}

/** In the order the filters are shown. */
const BRANCH_NAMES: Record<Branch, string> = {
  work: 'Work',
  projects: 'Projects',
  education: 'Education',
  community: 'Community',
};

type Filter = 'all' | Branch;
const FILTER_NAMES: Record<Filter, string> = { all: 'All', ...BRANCH_NAMES };
/** Work, as most visitors are employers. */
const DEFAULT_FILTER: Filter = 'work';

// Each row draws its own slice of the graph. Lines stretch with the row and curves stay a fixed
// size near the node, so the graph cannot drift out of line with the text. Sizes are in pixels.
const MAIN_X = 8;
const LANE_GAP = 13;
const MERGE_Y = 26;
const NODE_Y = 40;
const FORK_Y = 74;

const laneX = (position: number) => MAIN_X + position * LANE_GAP;
const colour = (branch: Branch) => `var(--color-branch-${branch})`;
const curve = (fromX: number, fromY: number, toX: number, toY: number) => {
  const middle = (fromY + toY) / 2;
  return `M ${fromX} ${fromY} C ${fromX} ${middle}, ${toX} ${middle}, ${toX} ${toY}`;
};

function LaneSlice({ lane, row }: { lane: Lane; row: number }) {
  const x = laneX(lane.position);
  const forks = row === lane.bottom;
  const merges = row === lane.top && lane.merges;
  return (
    <g stroke={colour(lane.branch)} strokeWidth={2} fill="none">
      {forks && <path d={curve(MAIN_X, FORK_Y, x, NODE_Y)} />}
      <line x1={x} x2={x} y1={merges ? MERGE_Y : 0} y2={forks ? NODE_Y : '100%'} />
      {merges && <path d={curve(x, MERGE_Y, MAIN_X, 0)} />}
    </g>
  );
}

function EntryRow({ entry }: { entry: Entry }) {
  const { summary, reflection, tools, links } = entry;
  const heading = (
    <>
      <h2 className="leading-6 font-semibold">{entry.title}</h2>
      <span className="block text-sm">{entry.organisation}</span>
      <span className="block text-sm text-muted">
        <span style={{ color: colour(entry.branch) }}>{BRANCH_NAMES[entry.branch]}</span>
        {' · '}
        {formatDates(entry.start, entry.end)}
      </span>
    </>
  );
  if (!summary && !reflection && !tools?.length && !links?.length) return heading;

  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none justify-between gap-3 outline-offset-4 [&::-webkit-details-marker]:hidden">
        <div>{heading}</div>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="mt-1 size-4 shrink-0 text-muted group-open:rotate-180"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path d="M 3 6 L 8 11 L 13 6" />
        </svg>
      </summary>
      <div className="space-y-3 pt-3 pb-6">
        {summary && <p>{summary}</p>}
        {reflection && <div className="reflection" dangerouslySetInnerHTML={{ __html: reflection }} />}
        {!!tools?.length && <p className="text-sm text-muted">Tools: {tools.join(', ')}</p>}
        {!!links?.length && (
          <ul className="flex flex-wrap gap-x-4">
            {links.map(({ label, url }) => (
              <li key={url}>
                <a className="inline-block py-2.5 underline" href={url}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}

function Filters({ chosen, onChoose }: { chosen?: Filter; onChoose: (filter: Filter) => void }) {
  return (
    <div role="group" aria-label="Show" className="-mr-2 mb-2 -ml-3 flex flex-wrap noscript:hidden">
      {(Object.keys(FILTER_NAMES) as Filter[]).map((filter) => (
        <button
          key={filter}
          type="button"
          aria-pressed={filter === chosen}
          onClick={() => onChoose(filter)}
          className="min-h-11 min-w-11 cursor-pointer px-2 text-left text-sm text-muted underline-offset-8 first:pl-3 aria-pressed:text-ink aria-pressed:underline aria-pressed:decoration-2"
        >
          {FILTER_NAMES[filter]}
        </button>
      ))}
    </div>
  );
}

export default function Timeline({ entries, buildMonth }: { entries: Entry[]; buildMonth: string }) {
  // The page is built with the build month, then corrected to the visitor's month.
  const [now, setNow] = useState(buildMonth);
  useEffect(() => {
    const today = new Date();
    setNow(`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`);
  }, []);

  // Unset until the address is read. The page is built with every entry, for visitors without JavaScript.
  const [filter, setFilter] = useState<Filter>();
  useEffect(() => {
    const filterFromAddress = () => {
      const branch = new URLSearchParams(location.search).get('branch') ?? '';
      const asked = Object.hasOwn(FILTER_NAMES, branch) ? (branch as Filter) : DEFAULT_FILTER;
      // An entry named in the address must be shown, so a filter that would hide it gives way.
      const named = entries.find((entry) => entry.id === location.hash.slice(1));
      setFilter(named && named.branch !== asked ? 'all' : asked);
    };
    filterFromAddress();
    window.addEventListener('popstate', filterFromAddress);
    return () => window.removeEventListener('popstate', filterFromAddress);
  }, [entries]);
  const chooseFilter = (chosen: Filter) => {
    setFilter(chosen);
    // Replaced, not added, so Back still leaves the page in one step.
    history.replaceState(null, '', chosen === DEFAULT_FILTER ? location.pathname : `?branch=${chosen}`);
  };

  // Opens the entry named in the address. Runs again when the month or filter changes,
  // as either can add entries.
  useEffect(() => {
    const openFromAddress = () => {
      const row = document.getElementById(location.hash.slice(1));
      row?.querySelector('details')?.setAttribute('open', '');
      row?.scrollIntoView();
    };
    openFromAddress();
    window.addEventListener('hashchange', openFromAddress);
    return () => window.removeEventListener('hashchange', openFromAddress);
  }, [now, filter]);

  const shown = entries.filter((entry) => !filter || filter === 'all' || entry.branch === filter);
  const { rows, lanes } = layoutTimeline(shown, now);
  const graphWidth = laneX(Math.max(0, ...lanes.map((lane) => lane.position))) + 8;

  return (
    <>
      <Filters chosen={filter} onChoose={chooseFilter} />
      {/* Safari's screen reader needs the role, because the list has no visible numbers. */}
      <ol role="list" className={filter ? undefined : 'awaiting-filter'}>
        {rows.map((row, index) => {
          const isNow = row.kind === 'now';
          const nodeX = isNow
            ? MAIN_X
            : laneX(lanes.find((lane) => lane.id === row.entry.id)?.position ?? 0);
          return (
            <li
              key={isNow ? 'now' : row.entry.id}
              id={isNow ? undefined : row.entry.id}
              aria-hidden={isNow || undefined}
              className={`relative ${isNow ? 'h-5' : 'min-h-32 pb-2'}`}
              style={{ paddingLeft: graphWidth + 8 }}
            >
              {/* Lines still running fade out at the top, to show that they carry on. */}
              <svg
                aria-hidden="true"
                className={`absolute top-0 left-0 h-full ${isNow ? 'mask-t-from-0%' : ''}`}
                width={graphWidth}
              >
                <line x1={MAIN_X} x2={MAIN_X} y1={0} y2="100%" stroke={colour('education')} strokeWidth={3} />
                {lanes
                  .filter((lane) => lane.top <= index && index <= lane.bottom)
                  .map((lane) => (
                    <LaneSlice key={lane.id} lane={lane} row={index} />
                  ))}
                {!isNow && <circle cx={nodeX} cy={NODE_Y} r={6} fill={colour(row.entry.branch)} />}
              </svg>
              {!isNow && (
                <>
                  <p className="h-7 pt-1 text-sm font-bold">{row.year}</p>
                  <EntryRow entry={row.entry} />
                </>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}
