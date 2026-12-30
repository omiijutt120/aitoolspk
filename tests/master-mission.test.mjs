import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  brandDisplayName,
  collectionSlug,
} from '../src/lib/catalog-identity.mjs';
import { productSearchCopy } from '../src/lib/seo-publication.mjs';

/*
 * Master mission 2026-12-23 regression guards. Each test pins a defect the
 * A/B/C/D audits found live, so a later edit cannot silently restore it.
 */
const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));
const listed = catalog.filter((p) => p.approval !== 'excluded');
const read = (path) => readFileSync(path, 'utf8');

test('every hand-curated hero routes to its own collection', () => {
  const heroSource = read('src/lib/hero-skus.ts');
  const entries = [
    ...heroSource.matchAll(
      /^  (\w+): \{\n    productId: '(PK-[A-Z0-9]+)',/gm
    ),
  ];
  assert.equal(entries.length, 12, '12 hand-curated heroes');
  for (const [, slug, id] of entries) {
    const row = catalog.find((p) => p.id === id);
    assert.ok(row, `${id} exists`);
    assert.equal(
      collectionSlug(row),
      slug,
      `${slug} hero ${id} must live in /plans/${slug}/, not /plans/${collectionSlug(row)}/`
    );
  }
  // The Cursor defect specifically: the API-credit Pro hero routes to the
  // Cursor collection, not the API collection or an Ultra/redeem row.
  const cursor = catalog.find((p) => p.id === 'PK-62623C2DDFD1');
  assert.equal(collectionSlug(cursor), 'cursor');
  assert.equal(cursor.price, 5290);
});

test('product titles are short, unique and price-led; metas fit 160', () => {
  const copies = listed.map((p) => productSearchCopy(p, listed));
  const titles = copies.map((c) => c.title);
  assert.equal(new Set(titles).size, titles.length, 'zero duplicate titles');
  const rendered = titles.map((t) => t.length + ' | Ai Tools PK'.length);
  const over = rendered.filter((length) => length > 65).length;
  // Four identical-fact twins need a listing-ID distinguisher and land at
  // 66-67; uniqueness wins over the length target for those only.
  assert.ok(over <= 4, `${over} titles over 65 rendered characters`);
  assert.ok(Math.max(...rendered) <= 67, 'no title past 67 rendered chars');
  for (const copy of copies) {
    assert.match(copy.title, /PKR [\d,]+\//, copy.title);
    assert.ok(copy.description.length <= 160, copy.description);
  }
});

test('brand entity is Ai Tools PK with AiToolsPk as alternate name', () => {
  const layout = read('src/app/layout.tsx');
  assert.match(layout, /template: '%s \| Ai Tools PK'/);
  assert.match(layout, /name: 'Ai Tools PK',\n            alternateName: 'AiToolsPk'/);
  assert.match(layout, /alternateName: \['AiToolsPk', 'aitoolspk\.tech'\]/);
  assert.match(read('src/lib/seo.tsx'), /siteName: 'Ai Tools PK'/);
  assert.match(read('src/components/header.tsx'), /aria-label="Ai Tools PK home"/);
  const manifest = JSON.parse(read('public/site.webmanifest'));
  assert.equal(manifest.name, 'Ai Tools PK');
  for (const path of [
    'src/app/layout.tsx',
    'src/lib/seo.tsx',
    'src/components/header.tsx',
    'scripts/generate-discovery-assets.mjs',
  ])
    assert.doesNotMatch(read(path), /AiToolsPak/, path);
});

test('zero-approved collections are noindex and out of the sitemap', () => {
  // Migrated catalog: every row is approved, so no collection is
  // zero-approved today; the gate must remain for future pending rows.
  const bySlug = new Map();
  for (const p of listed) {
    const rows = bySlug.get(collectionSlug(p)) ?? [];
    rows.push(p);
    bySlug.set(collectionSlug(p), rows);
  }
  for (const [slug, rows] of bySlug)
    assert.ok(
      rows.some((p) => p.approval === 'approved'),
      `${slug} has an approved product`
    );
  assert.match(
    read('src/app/plans/[slug]/page.tsx'),
    /collection\.approvedCount === 0/
  );
  assert.match(read('src/app/sitemap.ts'), /c\.approvedCount > 0/);
});

test('collection brand display names are not raw lowercase labels', () => {
  const bySlug = new Map();
  for (const p of listed)
    if (!bySlug.has(collectionSlug(p))) bySlug.set(collectionSlug(p), p);
  const allowedLowercase = new Set(['n8n', 'iCloud', 'iLovePDF', 'vidIQ', 'iQIYI']);
  for (const [slug, product] of bySlug) {
    if (slug === 'api') continue;
    const display = brandDisplayName(product);
    assert.ok(
      !/^[a-z]/.test(display) || allowedLowercase.has(display),
      `${slug} display brand "${display}" starts lowercase`
    );
  }
  assert.equal(brandDisplayName({ brandSlug: 'mb', brand: 'mb' }), 'MB Bank');
  assert.equal(
    brandDisplayName({ brandSlug: 'amazon-prime', brand: 'amazon prime' }),
    'Amazon Prime'
  );
});

test('quote dates: migrated catalog is one dated snapshot, stock gates purchase', () => {
  // Catalog migration 2026-12-29: every variant carries the migration
  // quote date; purchasability follows stock, never the date alone.
  assert.equal(catalog.length, 1138);
  assert.ok(catalog.every((p) => p.date === '2026-12-29'));
  assert.equal(catalog.filter((p) => p.stock === 'in-stock').length, 778);
  assert.equal(catalog.filter((p) => p.stock === 'out-of-stock').length, 360);
  assert.ok(
    catalog
      .filter((p) => p.stock === 'out-of-stock')
      .every((p) => p.purchasable === false)
  );
  const cursor = catalog.find((p) => p.id === 'PK-62623C2DDFD1');
  assert.equal(cursor.date, '2026-12-29');
  assert.equal(cursor.price, 5290);
});

test('discovery generator has no mojibake and states brand + counts', () => {
  const source = read('scripts/generate-discovery-assets.mjs');
  assert.doesNotMatch(source, /â€|Â·/);
  assert.match(source, /# Ai Tools PK/);
  assert.match(source, /catalog\.length/);
  assert.match(source, /groups\.size/);
});

test('perf/a11y guards: lazy blog logos, dynamic Fuse, single main', () => {
  assert.match(read('src/components/blog-card.tsx'), /eager \? 'eager' : 'lazy'/);
  const browser = read('src/components/catalog-browser.tsx');
  assert.doesNotMatch(browser, /^import Fuse from 'fuse\.js';/m);
  assert.match(browser, /import\('fuse\.js'\)/);
  assert.doesNotMatch(read('src/app/page.tsx'), /<main className="reference-home">/);
  assert.match(read('src/app/page.tsx'), /comparison-scroll/);
});

test('duration table names unlike/inverted floor products', () => {
  const source = read('src/components/collection-cost-answer.tsx');
  assert.match(source, /Cheapest listing/);
  assert.match(source, /row\.band\.floor/);
  assert.match(read('src/lib/collections.ts'), /floor: \{ name: string/);
});
