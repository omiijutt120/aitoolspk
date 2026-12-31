import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import catalog from '../../data/catalog.json';
import { PAGE_SIZE } from '../../src/lib/pagination';
import { faqs } from '../../src/components/faq';
import type { Product } from '../../src/lib/types';
import { isHeroProduct } from '../../src/lib/indexable-allowlist.mjs';

test('static browsing avoids the full-catalog download until search needs it', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('/catalog/index.json'))
      requests.push(request.url());
  });
  await page.goto('/tools/');
  await page.waitForLoadState('networkidle');
  await expect(page.locator('.collection-card')).toHaveCount(PAGE_SIZE);
  await expect(page.getByRole('status')).not.toContainText('Loading');
  expect(requests).toHaveLength(0);
  await page.locator('#catalog-search').fill('claude');
  await expect(page.locator('.collection-card').first()).toContainText(
    /claude/i
  );
  expect(requests).toHaveLength(1);
});

test('offer buyer-guide links are native and operational intelligence is never public', async ({
  page,
  request,
}) => {
  for (const product of [
    catalog[0],
    catalog.find((p) => p.stock === 'out-of-stock')!,
  ]) {
    await page.goto(`/tool/${product.slug}/`);
    const section = page
      .getByRole('heading', { name: 'Compare before enquiring' })
      .locator('..');
    for (const slug of [
      'choosing-ai-subscriptions-pakistan',
      'understanding-credits-and-plan-duration',
    ]) {
      const link = section.locator(`a[href="/guides/${slug}/"]`);
      await expect(link).toBeVisible();
      expect(
        (await request.get((await link.getAttribute('href'))!)).status()
      ).toBe(200);
    }
  }
  expect(
    (await request.get('/reports/seo/product-seo-master.json')).status()
  ).toBe(404);
  expect((await request.get('/private/approvals.json')).status()).toBe(404);
});

test('root-domain HTML, scripts, styles and hydrated internal links never use the repository prefix', async ({
  page,
  baseURL,
}) => {
  const failed: string[] = [];
  page.on('response', (r) => {
    if (r.url().startsWith(`${baseURL}/`) && r.status() >= 400)
      failed.push(r.url());
  });
  for (const path of [
    '/',
    '/tools/',
    '/categories/',
    '/plans/chatgpt/',
    '/category/ai-chat/',
    '/guides/',
  ]) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const urls = await page
      .locator('a[href],link[href],script[src],img[src]')
      .evaluateAll((es) =>
        es.map((e) => e.getAttribute('href') || e.getAttribute('src') || '')
      );
    expect(urls.some((url) => /^\/(?:aitoolspk)(?:\/|$)/.test(url))).toBe(
      false
    );
    // Next can inline CSS into head to avoid a blocking network request.
    expect(
      await page.locator('link[rel=stylesheet],head style').count()
    ).toBeGreaterThan(0);
    expect(
      await page
        .locator('h1')
        .evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
    ).toBeGreaterThanOrEqual(28);
  }
  expect(failed).toEqual([]);
});

test('twelve priority collections expose specific sourced guidance and honest listing schema', async ({
  page,
}) => {
  const intros = new Set<string>();
  const priority = [
    'chatgpt',
    'gemini',
    'claude',
    'canva',
    'figma',
    'elevenlabs',
    'adobe',
    'capcut',
    'notion',
    'lovable',
    'cursor',
    'api',
  ];
  for (const slug of priority) {
    await page.goto(`/plans/${slug}/`);
    const guide = page.getByRole('region', { name: `${slug} buying guide` });
    await expect(guide).toBeVisible();
    await expect(guide.locator('h2').first()).toBeVisible();
    intros.add(await guide.locator('p').first().innerText());
    expect(await guide.locator('a[href^="https:"]').count()).toBeGreaterThan(0);
    const schema = (
      await page.locator('script[type="application/ld+json"]').allTextContents()
    ).map((t) => JSON.parse(t));
    const collection = schema.find((s) => s['@type'] === 'CollectionPage');
    expect(collection.url).toBe(`https://aitoolspk.tech/plans/${slug}/`);
    expect(collection.mainEntity.itemListElement.length).toBe(
      await page.locator('.product-card').count()
    );
    expect(
      schema.some((s) => s['@type'] === 'Product' || s['@type'] === 'Offer')
    ).toBe(false);
  }
  expect(intros.size).toBe(priority.length);
  await page.goto('/plans/chatgpt/page/2/');
  await expect(page.locator('.collection-buying-guide')).toHaveCount(0);
  await expect(page.locator('h1')).toContainText('Page 2');
});

