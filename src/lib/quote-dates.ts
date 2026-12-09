const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/** Parse a YYYY-MM-DD catalog date without timezone shifts. */
function parseQuoteDate(iso: string): {
  day: number;
  month: number;
  year: number;
} | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { day, month, year };
}

/**
 * Short label for the catalog's quote-date range, e.g. "19 Oct – 4 Dec 2026".
 * Same month collapses to "19–24 Oct 2026"; a single day to "4 Dec 2026".
 * The price-index metadata used to hardcode this range, so it kept claiming
 * "19–24 Oct 2026" after the 710 quotes dated 2026-12-04 arrived.
 */
export function quoteDateRangeLabel(
  oldestQuote: string,
  newestQuote: string
): string {
  const oldest = parseQuoteDate(oldestQuote);
  const newest = parseQuoteDate(newestQuote);
  if (!oldest || !newest) return `${oldestQuote} – ${newestQuote}`;
  const monthName = (month: number) => SHORT_MONTHS[month - 1];
  if (oldestQuote === newestQuote) {
    return `${oldest.day} ${monthName(oldest.month)} ${oldest.year}`;
  }
  if (oldest.year === newest.year && oldest.month === newest.month) {
    return `${oldest.day}–${newest.day} ${monthName(oldest.month)} ${oldest.year}`;
  }
  if (oldest.year === newest.year) {
    return `${oldest.day} ${monthName(oldest.month)} – ${newest.day} ${monthName(newest.month)} ${oldest.year}`;
  }
  return `${oldest.day} ${monthName(oldest.month)} ${oldest.year} – ${newest.day} ${monthName(newest.month)} ${newest.year}`;
}
