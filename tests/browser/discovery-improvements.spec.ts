import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import catalog from '../../data/catalog.json';
import collectionContent from '../../data/seo/collection-content.json';
import extraGuides from '../../data/seo/additional-guides.json';
import { guides } from '../../src/lib/guides';
import { collectionSlug } from '../../src/lib/catalog-identity.mjs';

test.setTimeout(120000);

test('small logo slots use generated thumbnails that load on mobile and desktop', async ({
  page,
}) => {
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const heroLogo = page.locator('.reference-float-logo').first();
    const cardLogo = page.locator('.collection-card img').first();
    await expect(heroLogo).toHaveAttribute('src', /\.small\.webp$/);
    await expect(cardLogo).toHaveAttribute('src', /\.card\.webp$/);
    for (const logo of [heroLogo, cardLogo]) {
      await logo.scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          logo.evaluate(
            (image: HTMLImageElement) =>
              image.complete && image.naturalWidth > 0
          )
        )
        .toBe(true);
    }
    await page.goto('/plans/chatgpt/');
    await expect(page.locator('.collection-intro img')).toHaveAttribute(
      'src',
      /\.small\.webp$/
    );
    await page
      .getByRole('link', { name: 'ChatGPT plan details', exact: true })
      .first()
      .click();
    const detailLogo = page.locator('.product-logo.large img');
    await expect(detailLogo).toHaveAttribute('src', /\.card\.webp$/);
    await expect
      .poll(() =>
        detailLogo.evaluate(
          (image: HTMLImageElement) => image.complete && image.naturalWidth > 0
        )
      )
      .toBe(true);
  }
});

test('expanded collections have distinct guidance, local social previews and accurate quote tables', async ({
  page,
  request,
}) => {
  for (const slug of Object.keys(collectionContent)) {
    await page.goto(`/plans/${slug}/`);
    await expect(
      page.getByRole('region', { name: `${slug} buying guide`, exact: true })
    ).toBeVisible();
    await expect(
      page
        .locator('.collection-buying-guide h3[lang="ur-Latn"]')
        .filter({ hasText: 'confirm karna chahiye' })
    ).toBeVisible();
    await expect(
      page
        .locator('.collection-buying-guide p[lang="ur-Latn"]')
        .filter({ hasText: 'PKR price' })
        .first()
    ).toBeVisible();
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      `https://aitoolspk.tech/plans/${slug}/`
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      `https://aitoolspk.tech/og/collections/${slug}.png`
    );
    const image = await request.get(`/og/collections/${slug}.png`);
    expect(image.status()).toBe(200);
    expect(image.headers()['content-type']).toContain('image/png');
  }
  await page.goto('/plans/gemini/');
  const plan = catalog.find((p) => p.id === 'PK-8F188B26F1CE')!;
  // The row is found by its plan name, not its id: indexable pages no longer
  // print the catalogue id, and this test should fail if one comes back.
  const row = page
    .locator('.plan-comparison tr')
    .filter({ hasText: plan.name })
    .first();
  for (
    let remaining = 3;
    (await row.count()) === 0 && remaining > 0;
    remaining--
  ) {
    await page.getByRole('link', { name: 'Next page', exact: true }).click();
  }
  await page.locator('.plan-comparison summary').click();
  await expect(row).toContainText('PKR 7,370');
  await expect(row).toContainText('full warranty');
  await expect(row).not.toContainText(plan.id);
  // The first link in the row is the exact plan; the price cell additionally
  // carries an outbound link to the vendor's own site.
  expect(await row.locator('a').first().getAttribute('href')).toBe(
    `/tool/${plan.slug}/`
  );
  const vendor = row.locator('td.comparison-price a[href^="https://"]');
  if ((await vendor.count()) > 0)
    await expect(vendor.first()).toHaveAttribute('rel', /noopener/);
});

test('all ten buying guides are discoverable with factual dates, schema and native cross-links', async ({
  page,
  request,
}) => {
  await page.goto('/guides/');
  await expect(page.locator('.document section h2 a')).toHaveCount(
    guides.length
  );
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).not.toMatch(/^Host:/im);
  expect(robots).toContain('Sitemap: https://aitoolspk.tech/sitemap.xml');
  const sitemapEntries = sitemap.match(/<url>[\s\S]*?<\/url>/g) || [];
  expect(sitemapEntries.length).toBeGreaterThan(100);
  for (const entry of sitemapEntries)
    expect(entry).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
  const navigation = await (await request.get('/llms.txt')).text();
  expect(navigation).not.toContain('/tool/');
  for (const guide of extraGuides) {
    await page.goto(`/guides/${guide.slug}/`);
    await expect(page.locator('h1')).toHaveText(guide.title);
    expect(sitemap).toContain(
      `<loc>https://aitoolspk.tech/guides/${guide.slug}/</loc>`
    );
    expect(navigation).toContain(`/guides/${guide.slug}/`);
    const schema = (
      await page.locator('script[type="application/ld+json"]').allTextContents()
    ).map((s) => JSON.parse(s));
    const article = schema.find((s) => s['@type'] === 'Article');
    // `dateModified` is the newer of the recorded check date and the last
    // commit, so it must be a real ISO date no older than the check date.
    expect(article.dateModified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(article.dateModified >= guide.checked).toBe(true);
    expect(
      schema.some((s) =>
        ['FAQPage', 'HowTo', 'AggregateRating'].includes(s['@type'])
      )
    ).toBe(false);
  }
});

