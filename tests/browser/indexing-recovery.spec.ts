import { test, expect } from '@playwright/test';
import catalog from '../../data/catalog.json';
import type { Product } from '../../src/lib/types';
import { isStale } from '../../src/lib/commerce.mjs';
import { collectionSlug } from '../../src/lib/catalog-identity.mjs';

test('category navigation uses clean URLs when the category cannot narrow the collection', async ({
  page,
  request,
}) => {
  const response = await request.get('/category/entertainment/');
  const html = await response.text();
  for (const slug of ['spotify', 'netflix', 'youtube']) {
    expect(html).toContain(`href="/plans/${slug}/"`);
    expect(html).not.toContain(`href="/plans/${slug}/?category=`);
  }
  const catalogRequests: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/catalog/index.json')) catalogRequests.push(r.url());
  });
  await page.goto('/category/entertainment/');
  await page.locator('[data-collection="netflix"]').click();
  await expect(page).toHaveURL(/\/plans\/netflix\/$/);
  await expect(
    page.getByRole('region', { name: 'netflix buying guide', exact: true })
  ).toBeVisible();
  expect(catalogRequests).toEqual([]);

  // Existing shared filter URLs remain usable and nominate the clean URL.
  await page.goto('/plans/netflix/?category=entertainment');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://aitoolspk.tech/plans/netflix/'
  );
  await expect(page.locator('.product-card')).toHaveCount(
    catalog.filter((p) => collectionSlug(p) === 'netflix').length
  );
});

test('removing redundant categories preserves price limits; canonical parents have one category', async ({
  page,
}) => {
  // Parent fix 2026-12-30: every canonical parent has exactly one category
  // (Gemini = ai-chat for all 112 rows), so Gemini no longer appears under
  // Video and no collection link needs a category parameter to narrow it.
  await page.goto('/category/video/?max=50000');
  const kling = page.locator('[data-collection="kling"]');
  await expect(kling).toHaveAttribute('href', '/plans/kling/?max=50000');
  await expect(page.locator('[data-collection="gemini"]')).toHaveCount(0);

  await page.goto('/category/ai-chat/?max=50000');
  const gemini = page.locator('[data-collection="gemini"]');
  await expect(gemini).toBeVisible();
  const href = new URL(
    (await gemini.getAttribute('href'))!,
    'https://aitoolspk.tech'
  );
  expect(href.searchParams.get('category')).toBeNull();
  expect(href.searchParams.get('max')).toBe('50000');
  await gemini.click();
  await expect(page).toHaveURL(/\/plans\/gemini\/\?/);
  await expect(page.locator('h1')).toHaveText(
    'Gemini plans & prices in Pakistan'
  );
  const geminiRows = catalog.filter((p) => collectionSlug(p) === 'gemini');
  expect(new Set(geminiRows.map((p) => p.category))).toEqual(
    new Set(['ai-chat'])
  );
  await expect(page.locator('.product-card').first()).toBeVisible();
  await expect(page.getByRole('status').first()).toContainText('matching');
});

test('affected collection guides fit mobile, tablet and desktop without changing publication controls', async ({
  page,
  request,
}) => {
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/plans/netflix/');
    await expect(
      page.getByRole('heading', {
        name: 'Choose Netflix access by household, devices and actual plan',
      })
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true);
  }
  const sitemap = await (await request.get('/sitemap.xml')).text();
  // `lastmod` follows the newest file that renders the page, so shipping the
  // cost-table template moves it without any editorial change. The invariant
  // worth holding is that it is never older than the guide's own checked date.
  const netflix =
    /<loc>https:\/\/aitoolspk\.tech\/plans\/netflix\/<\/loc>\s*<lastmod>([\d-]+)<\/lastmod>/.exec(
      sitemap
    );
  expect(netflix).not.toBeNull();
  expect(netflix![1] >= '2026-10-24').toBe(true);
  expect(sitemap).not.toContain('?category=');
  // No pending rows remain after the migration; a non-hero approved
  // product carries the same noindex control.
  const nonHero = catalog.find((p) => p.id === 'PK-D7E8CA55DBF2')!;
  await page.goto(`/tool/${nonHero.slug}/`);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    /noindex/
  );
});

test('hyphenated catalog terms reach product pages and the exact WhatsApp enquiry', async ({
  page,
}) => {
  for (const [name, duration, warranty] of [
    ['Galaxy Play Premium 30 days full warranty', '30 day', 'full warranty'],
    [
      'Redeem Apple Music Individual 5 months with 1-day warranty',
      '5 month',
      'warranty included',
    ],
  ]) {
    const product = catalog.find((p) => p.name === name)!;
    await page.goto(`/tool/${product.slug}/`);
    const link = page.locator('.detail-action .buy-button');
    const message = new URL(
      (await link.getAttribute('href'))!
    ).searchParams.get('text');
    for (const value of [product.id, duration, warranty])
      expect(message).toContain(value);
    await expect(page.locator('main')).toContainText(duration);
    await expect(page.locator('main')).toContainText(warranty);
    // Neither is an indexable hero after the migration.
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      /noindex/
    );
  }
});

test('price index separates seller approval from stock and stale quote freshness', async ({
  page,
}) => {
  // Stale counts are date-derived, never hardcoded: the Dec-04 quotes crossed
  // the 7-day window at midnight Dec 11, so the fresh build renders 815 stale
  // (was 105) and Telegram 20 (was 1). Hardcoding the count broke the deploy
  // (run 48644184957 failed at test:browser) the same way the hardcoded
  // boundary broke run #74. Compute from the catalog with production's own
  // isStale, exactly as premium-products.spec.ts already does.
  const now = new Date();
  const eligible = (catalog as Product[]).filter(
    (p) => p.approval !== 'excluded'
  );
  const staleOffers = eligible.filter((p) => isStale(p, now)).length;
  const telegramStale = eligible.filter(
    (p) => collectionSlug(p) === 'netflix' && isStale(p, now)
  ).length;
  await page.goto('/price-index/');
  await expect(page.locator('main')).toContainText('0 are awaiting commercial verification');
  await expect(page.locator('main')).toContainText(
    `${staleOffers} have quotes older than seven days`
  );
  const netflixRow = page
    .locator('table')
    .last()
    .getByRole('row')
    .filter({ hasText: 'Netflix' })
    .first();
  await expect(netflixRow).not.toContainText('pending verification');
  if (telegramStale > 0)
    await expect(netflixRow).toContainText(
      `${telegramStale} quotes need refresh`
    );
  // An out-of-stock row is never purchasable: it offers a restock enquiry.
  const outOfStock = catalog.find((p) => p.stock === 'out-of-stock')!;
  await page.goto(`/tool/${outOfStock.slug}/`);
  await expect(page.locator('.stock-badge').first()).toHaveText('Out of stock');
  await expect(page.locator('.buy-button').first()).toContainText('Restock');
});
