import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import catalog from '../../data/catalog.json';
import type { Product } from '../../src/lib/types';
import { isStale } from '../../src/lib/commerce.mjs';
import { productDisplayH1 } from '../../src/lib/seo-publication.mjs';
import { isHeroProduct } from '../../src/lib/indexable-allowlist.mjs';

/*
 * Catalog migration 2026-12-29 removed the seller-listed premium rows;
 * this spec now guards the migrated catalog's product pages: hero
 * variants are indexable with exact price/canonical/WhatsApp identity,
 * non-hero and out-of-stock variants stay noindex and unpurchasable.
 */
const products = catalog as Product[];
const heroes = products.filter((p) => isHeroProduct(p)).slice(0, 6);
const nonHero = products.find(
  (p) => !isHeroProduct(p) && p.stock === 'in-stock' && p.purchasable
)!;
const outOfStock = products.find((p) => p.stock === 'out-of-stock')!;

test('hero offers retain exact prices, canonical, robots and WhatsApp identity', async ({
  page,
  request,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const titles = new Set<string>();
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(heroes.length).toBeGreaterThan(0);
  for (const p of heroes) {
    await page.goto(`/tool/${p.slug}/`);
    await expect(page.locator('h1')).toHaveText(
      productDisplayH1(p, products)
    );
    await expect(page.locator('.detail-price')).toHaveText(
      `PKR ${p.price.toLocaleString('en-PK')}`
    );
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      `https://aitoolspk.tech/tool/${p.slug}/`
    );
    await expect(page.locator('meta[name=robots]')).not.toHaveAttribute(
      'content',
      /noindex/
    );
    expect(sitemap).toContain(
      `<loc>https://aitoolspk.tech/tool/${p.slug}/</loc>`
    );
    titles.add(await page.title());
    const schemas = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    const product = schemas
      .map((text) => JSON.parse(text))
      .find((s) => s['@type'] === 'Product');
    // Product schema only with a fresh buyable Offer.
    if (isStale(p) || p.stock !== 'in-stock') expect(product).toBeUndefined();
    else {
      expect(product.sku).toBe(p.id);
      expect(product.offers).toMatchObject({
        price: p.price,
        priceCurrency: 'PKR',
        url: `https://aitoolspk.tech/tool/${p.slug}/`,
      });
    }
    const href = await page
      .locator('.detail-action .buy-button')
      .getAttribute('href');
    const link = new URL(href!);
    expect(link.pathname).toBe('/923714549245');
    const message = link.searchParams.get('text')!;
    for (const expected of [
      p.id,
      p.name,
      p.duration,
      p.price.toLocaleString('en-PK'),
    ])
      expect(message).toContain(expected);
  }
  expect(titles.size).toBe(heroes.length);
  expect(errors).toEqual([]);
});

test('non-hero variant is noindex, out of sitemap, but stays purchasable', async ({
  page,
  request,
}) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  await page.goto(`/tool/${nonHero.slug}/`);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute(
    'content',
    /noindex/
  );
  expect(sitemap).not.toContain(
    `<loc>https://aitoolspk.tech/tool/${nonHero.slug}/</loc>`
  );
  const href = await page
    .locator('.detail-action .buy-button')
    .getAttribute('href');
  expect(new URL(href!).pathname).toBe('/923714549245');
});

test('out-of-stock variant is not purchasable and asks about restock', async ({
  page,
}) => {
  await page.goto(`/tool/${outOfStock.slug}/`);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute(
    'content',
    /noindex/
  );
  const href = await page
    .locator('.detail-action .buy-button')
    .getAttribute('href');
  const message = new URL(href!).searchParams.get('text')!;
  expect(message).not.toContain('I want to order');
  expect(message.toLowerCase()).toContain('restock');
});

test('priority collection cards keep exact offers and Buy Now links', async ({
  page,
}) => {
  for (const brand of ['chatgpt', 'netflix', 'canva', 'perplexity']) {
    await page.goto(`/plans/${brand}/`);
    const listed = products.filter(
      (p) => p.brandSlug === brand && p.approval !== 'excluded'
    );
    await expect(page.locator('.product-card')).toHaveCount(
      Math.min(listed.length, 24)
    );
    await expect(page.locator('.product-card .buy-button').first()).toHaveAttribute(
      'href',
      /^https:\/\/wa\.me\/923714549245\?text=/
    );
  }
});

test('hero product page is accessible', async ({ page }) => {
  await page.goto(`/tool/${heroes[0].slug}/`);
  const audit = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(audit.violations).toEqual([]);
});
