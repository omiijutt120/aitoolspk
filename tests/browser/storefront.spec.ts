import { test, expect } from '@playwright/test';
import catalog from '../../data/catalog.json';
import selection from '../../data/storefront.json';
import { orderCatalog, isApiProduct } from '../../src/lib/catalog-order';
import {
  groupCollections,
  collectionProducts,
  collectionSlug,
  homeCollections,
} from '../../src/lib/collections';
import type { Product } from '../../src/lib/types';
import { displayName } from '../../src/lib/product-name';
import { PAGE_SIZE } from '../../src/lib/pagination';

const products = (catalog as Product[]).filter(
  (p) => p.approval !== 'excluded'
);
const shown = (p: Product) => displayName(p.name, p.warranty, p.brand);
const groups = groupCollections(products);
const home = homeCollections(products);
const chatgpt = collectionProducts(products, 'chatgpt');
const api = collectionProducts(products, 'api');

test('parents partition every offer once; API plans stay separate from subscriptions', () => {
  const ordered = orderCatalog(products);
  expect(
    ordered.slice(0, selection.featuredProductIds.length).map((p) => p.id)
  ).toEqual(selection.featuredProductIds);
  expect(
    ordered.slice(ordered.findIndex(isApiProduct)).every(isApiProduct)
  ).toBe(true);
  const assigned = groups.flatMap((g) =>
    collectionProducts(products, g.slug).map((p) => p.id)
  );
  expect(assigned).toHaveLength(products.length);
  expect(new Set(assigned).size).toBe(products.length);
  expect(groups.reduce((n, g) => n + g.count, 0)).toBe(products.length);
  expect(api.every(isApiProduct)).toBe(true);
  expect(
    chatgpt.every((p) => !isApiProduct(p) && p.brandSlug === 'chatgpt')
  ).toBe(true);
  expect(
    products
      .filter((p) => isApiProduct(p))
      .every((p) => collectionSlug(p) === 'api')
  ).toBe(true);
  expect(groups.at(-1)?.slug).toBe('api');
  expect(new Set(home.map((g) => g.slug)).size).toBe(home.length);
  for (const g of groups) {
    const plans = collectionProducts(products, g.slug);
    expect(g.count).toBe(plans.length);
    /* Headline figures use approved rows when any exist; pending rows stay
     * listed/counted but do not set the floor. */
    const approved = plans.filter((p) => p.approval === 'approved');
    const basis = approved.length ? approved : plans;
    expect(g.approvedCount).toBe(approved.length);
    expect(g.minPrice).toBe(Math.min(...basis.map((p) => p.price)));
    expect(g.maxPrice).toBe(Math.max(...basis.map((p) => p.price)));
  }
});

test('homepage has one parent per tool, exact counts, starting prices and working collection URLs', async ({
  page,
  request,
}) => {
  const requests: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/catalog/index.json')) requests.push(r.url());
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const cards = page.locator('.home-collection-grid .collection-card');
  await expect(cards).toHaveCount(home.length);
  await expect(page.locator('.product-card')).toHaveCount(0);
  await expect(page.locator('.brand').first()).toContainText('Ai Tools PK');
  for (let i = 0; i < home.length; i++) {
    const g = home[i];
    await expect(cards.nth(i).locator('h3')).toHaveText(g.title);
    await expect(cards.nth(i).locator('.collection-count')).toContainText(
      String(g.count)
    );
    if (g.hero) {
      /* SEO reset: cards lead with the hero plan price, not a median/range. */
      await expect(cards.nth(i).locator('strong')).toHaveText(
        `PKR ${g.hero.price.toLocaleString('en-PK')}/${g.hero.period}`
      );
      await expect(cards.nth(i).locator('.collection-range')).toContainText(
        g.hero.warranty
      );
    } else if (g.bands.month && g.bands.year && g.bandsComparable) {
      await expect(cards.nth(i)).toContainText('1 month from');
      await expect(cards.nth(i).locator('strong')).toHaveText(
        `PKR ${g.bands.month.minPrice.toLocaleString('en-PK')}`
      );
    } else {
      await expect(cards.nth(i).locator('strong')).toHaveText(
        `PKR ${g.medianPrice.toLocaleString('en-PK')}`
      );
    }
    expect(
      (
        await request.get((g.href ?? `/plans/${g.slug}/`).split('?')[0])
      ).status()
    ).toBe(200);
  }
  await expect(cards.last()).toHaveAttribute('data-collection', 'api');
  expect(requests).toEqual([]);
});