test('original guides have sourced visible text, one canonical, truthful Article dates and crawlable links', async ({
  page,
  request,
}) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  for (const slug of [
    'choosing-ai-subscriptions-pakistan',
    'understanding-credits-and-plan-duration',
  ]) {
    await page.goto(`/guides/${slug}/`);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      `https://aitoolspk.tech/guides/${slug}/`
    );
    expect(sitemap).toContain(
      `<loc>https://aitoolspk.tech/guides/${slug}/</loc>`
    );
    const article = (
      await page.locator('script[type="application/ld+json"]').allTextContents()
    )
      .map((t) => JSON.parse(t))
      .find((s) => s['@type'] === 'Article');
    // `dateModified` is the newer of the recorded check date and the last
    // commit; `datePublished` is derived from the first commit that touched the
    // guide sources, so it can never postdate the review.
    expect(article.dateModified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(article.dateModified >= '2026-10-23').toBe(true);
    expect(article.datePublished).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(article.datePublished <= article.dateModified).toBe(true);
    expect(article.image[0]).toBe(
      `https://aitoolspk.tech/og/guides/${slug}.png`
    );
    expect((await request.get(new URL(article.image[0]).pathname)).ok()).toBe(
      true
    );
    expect(article.author.name).toBe('Muhammad Umar');
    expect(
      await page.locator('.buying-guide a[href^="https:"]').count()
    ).toBeGreaterThan(0);
  }
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(results.violations).toEqual([]);
});

test('non-hero offers stay out of indexing and purchase-rich schema', async ({
  request,
}) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  // Migrated catalog: all rows approved; non-hero variants are the
  // noindex set (heroes are the only indexable product pages).
  const samples = (catalog as Product[])
    .filter((p) => !isHeroProduct(p))
    .slice(0, 8);
  expect(samples.length).toBeGreaterThan(0);
  for (const product of samples) {
    const html = await (await request.get(`/tool/${product.slug}/`)).text();
    expect(html).toMatch(/name="robots" content="[^"]*noindex/);
    expect(sitemap).not.toContain(
      `<loc>https://aitoolspk.tech/tool/${product.slug}/</loc>`
    );
    for (const match of html.matchAll(
      /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g
    )) {
      const schema = JSON.parse(match[1]);
      expect(['Product', 'Offer', 'Review', 'AggregateRating']).not.toContain(
        schema['@type']
      );
    }
  }
});

test('unknown paths remain real 404s and buyer FAQs remain visible with FAQPage schema', async ({
  page,
  request,
}) => {
  expect((await request.get('/guides/not-a-real-guide/')).status()).toBe(404);
  await page.goto('/faq/');
  await expect(page.locator('.faq-list details')).toHaveCount(faqs.length);
  // Owner checklist 2026-12-16: FAQ schema is required site-wide; /faq/
  // emits FAQPage from its visible Q&As (PR #32), matching product pages.
  expect(
    (
      await page.locator('script[type="application/ld+json"]').allTextContents()
    ).some((t) => JSON.parse(t)['@type'] === 'FAQPage')
  ).toBe(true);
});

test.describe('guide reading without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('footer and guide links are native and readable', async ({ page }) => {
    await page.goto('/');
    await page
      .getByRole('link', { name: 'Subscription buying guides', exact: true })
      .click();
    await page
      .getByRole('link', {
        name: 'How to choose an AI subscription in Pakistan',
        exact: true,
      })
      .click();
    await expect(page.locator('h1')).toHaveText(
      'How to choose an AI subscription in Pakistan'
    );
    await expect(
      page.getByRole('heading', { name: 'Use a written enquiry checklist' })
    ).toBeVisible();
  });
});
