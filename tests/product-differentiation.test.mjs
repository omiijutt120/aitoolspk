import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/*
 * T-03 differentiation batch 01 covered 8 "ChatGPT Pro $500" listings
 * from the pre-migration catalog. Those rows were removed in the catalog
 * migration 2026-12-29, so the batch is empty and product pages render
 * catalog-fact FAQs. Any future batch entry must still satisfy the same
 * invariants: real catalog row, distinct intro stating the catalog
 * price, specific FAQs with the verified payment answer.
 */
const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));
const byId = new Map(catalog.map((p) => [p.id, p]));
const diff = JSON.parse(
  readFileSync('data/seo/product-differentiation.json', 'utf8')
);
const page = readFileSync('src/app/tool/[slug]/page.tsx', 'utf8');
const entries = Object.entries(diff.products);

test('differentiation batch only covers rows that exist in the catalog', () => {
  for (const [id] of entries) {
    const p = byId.get(id);
    assert.ok(p, `${id} exists in catalog`);
    assert.equal(p.approval, 'approved');
  }
  // No stale pre-migration ids may linger.
  assert.equal(entries.length, 0);
  const lib = readFileSync('src/lib/product-differentiation.ts', 'utf8');
  assert.match(lib, /if \(!entry\) return null;/);
});

test('every intro is distinct and states the catalog price', () => {
  const intros = entries.map(([, v]) => v.intro);
  assert.equal(new Set(intros).size, intros.length);
  for (const [id, v] of entries) {
    const p = byId.get(id);
    assert.ok(
      v.intro.includes(`PKR ${p.price.toLocaleString('en-US')}`),
      `${id} intro states catalog price`
    );
  }
});

test('pruned FAQs: specific, no boilerplate non-answers, payment verified', () => {
  const answerSets = new Set();
  for (const [id, v] of entries) {
    assert.ok(v.faqs.length >= 5 && v.faqs.length <= 10, `${id} FAQ count`);
    answerSets.add(v.faqs.map((f) => f.a).join('|'));
    for (const f of v.faqs) {
      assert.doesNotMatch(f.a, /not stated in the listing/i);
      assert.ok(f.q.length > 10 && f.a.length > 40, `${id} FAQ substance`);
    }
    const payment = v.faqs.find((f) => f.topic === 'payment');
    assert.match(payment.a, /Easypaisa or JazzCash/);
    assert.match(payment.a, /Binance/);
    const price = v.faqs.find((f) => f.topic === 'price');
    assert.ok(
      price.a.includes(`PKR ${byId.get(id).price.toLocaleString('en-US')}`)
    );
  }
  assert.equal(answerSets.size, entries.length, 'no two pages share an FAQ answer set');
});

test('template renders override intro, comparison and FAQs; schema matches', () => {
  assert.match(page, /differentiationFor\(p\.id\)/);
  assert.match(page, /differentiation\s*\?\s*differentiation\.intro/);
  assert.match(page, /Compare the \{groupSiblings\.length\} listings/);
  // Visible FAQs and FAQPage JSON-LD are fed from the same array;
  // non-batch products use product-specific fact FAQs.
  assert.match(page, /const faqs = differentiation\s*\?\s*differentiation\.faqs/);
  assert.match(page, /const visibleFaqs = faqs;/);
  assert.match(page, /productSpecificFaqs\(p\)/);
});

test('catalog approval counts after migration', () => {
  assert.equal(catalog.length, 1138);
  assert.equal(catalog.filter((p) => p.approval === 'approved').length, 1138);
  assert.equal(catalog.filter((p) => p.approval !== 'approved').length, 0);
});