test('homepage parent search/filter narrows to one card per tool; browse-all opens the catalogue', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('.featured-catalog-heading')).toContainText(
    `${products.filter((p) => p.approval === 'approved').length} approved plans`
  );
  const cards = page.locator('.home-collection-grid .collection-card');
  await expect(cards).toHaveCount(home.length);
  await page.getByLabel('Search tools').fill('higgsfield');
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toHaveAttribute('data-collection', 'higgsfield');
  await page.getByLabel('Search tools').fill('nordvpn');
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toHaveAttribute('data-collection', 'nordvpn');
  await page.getByLabel('Search tools').fill('');
  await page
    .locator('.home-parent-categories')
    .getByRole('button', { name: 'Security', exact: true })
    .click();
  await expect(cards.first()).toHaveAttribute('data-collection', 'express');
  expect(await cards.count()).toBeLessThan(home.length);
  await page
    .locator('.featured-catalog-heading')
    .getByRole('link', { name: /Browse all plans/ })
    .click();
  await expect(page.locator('.result-count strong')).toHaveText(
    String(products.length)
  );
  await expect(page.locator('.collection-card')).toHaveCount(PAGE_SIZE);
});

test('ChatGPT parent exposes every exact variant via load-more with correct detail and WhatsApp links', async ({
  page,
  request,
}) => {
  await page.goto('/');
  await page
    .locator('.home-collection-grid [data-collection="chatgpt"]')
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'ChatGPT plans & prices in Pakistan'
  );
  await expect(page.locator('.result-count strong')).toHaveText(
    String(chatgpt.length)
  );
  const seen: string[] = [];
  // Load-more replaces pagination links to noindex /page/N/ (2026-12-31):
  // reveal every variant in place, then assert each card in order.
  for (let clicks = 0; clicks < 10; clicks++) {
    const more = page.getByRole('button', { name: /Show more plans/ });
    if ((await more.count()) === 0) break;
    await more.click();
    await page.waitForTimeout(300);
  }
  {
    const cards = page.locator('.product-card');
    const slice = chatgpt;
    await expect(cards).toHaveCount(slice.length);
    for (let i = 0; i < slice.length; i++) {
      const p = slice[i];
      await expect(cards.nth(i).locator('h3')).toHaveText(shown(p));
      await expect(
        cards.nth(i).locator('.product-card-price strong')
      ).toHaveText(`PKR ${p.price.toLocaleString('en-PK')}`);
      await expect(cards.nth(i).locator('.stock-badge')).toHaveText(
        p.stock === 'out-of-stock'
          ? 'Out of stock'
          : p.stock === 'unconfirmed'
            ? 'Stock unconfirmed'
            : p.approval === 'approved'
              ? /Available|Enquiry only|Quote needs refresh|Stock unconfirmed/
              : 'Pending verification'
      );
      await expect(cards.nth(i).locator('.buy-button')).toContainText(
        p.stock === 'out-of-stock'
          ? 'Restock'
          : p.approval === 'approved'
            ? 'Buy Now'
            : 'Check availability'
      );
      const href = await cards
        .nth(i)
        .getByRole('link', { name: /ChatGPT (prices|plan details)/ })
        .getAttribute('href');
      // Hero variant -> its /tool/ page; others -> price-index anchor.
      // Never a noindex variant URL.
      expect(href).toMatch(
        /^(\/tool\/chatgpt-plus-1-month-7-days-warranty-pk-775e589017c9\/|\/price-index\/#tool-chatgpt)$/
      );
      expect((await request.get(href!.split('#')[0])).status()).toBe(200);
      const url = new URL(
        (await cards.nth(i).locator('.buy-button').getAttribute('href'))!
      );
      expect(url.hostname).toBe('wa.me');
      expect(url.pathname).toBe('/923714549245');
      for (const field of [
        p.id,
        p.name,
        p.duration,
        p.warranty,
        p.access,
        `PKR ${p.price.toLocaleString('en-PK')}`,
      ])
        expect(url.searchParams.get('text')).toContain(field);
      seen.push(p.id);
    }
  }
  expect(seen).toEqual(chatgpt.map((p) => p.id));
  const buy = page.locator('.product-card .buy-button').first();
  const style = await buy.evaluate((el) => ({
    background: getComputedStyle(el).backgroundColor,
    height: el.getBoundingClientRect().height,
  }));
  expect(style.background).toBe('rgb(17, 19, 24)');
  expect(style.height).toBeGreaterThanOrEqual(48);
  await page
    .context()
    .route('https://wa.me/**', (r) =>
      r.fulfill({ body: 'WhatsApp navigation verified' })
    );
  const popup = page.waitForEvent('popup');
  await buy.click();
  const opened = await popup;
  await opened.waitForLoadState();
  expect(opened.url()).toContain('https://wa.me/923714549245?text=');
  await opened.close();
});

test('API collection includes every API plan and allows provider search', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('.home-collection-grid [data-collection="api"]').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'API plans & prices in Pakistan'
  );
  await expect(page.locator('.result-count strong')).toHaveText(
    String(api.length)
  );
  // Load-more reveals every API variant in place (2026-12-31).
  for (let clicks = 0; clicks < 15; clicks++) {
    const more = page.getByRole('button', { name: /Show more plans/ });
    if ((await more.count()) === 0) break;
    await more.click();
    await page.waitForTimeout(300);
  }
  await expect(page.locator('.product-card h3')).toHaveText(api.map(shown));
  await page.locator('#catalog-search').fill('Claude API');
  await page.locator('#catalog-search').press('Escape');
  await expect(page.locator('.product-card').first()).toContainText(/Claude/i);
  await expect(page).toHaveURL(/\/plans\/api\/\?q=Claude\+API/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://aitoolspk.tech/plans/api/'
  );
});