test('About, editorial policy and contact publish only supplied business contact details', async ({
  page,
}) => {
  for (const path of ['/about/', '/editorial-policy/', '/contact/']) {
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);
    // The published address hello@aitoolspk.tech has no mailbox behind it: the
    // domain carries no MX record, so every message to it bounced. The link was
    // removed rather than left as an invitation that cannot be answered, which
    // means no page may publish a mailto link at all and the Organization node
    // must not declare an email it cannot receive.
    const mailto = await page
      .locator('a[href^="mailto:"]')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
    expect(mailto).toEqual([]);
    const schema = (
      await page.locator('script[type="application/ld+json"]').allTextContents()
    ).map((s) => JSON.parse(s));
    const org = schema.find((s) => s['@type'] === 'Organization');
    expect(org.contactPoint.telephone).toBe('+923714549245');
    expect(org.email).toBeUndefined();
    expect(org.contactPoint.email).toBeUndefined();
    expect(org.address).toBeUndefined();
    // Only profiles that resolve are declared. A social placeholder would be a
    // false identity claim, so nothing beyond the two public GitHub records the
    // site actually owns may appear here.
    expect(org.sameAs).toEqual([
      'https://github.com/omiijutt120/aitoolspk',
      'https://github.com/omiijutt120',
    ]);
    expect(schema.filter((s) => s['@type'] === 'BreadcrumbList')).toHaveLength(
      1
    );
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(result.violations).toEqual([]);
  }
});

test('new content fits phone, tablet and desktop with a keyboard-operable comparison table', async ({
  page,
}) => {
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [
      '/',
      '/price-index/',
      '/plans/chatgpt/',
      '/category/design/',
      '/about/',
      '/guides/subscriptions-vs-api-credits/',
    ]) {
      await page.goto(path);
      if (path === '/plans/chatgpt/') {
        await page.locator('.plan-comparison summary').focus();
        await page.keyboard.press('Enter');
        await expect(page.locator('.plan-comparison table')).toBeVisible();
      }
      if (path === '/plans/chatgpt/' || path === '/price-index/') {
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
          .analyze();
        expect(results.violations).toEqual([]);
      }
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1
        ),
        `${path} at ${width}px`
      ).toBe(true);
    }
  }
});

test('the price index lists every collection once with a starting price and an indexable or WhatsApp link', async ({
  page,
}) => {
  // A3: non-AI parents list separately below the AI index tables.
  const slugs = new Set(
    catalog
      .filter(
        (p) => p.approval !== 'excluded' && p.brandSlug !== 'highlands-coffee'
      )
      .map(collectionSlug)
  );
  await page.goto('/price-index/');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://aitoolspk.tech/price-index/'
  );
  await expect(page.locator('h1')).toHaveCount(1);
  const rows = page.locator(
    '#all-tools ~ .comparison-scroll tbody tr[id^="tool-"]:not(#tool-highlands-coffee)'
  );
  await expect(rows).toHaveCount(slugs.size);
  const hrefs = await rows
    .locator('th a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
  expect(new Set(hrefs).size).toBe(slugs.size);
  // Indexable collections link to /plans/<slug>/; non-indexable parents
  // carry a WhatsApp enquiry instead of a noindex link (2026-12-31).
  let plansLinks = 0;
  for (const href of hrefs) {
    if (href!.startsWith('/plans/')) {
      plansLinks++;
      expect(href).toMatch(/^\/plans\/[a-z0-9-]+\/$/);
      expect(slugs.has(href!.split('/')[2])).toBe(true);
    } else {
      expect(href).toMatch(/^https:\/\/wa\.me\/923714549245\?text=/);
    }
  }
  expect(plansLinks).toBeGreaterThan(0);
  const schema = (
    await page.locator('script[type="application/ld+json"]').allTextContents()
  )
    .map((text) => JSON.parse(text))
    .find((item) => item['@type'] === 'CollectionPage');
  expect(schema.mainEntity.numberOfItems).toBe(plansLinks);
  expect(schema.dateModified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});
