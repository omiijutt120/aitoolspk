import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { collectionFacts, priceBasis } from '../src/lib/collection-facts.ts';
import { collectionSlug } from '../src/lib/catalog-identity.mjs';

/*
 * Headline figures must come from approved rows.
 *
 * A pending row is an unverified offer whose detail page is deliberately
 * noindex. When it also set the collection floor, Microsoft advertised a
 * PKR 7 range start from a pending Hotmail account and Claude a PKR 415
 * floor against a PKR 5,268 cheapest approved row. Pending rows stay listed
 * and counted; they do not set the typical, range or term-band figures.
 * groupCollections itself is not node-importable (extensionless Next
 * imports), so its basis rule is guarded by source check plus the built
 * HTML assertions below, mirroring price-consistency.test.mjs.
 */
const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8')).filter(
  (p) => p.approval !== 'excluded'
);
const rowsFor = (slug) => catalog.filter((p) => collectionSlug(p) === slug);
const median = (prices) => {
  const sorted = [...prices].sort((a, b) => a - b);
  const mid = Math.floor((sorted.length - 1) / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[mid] + sorted[mid + 1]) / 2)
    : sorted[mid];
};

test('price basis is approved rows, falling back to listed rows', () => {
  for (const slug of new Set(catalog.map(collectionSlug))) {
    const rows = rowsFor(slug);
    const approved = rows.filter((p) => p.approval === 'approved');
    assert.deepEqual(
      priceBasis(rows).map((p) => p.id ?? p.slug),
      (approved.length ? approved : rows).map((p) => p.id ?? p.slug),
      slug
    );
  }
});

test('microsoft headline figures come from the migrated catalog rows', () => {
  // Migration 2026-12-29 + parent fix 2026-12-30: 23 Microsoft rows
  // (19 + 3 Windows + 1 Admin MS365 fragments merged in), all approved;
  // the old PKR 7 pending account is gone with the old catalog.
  const basis = priceBasis(rowsFor('microsoft'));
  const prices = basis.map((p) => p.price);
  assert.equal(prices.length, 23);
  assert.equal(Math.min(...prices), 460);
  assert.equal(median(prices), 1480);
  assert.equal(Math.max(...prices), 5350);
});

test('groupCollections feeds prices and bands from the approved basis', () => {
  const source = readFileSync('src/lib/collections.ts', 'utf8');
  assert.match(source, /slugsWithApproved/);
  assert.match(source, /if \(inBasis\(p\)\) \{/);
});

test('licence-like terms do not become a per-30-day figure', () => {
  const microsoft = rowsFor('microsoft');
  const facts = collectionFacts(microsoft);
  assert.equal(facts.cheapest.plan.price, 460);
  // The yearly pick is a real 12-month-scale row, never a permanent
  // licence key divided by an absurd term.
  assert.ok(facts.yearly.months <= 36);
  assert.ok(facts.yearly.perMonth > 10);
  assert.equal(facts.count, microsoft.length);
  assert.equal(facts.stated + facts.unstated, microsoft.length);
  // Synthetic guard: a 100-year key must not become the yearly pick.
  const plan = (price, duration, index) => ({
    id: `fixture-${index}`,
    name: 'Fixture',
    slug: `fixture-${index}`,
    price,
    duration,
    warranty: 'full warranty',
    approval: 'approved',
  });
  const synthetic = collectionFacts([
    plan(1383, '100 years', 1),
    plan(720, '1 year', 2),
    plan(660, '1 month', 3),
  ]);
  assert.equal(synthetic.yearly.plan.price, 720);
  assert.ok(synthetic.yearly.perMonth > 10);
});

test('no collection renders a sub-PKR-10 per-30-day figure', () => {
  // Canva live 2026-12-23: the PKR 14 three-year gift slot divided by its
  // term rendered "about PKR 0 per 30 days" and was labelled the cheapest
  // twelve-month row. The listing keeps its recorded price; the derived
  // per-30-day pick must be a real row, and the label must not claim a
  // twelve-month term for 18/24/36-month rows.
  for (const slug of new Set(catalog.map(collectionSlug))) {
    const facts = collectionFacts(rowsFor(slug));
    if (facts?.yearly) {
      assert.ok(facts.yearly.perMonth >= 10, slug);
    }
  }
  const canva = collectionFacts(rowsFor('canva'));
  assert.ok(canva.yearly.plan.price > 14);
  assert.ok(canva.yearly.perMonth >= 10);
  const guide = readFileSync('src/components/collection-guide.tsx', 'utf8');
  assert.doesNotMatch(guide, /cheapest twelve-month row/);
});

test('built pages show term-separated cursor and approved microsoft figures', (t) => {
  if (!existsSync('out/plans/microsoft/index.html')) {
    t.skip('export not built');
    return;
  }
  const microsoft = readFileSync('out/plans/microsoft/index.html', 'utf8');
  assert.doesNotMatch(microsoft, /priced from PKR 7 to/);
  const cursor = readFileSync('out/plans/cursor/index.html', 'utf8');
  // The Cursor Pro hero row lives in the Cursor collection, so title,
  // most-buyable box and guide all say the migrated hero price.
  const cursorText = cursor.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(cursorText, /Cursor price in Pakistan: PKR 5,290\/month/);
  assert.match(cursorText, /Is there a Cursor Pro monthly plan listed here\? Yes/);
  assert.doesNotMatch(cursorText, /No Cursor Pro monthly listing/);
  const home = readFileSync('out/index.html', 'utf8');
  assert.doesNotMatch(home, /Range PKR 7–/);
});
