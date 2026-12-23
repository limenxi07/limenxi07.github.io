const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Turns YYYY-MM months into text such as "May – Aug 2026". */
export function formatDates(start: string, end?: string) {
  const [startYear, startMonth] = start.split('-');
  const from = MONTHS[Number(startMonth) - 1];
  if (!end) return `${from} ${startYear} – Present`;
  const [endYear, endMonth] = end.split('-');
  const to = `${MONTHS[Number(endMonth) - 1]} ${endYear}`;
  if (start === end) return to;
  return startYear === endYear ? `${from} – ${to}` : `${from} ${startYear} – ${to}`;
}