test('price filters and sort apply before grouping and survive opening a collection', async ({
  page,
}) => {
  await page.goto('/tools/');
  await expect(page.locator('.result-count strong')).toHaveText(
    String(products.length)
  );
  const filters = page.locator('.desktop-filters');
  await filters.getByLabel('Minimum price in PKR').fill('500');
  await filters.getByLabel('Maximum price in PKR').fill('2000');
  const filtered = products.filter((p) => p.price >= 500 && p.price <= 2000);
  await expect(page.locator('.result-count strong')).toHaveText(
    String(filtered.length)
  );
  await page.locator('#sort').selectOption('price-desc');
  const prices = (
    await page.locator('.collection-card strong').allTextContents()
  ).map((p) => Number(p.match(/PKR ([\d,]+)/)?.[1].replace(/,/g, '')));
  expect(prices).toEqual([...prices].sort((a, b) => b - a));
  const first = page.locator('.collection-card').first();
  const slug = await first.getAttribute('data-collection');
  await first.click();
  await expect(page).toHaveURL(/min=500/);
  await expect(page).toHaveURL(/max=2000/);
  await expect(page.locator('.result-count strong')).toHaveText(
    String(filtered.filter((p) => collectionSlug(p) === slug).length)
  );
  await page
    .locator('.desktop-filters')
    .getByRole('button', { name: 'Reset all', exact: true })
    .click();
  await expect(page.locator('.result-count strong')).toHaveText(
    String(collectionProducts(products, slug!).length)
  );
});

test('brand showcase opens all Canva plans and global keyboard search returns parent matches', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('.reference-product-card[href="/plans/canva/"]').click();
  await expect(page).toHaveURL(/\/plans\/canva\//);
  await expect(page.locator('.result-count strong')).toHaveText(
    String(collectionProducts(products, 'canva').length)
  );
  await page.goto('/contact/');
  await page.waitForLoadState('networkidle');
  await page.keyboard.press('Control+k');
  await page.locator('#site-search').fill('Canva');
  await page.locator('#site-search').press('Enter');
  await expect(page.locator('[data-collection="canva"]')).toBeVisible();
});

test.describe('phone touch flow', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  test('mobile navigation, parent cards, filter drawer and restock action work', async ({
    page,
  }) => {
    const out = { ...chatgpt[0], stock: 'out-of-stock', approval: 'pending' };
    await page.route('**/catalog/index.json', (r) =>
      r.fulfill({ json: [out] })
    );
    await page.goto('/');
    await page.getByRole('button', { name: 'Open navigation' }).tap();
    await page
      .getByRole('navigation', { name: 'Mobile navigation' })
      .getByRole('link', { name: 'Products', exact: true })
      .tap();
    await expect(page).toHaveURL(/\/tools\/$/);
    await page.locator('[data-collection="chatgpt"]').tap();
    await expect(page).toHaveURL(/\/plans\/chatgpt\/$/);
    await expect(page.locator('h1')).toContainText('ChatGPT plans');
    await page.getByRole('button', { name: /Filters/ }).tap();
    const drawer = page.getByRole('dialog', { name: 'Filter tools' });
    await drawer
      .getByLabel('Availability', { exact: true })
      .selectOption('out-of-stock');
    await drawer.getByRole('button', { name: /Show .* offers/ }).tap();
    await expect(page.locator('.product-card')).toContainText('Out of stock');
    await page
      .context()
      .route('https://wa.me/**', (r) =>
        r.fulfill({ body: 'WhatsApp touch verified' })
      );
    const popup = page.waitForEvent('popup');
    await page.locator('.product-card .buy-button').tap();
    const opened = await popup;
    await opened.waitForLoadState();
    expect(opened.url()).toContain(
      'please%20let%20me%20know%20about%20restock'
    );
    await opened.close();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true);
  });
});

test.describe('native links without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('parent opens plan list and server-rendered Buy Now opens WhatsApp', async ({
    page,
  }) => {
    await page.goto('/');
    await page.locator('[data-collection="chatgpt"]').click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'ChatGPT plans & prices in Pakistan'
    );
    const buy = page.locator('.product-card .buy-button').first();
    await expect(buy).toHaveAttribute(
      'href',
      /please%20confirm%20availability/
    );
    await page
      .context()
      .route('https://wa.me/**', (r) =>
        r.fulfill({ body: 'Native link verified' })
      );
    const popup = page.waitForEvent('popup');
    await buy.click();
    const opened = await popup;
    await opened.waitForLoadState();
    expect(opened.url()).toContain('https://wa.me/923714549245?text=');
    await opened.close();
  });
});
