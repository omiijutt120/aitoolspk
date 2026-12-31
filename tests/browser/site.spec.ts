import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import catalog from '../../data/catalog.json';
import { collectionSlug } from '../../src/lib/collections';
import { PAGE_SIZE } from '../../src/lib/pagination';
import type { Product } from '../../src/lib/types';
test('approved offers have exact order links and expire without a redeploy', async ({
  page,
}) => {
  const product: Product = {
    ...(catalog[1] as Product),
    approval: 'approved',
    purchasable: true,
    stock: 'in-stock',
    date: '2026-10-19',
  };
  await page.clock.install({ time: new Date('2026-10-20T00:00:00+05:00') });
  await page.route('**/catalog/index.json', (route) =>
    route.fulfill({ json: [product] })
  );
  await page.goto(`/plans/${collectionSlug(product)}/?sort=relevance`);
  const buy = page.getByRole('link', {
    name: `Buy Now: ${product.name}`,
    exact: true,
  });
  await expect(buy).toBeVisible();
  await expect(
    page.locator('.product-card').filter({ has: buy }).locator('.stock-badge')
  ).toHaveText('Available');
  await expect(buy).toHaveAttribute('href', /I%20want%20to%20order/);
  const link = new URL((await buy.getAttribute('href')) as string);
  expect(link.hostname).toBe('wa.me');
  expect(link.pathname).toBe('/923714549245');
  for (const term of [
    product.name,
    product.id,
    product.duration,
    product.warranty,
    product.access,
  ])
    expect(link.searchParams.get('text')).toContain(term);
  await page.clock.setSystemTime(new Date('2026-10-28T00:00:00+05:00'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(buy).toHaveAttribute('href', /please%20confirm%20availability/);
  await expect(page.locator('.product-card')).toContainText(
    'Quote needs refresh'
  );
});
test('homepage, details and rendered UI produce no console errors', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('/');
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: /Products/ })
    .hover();
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Unlock the power of AI'
  );
  await expect(page.locator('.collection-card').first()).toBeVisible();
  await page.locator('.collection-card').first().click();
  // Only the hero variant links to a detail page now; other variants
  // anchor to their card on the collection page (2026-12-31).
  await page
    .getByRole('link', { name: /plan details$/, exact: false })
    .first()
    .click();
  await expect(page.locator('.detail-summary h1')).toBeVisible();
  await expect(page.locator('.detail-action .buy-button')).toHaveAttribute(
    'href',
    /^https:\/\/wa\.me\/923714549245\?text=/
  );
  const inquiry = page.locator('.detail-action').getByRole('link', {
    name: /Confirm availability on WhatsApp/,
  });
  await expect(inquiry).toHaveAttribute(
    'href',
    /^https:\/\/wa\.me\/923714549245\?text=/
  );
  expect(errors).toEqual([]);
});
test('search, fuzzy matching, filters, pagination and URL persistence', async ({
  page,
}) => {
  await page.goto('/tools/?q=chatgpt');
  await expect(page.getByRole('status')).toContainText('plans');
  await expect(page.getByRole('status')).not.toContainText('Loading');
  await expect(page.locator('.collection-card').first()).toContainText(
    /chatgpt/i
  );
  await page.locator('#catalog-search').fill('cluade');
  await expect(page.locator('.collection-card').first()).toContainText(
    /claude/i
  );
  await page.locator('#catalog-search').fill('');
  await page.locator('#sort').selectOption('price-asc');
  await expect(page).toHaveURL(/sort=price-asc/);
  // Clearing the search and sorting commit asynchronously; poll the
  // settled page instead of snapshotting mid-transition.
  await expect
    .poll(async () => {
      const values = await page
        .locator('.collection-card strong')
        .allTextContents();
      const prices = values.map((v) =>
        Number(v.match(/PKR ([\d,]+)/)?.[1].replace(/,/g, ''))
      );
      return (
        prices.length === PAGE_SIZE &&
        prices.every((price, i) => i === 0 || prices[i - 1] <= price)
      );
    })
    .toBe(true);
  await page.locator('#catalog-search').fill('zzqnonexistentproduct');
  await expect(page.getByText('No tools found.')).toBeVisible();
  await page.getByRole('button', { name: 'Clear all filters' }).click();
  await expect(page.locator('.collection-card')).toHaveCount(PAGE_SIZE);
  // Page 1 load-more instead of pagination links to noindex /page/2/
  // (2026-12-31): more collections load in place, URL stays canonical.
  await page.getByRole('button', { name: /Show more tools/ }).click();
  await expect
    .poll(async () => page.locator('.collection-card').count())
    .toBeGreaterThan(PAGE_SIZE);
  await expect(page).toHaveURL(/\/tools\/$/);
});
test('navigation and mobile filter dialogs support keyboard close', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(
    page.getByRole('button', { name: 'Open navigation' })
  ).toBeFocused();
  await page.goto('/tools/');
  await page.getByRole('button', { name: /Filters/ }).click();
  await expect(
    page.getByRole('dialog', { name: 'Filter tools' })
  ).toBeVisible();
  await page
    .getByRole('dialog')
    .getByLabel('Availability', { exact: true })
    .selectOption('in-stock');
  await page.getByRole('button', { name: /Show .* offers/ }).click();
  await page.locator('.collection-card').first().click();
  // No pending rows remain after the migration; the in-stock filter must
  // surface purchasable rows only, never an out-of-stock restock card.
  await expect(page.locator('.product-card').first()).not.toContainText(
    'Out of stock'
  );
  await expect(
    page.locator('.product-card').first().locator('.buy-button')
  ).toContainText('Buy Now');
  const buyHref = new URL(
    (await page
      .locator('.product-card')
      .first()
      .locator('.buy-button')
      .getAttribute('href'))!
  );
  expect(buyHref.searchParams.get('text')).toMatch(
    /I want to order|please confirm availability/
  );
});
for (const width of [320, 375, 390, 600, 768, 820, 1024, 1280, 1440]) {
  test(`responsive layout ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const parent = page
      .locator('.home-collection-grid .collection-card')
      .first();
    await expect(parent).toBeVisible();
    expect((await parent.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      )
    ).toBe(true);
    await page.screenshot({
      path: `reports/home-${width}.png`,
      fullPage: true,
    });
    await page.goto('/tools/');
    await expect(page.locator('.collection-card').first()).toBeVisible();
    if (width === 390) {
      const mobileAccessibility = await new AxeBuilder({ page })
        .withRules(['select-name', 'heading-order'])
        .analyze();
      expect(mobileAccessibility.violations).toEqual([]);
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      )
    ).toBe(true);
    await page.goto('/plans/chatgpt/');
    await expect(page.locator('.product-card').first()).toBeVisible();
    const actions = page.locator('.product-card .product-buttons').first();
    const details = await actions
      .getByRole('link', { name: /ChatGPT (prices|plan details)/ })
      .boundingBox();
    expect(details?.height).toBeGreaterThanOrEqual(width <= 600 ? 44 : 38);
    expect(details?.width).toBeGreaterThanOrEqual(44);
    expect(
      (await actions.locator('.buy-button').boundingBox())?.height
    ).toBeGreaterThanOrEqual(48);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true);
  });
}
test('homepage, catalog, policy and details pass automated WCAG AA checks', async ({
  page,
}) => {
  for (const url of [
    '/',
    '/tools/',
    '/plans/chatgpt/',
    '/plans/api/',
    '/privacy-policy/',
  ]) {
    await page.goto(url);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(
      results.violations,
      JSON.stringify(results.violations, null, 2)
    ).toEqual([]);
  }
  await page.goto('/plans/chatgpt/');
  const detailHref = await page
    .getByRole('link', { name: 'ChatGPT plan details', exact: true })
    .first()
    .getAttribute('href');
  // Cards show the tidied title; the detail H1 keeps the supplied name, so
  // resolve the raw catalogue name from the link the card points at. The
  // <title> is the short price-led form (master mission 2026-12-23).
  const product = (catalog as Product[]).find(
    (p) => `/tool/${p.slug}/` === detailHref
  )!;
  const productName = product.name;
  await page
    .getByRole('link', { name: 'ChatGPT plan details', exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/tool\/[^/]+\/$/);
  await expect
    .poll(() => page.title())
    .toContain(`PKR ${product.price.toLocaleString('en-PK')}`);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    productName
  );
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(
    results.violations,
    JSON.stringify(results.violations, null, 2)
  ).toEqual([]);
});
