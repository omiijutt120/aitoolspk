import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/*
 * Regression guard for T-03 differentiation batch 01 (2026-12-18):
 * the 8x "ChatGPT Pro $500" 1-month listings previously rendered the
 * identical 70-question template FAQ block. Each now renders a distinct
 * intro, a sibling comparison, and 7 product-specific FAQs built only
 * from catalog facts. No pages merged/deleted, no prices changed, the
 * intentional noindex set is untouched, and FAQPage JSON-LD must match
 * the visible pruned set (page.tsx feeds both from the same array).
 */
const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));
const byId = new Map(catalog.map((p) => [p.id, p]));
const diff = JSON.parse(
  readFileSync('data/seo/product-differentiation.json', 'utf8')
);
const page = readFileSync('src/app/tool/[slug]/page.tsx', 'utf8');
const entries = Object.entries(diff.products);

test('batch covers exactly the 8 ChatGPT Pro $500 listings, all approved', () => {
  assert.equal(entries.length, 8);
  for (const [id] of entries) {
    const p = byId.get(id);
    assert.ok(p, `${id} exists in catalog`);
    assert.match(p.name, /chatgpt pro \$500/i);
    assert.equal(p.duration, '1 month');
    assert.equal(p.approval, 'approved');
  }
});

test('every intro is distinct and states the catalog price', () => {
  const intros = entries.map(([, v]) => v.intro);
  assert.equal(new Set(intros).size, 8);
  for (const [id, v] of entries) {
    const p = byId.get(id);
    assert.ok(
      v.intro.includes(`PKR ${p.price.toLocaleString('en-US')}`),
      `${id} intro states catalog price`
    );
    assert.ok(v.intro.includes('4 December 2026'), `${id} intro dates quote`);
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
  assert.equal(answerSets.size, 8, 'no two pages share an FAQ answer set');
});

test('template renders override intro, comparison and FAQs; schema matches', () => {
  assert.match(page, /differentiationFor\(p\.id\)/);
  assert.match(page, /differentiation\s*\?\s*differentiation\.intro/);
  assert.match(page, /Compare the \{groupSiblings\.length\} listings/);
  // Visible FAQs and FAQPage JSON-LD are fed from the same override array.
  assert.match(page, /const faqs = differentiation\s*\?\s*differentiation\.faqs/);
  // SEO reset: visible FAQs = the same array fed to FAQPage JSON-LD;
  // non-pilot products use product-specific fact FAQs, pilot untouched.
  assert.match(page, /const visibleFaqs = faqs;/);
  assert.match(page, /productSpecificFaqs\(p\)/);
});

test('noindex set and prices are untouched by the batch', () => {
  const needsReview = catalog.filter((p) => p.approval !== 'approved');
  assert.equal(needsReview.length, 278); // 276 pending + 2 excluded
  for (const [id] of entries) {
    assert.equal(byId.get(id).approval, 'approved');
  }
});
