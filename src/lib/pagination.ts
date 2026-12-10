export const PAGE_SIZE = 24;
export const pageDescription = (description: string, page: number) =>
  page > 1 ? `Page ${page}: ${description}` : description;
// Later listing pages repeat the page-1 set with a different slice, so they
// stay crawlable (follow) but out of the index — and out of the sitemap.
// Page 1 returns undefined so its metadata is byte-identical to before.
export const pageRobots = (page: number) =>
  page > 1 ? { index: false, follow: true } : undefined;
export const pageCount = (items: number) =>
  Math.max(1, Math.ceil(items / PAGE_SIZE));
export const pagePath = (base: string, page: number) =>
  page === 1 ? base : `${base}page/${page}/`;
export function pageNumber(value?: string) {
  return value === undefined
    ? 1
    : /^[2-9]\d*$|^1\d+$/.test(value)
      ? Number(value)
      : NaN;
}
export const laterPages = (items: number) =>
  Array.from({ length: pageCount(items) - 1 }, (_, i) => String(i + 2));
