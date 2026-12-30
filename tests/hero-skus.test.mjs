import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/*
 * SEO reset P0 (2026-12-22): hero prices lead titles/snippets/cards, so a
 * hero figure that drifts from the catalog would advertise a price the
 * seller never quoted. Every hand-curated hero must match its catalog row
 * exactly; outlier ranges must not return to priority titles/intros.
 */
const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));
const heroSource = readFileSync('src/lib/hero-skus.ts', 'utf8');
const plansSource = readFileSync('src/app/plans/[slug]/page.tsx', 'utf8');

test('hand-curated hero SKUs match catalog rows exactly', () => {
  const entries = [
    ...heroSource.matchAll(
      /productId: '(PK-[A-Z0-9]+)',\s*\n\s*label: '[^']+',\s*\n\s*price: (\d+),[\s\S]*?quoteDate: '([\d-]+)'/g
    ),
  ];
  assert.equal(entries.length, 12, '12 hand-curated hero SKUs (TradingView removed in migration)');
  for (const [, id, price, quoteDate] of entries) {
    const row = catalog.find((p) => p.id === id);
    assert.ok(row, `${id} exists in catalog`);
    assert.equal(row.price, Number(price), `${id} price matches catalog`);
    assert.equal(row.date, quoteDate, `${id} quote date matches catalog`);
    assert.equal(row.approval, 'approved', `${id} is an approved row`);
    assert.equal(row.stock, 'in-stock', `${id} hero is in stock`);
    assert.equal(row.purchasable, true, `${id} hero is purchasable`);
  }
});

test('priority titles lead with hero price, not outlier ranges', () => {
  assert.doesNotMatch(plansSource, /PKR 112–96,936/);
  assert.doesNotMatch(plansSource, /typical PKR 35,578/);
  assert.doesNotMatch(plansSource, /collectionSeoOverrides/);
  // Titles are derived from the hero SKU at build time; the hero figures
  // themselves are pinned to catalog rows by the test above.
  assert.match(
    plansSource,
    /\$\{titleName\} Price in Pakistan: PKR \$\{hero\.price\.toLocaleString\('en-PK'\)\}\/\$\{hero\.period\}/
  );
  for (const stale of ['PKR 2,917', 'PKR 1,444', 'PKR 4,250', 'PKR 3,192', 'PKR 1,224', 'From PKR 400'])
    assert.ok(!plansSource.includes(stale), `stale hero figure ${stale}`);
});
