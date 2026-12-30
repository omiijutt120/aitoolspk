import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { applyCatalogUpdates } from '../scripts/catalog-updates.mjs';
import { whatsappUrl } from '../src/lib/commerce.mjs';

/*
 * Catalog migration 2026-12-29 replaced the catalog wholesale; the old
 * Gemini consolidation ids no longer exist and data/catalog-updates.json
 * is empty. The update/consolidation mechanism itself is still guarded
 * here with synthetic rows, and the committed file must stay applicable
 * to the committed catalog (prebuild runs it on every build).
 */
const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));
const updates = JSON.parse(readFileSync('data/catalog-updates.json', 'utf8'));

const row = (id, extra = {}) => ({
  id,
  slug: id.toLowerCase(),
  name: 'Example Pro',
  brand: 'Example',
  brandSlug: 'example',
  category: 'ai-chat',
  price: 800,
  duration: '18 months',
  warranty: 'Not specified',
  access: 'Access is confirmed on WhatsApp before payment',
  credits: '',
  stock: 'in-stock',
  approval: 'approved',
  description: 'Example listing.',
  date: '2026-12-29',
  logo: null,
  purchasable: true,
  risk: false,
  renewal: 'Manual renewal.',
  ...extra,
});
const keep = 'PK-AAAAAAAAAAAA';
const mergedIds = ['PK-BBBBBBBBBBBB', 'PK-CCCCCCCCCCCC'];
const fixture = [row(keep), ...mergedIds.map((id) => row(id))];
const fixtureUpdates = {
  products: {
    [keep]: {
      price: 1200,
      warranty: 'Full seller warranty (18 months)',
      date: '2026-12-29',
    },
  },
  consolidations: { [keep]: mergedIds },
};

test('consolidation keeps one plan and excludes merged duplicates', () => {
  const result = applyCatalogUpdates(fixture, fixtureUpdates);
  const active = result.filter((p) => p.approval === 'approved');
  assert.equal(active.length, 1);
  const product = active[0];
  assert.equal(product.id, keep);
  assert.equal(product.price, 1200);
  assert.equal(product.warranty, 'Full seller warranty (18 months)');
  const message = new URL(whatsappUrl(product, 'confirm')).searchParams.get(
    'text'
  );
  for (const expected of ['1,200', product.warranty, product.id, product.duration])
    assert.ok(message.includes(expected));
  for (const id of mergedIds) {
    const merged = result.find((p) => p.id === id);
    assert.equal(merged.approval, 'excluded');
    assert.equal(merged.purchasable, false);
  }
});

test('owner updates remain idempotent and cannot approve products or add supplier fields', () => {
  assert.deepEqual(applyCatalogUpdates(catalog, updates), catalog);
  assert.deepEqual(
    applyCatalogUpdates(applyCatalogUpdates(catalog, updates), updates),
    catalog
  );
  const product = fixture[0];
  for (const patch of [
    { price: 0 },
    { price: 1200 },
    { approval: 'approved' },
    { CostPKR: 1 },
  ])
    assert.throws(() =>
      applyCatalogUpdates([product], { products: { [keep]: patch } })
    );
  assert.throws(
    () =>
      applyCatalogUpdates([product], {
        products: { unknown: { price: 1200, date: '2026-12-29' } },
      }),
    /Unknown/
  );
});

test('reimported and previously approved duplicate variants cannot reappear as purchasable', () => {
  const result = applyCatalogUpdates(fixture, fixtureUpdates);
  assert.deepEqual(applyCatalogUpdates(result, fixtureUpdates), result);
  for (const p of result.filter((p) => mergedIds.includes(p.id))) {
    assert.equal(p.approval, 'excluded');
    assert.equal(p.purchasable, false);
  }
});
