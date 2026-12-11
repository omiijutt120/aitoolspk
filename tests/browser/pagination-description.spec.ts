import { test, expect } from '@playwright/test';

// Covers every indexable route, not just one pagination template.
// PR #23 (Dec 10): page 2+ listings are noindex and are dropped from the
// sitemap, so the sitemap itself carries no pagination URLs. The descriptions
// still have to be unique and pagination-aware — check the sitemap for
// uniqueness, then check the paginated pages directly instead of via the
// sitemap.
test('sitemap descriptions are unique and pagination-aware in server HTML', async ({ request }) => {
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.ok()).toBe(true);
  const urls = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((match) => new URL(match[1]).pathname);
  expect(urls.length).toBeGreaterThan(0);
  // Pagination pages are intentionally absent from the sitemap (noindex).
  expect(urls.some((path) => /\/page\/\d+\/$/.test(path))).toBe(false);
  const descriptions = new Map<string, string>();
  for (const path of urls) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    const description = /<meta name="description" content="([^"]+)"/.exec(html)?.[1];
    expect(description, path).toBeTruthy();
    expect(descriptions.get(description!), `Duplicate description: ${path}`).toBeUndefined();
    descriptions.set(description!, path);
    expect(html).toContain(`<meta property="og:description" content="${description}"`);
    expect(html).toContain(`<meta name="twitter:description" content="${description}"`);
  }
  // Paginated pages still render with a "Page N: " description and noindex.
  const paginated = [
    '/tools/page/2/',
    '/tools/page/3/',
    '/blog/page/2/',
    '/plans/chatgpt/page/2/',
  ];
  for (const path of paginated) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    const page = /\/page\/(\d+)\/$/.exec(path)![1];
    const description = /<meta name="description" content="([^"]+)"/.exec(html)?.[1];
    expect(description, path).toMatch(new RegExp(`^Page ${page}: `));
    expect(descriptions.get(description!), `Duplicate description: ${path}`).toBeUndefined();
    descriptions.set(description!, path);
    expect(html).toContain('<meta name="robots" content="noindex, follow"');
  }
});
