import { test, expect } from '@playwright/test';

/*
 * Internal-linking gate (2026-12-31 repair). Before: sitemap pages linked
 * to 593 unique noindex URLs and 579 generic anchors. This spec crawls the
 * served export from the sitemap and asserts the repaired graph: zero
 * noindex/broken targets, generic anchors under 1%, no orphans or
 * near-orphans, money-page inlink minimum, click depth <= 3.
 */
test('sitemap pages link only to indexable targets with descriptive anchors', async ({
  request,
}) => {
  test.setTimeout(180_000);
  const origin = 'https://aitoolspk.tech';
  const sitemapResponse = await request.get('/sitemap.xml');
  expect(sitemapResponse.status()).toBe(200);
  const sitemap = [
    ...(await sitemapResponse.text()).matchAll(/<loc>([^<]+)<\/loc>/g),
  ].map((m) => m[1]);
  expect(sitemap.length).toBeGreaterThan(100);

  const genericAnchors = new Set([
    'view details',
    'read article',
    'view exact details',
    'read the guide',
    'read the guide →',
    'read the article →',
    'view prices',
    'view plans & details',
    'click here',
    'learn more',
  ]);

  const inlinks = new Map<string, Set<string>>(
    sitemap.map((url) => [url, new Set<string>()])
  );
  const adjacency = new Map<string, Set<string>>(
    sitemap.map((url) => [url, new Set<string>()])
  );
  const targetHeads = new Map<string, { status: number; noindex: boolean }>();
  let total = 0;
  let generic = 0;
  const violations: string[] = [];

  const fetchBatch = async (paths: string[]) => {
    for (let i = 0; i < paths.length; i += 16) {
      await Promise.all(
        paths.slice(i, i + 16).map(async (path) => {
          const response = await request.get(path, { maxRedirects: 0 });
          const head = (await response.text()).split('</head>')[0] || '';
          targetHeads.set(path, {
            status: response.status(),
            noindex: /noindex/.test(head),
          });
        })
      );
    }
  };

  // First pass: collect every internal link from every sitemap page.
  const linksByPage = new Map<string, { path: string; anchor: string }[]>();
  const allTargets = new Set<string>();
  for (let i = 0; i < sitemap.length; i += 16) {
    await Promise.all(
      sitemap.slice(i, i + 16).map(async (url) => {
        const response = await request.get(url.replace(origin, ''), {
          maxRedirects: 0,
        });
        expect(response.status(), url).toBe(200);
        const html = await response.text();
        const links: { path: string; anchor: string }[] = [];
        for (const match of html.matchAll(
          /<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi
        )) {
          let href = match[1];
          if (href.startsWith(origin)) href = href.slice(origin.length);
          if (!href.startsWith('/')) continue;
          const path = href.split('#')[0].split('?')[0] || '/';
          if (/\.[a-z0-9]+$/i.test(path)) continue;
          const normalized = path.endsWith('/') ? path : `${path}/`;
          const anchor = match[2]
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();
          links.push({ path: normalized, anchor });
          allTargets.add(normalized);
        }
        linksByPage.set(url, links);
      })
    );
  }

  await fetchBatch([...allTargets]);

  for (const [url, links] of linksByPage) {
    for (const { path, anchor } of links) {
      total++;
      if (genericAnchors.has(anchor)) generic++;
      const target = targetHeads.get(path);
      if (!target || target.status !== 200) {
        violations.push(`${url} -> ${path} broken (${target?.status})`);
      } else if (target.noindex) {
        violations.push(`${url} -> ${path} noindex`);
      }
      const targetUrl = origin + path;
      if (inlinks.has(targetUrl)) {
        inlinks.get(targetUrl)!.add(url);
        adjacency.get(url)!.add(targetUrl);
      }
    }
  }

  expect(violations.slice(0, 20)).toEqual([]);
  expect(generic / total).toBeLessThan(0.01);
  for (const url of sitemap) {
    expect(inlinks.get(url)!.size, `${url} near-orphan`).toBeGreaterThanOrEqual(
      2
    );
  }
  for (const url of sitemap.filter((u) => u.includes('/plans/'))) {
    expect(
      inlinks.get(url)!.size,
      `${url} money inlinks`
    ).toBeGreaterThanOrEqual(8);
  }

  const depth = new Map<string, number>([[`${origin}/`, 0]]);
  const queue = [`${origin}/`];
  while (queue.length) {
    const current = queue.shift()!;
    for (const next of adjacency.get(current) || []) {
      if (!depth.has(next)) {
        depth.set(next, depth.get(current)! + 1);
        queue.push(next);
      }
    }
  }
  expect(depth.size).toBe(sitemap.length);
  expect(Math.max(...depth.values())).toBeLessThanOrEqual(3);
});
