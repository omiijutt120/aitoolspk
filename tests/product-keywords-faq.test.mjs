import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  productFaqsFor,
  productKeywordsFor,
  productPrimaryKeyword,
  productSpecificFaqs,
} from '../src/lib/product-keywords-faq.ts';

/*
 * Quota keyword/FAQ maps retired in the catalog migration 2026-12-29.
 *
 * The old maps (100+ keywords / exactly 70 template FAQs per product)
 * described the pre-migration catalog and must NOT be regenerated for
 * the new one — templated quota content is what the indexing shrink
 * removed. Product pages render catalog-fact FAQs instead; these tests
 * pin the retirement and the fact-FAQ invariants that replaced the
 * quota coverage (price accuracy, payment answer, no invented facts).
 */
const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));

test('catalog counts after migration: 1138 variants, all approved', () => {
  assert.equal(catalog.length, 1138);
  const counts = {};
  for (const p of catalog) counts[p.approval] = (counts[p.approval] || 0) + 1;
  assert.equal(counts.approved, 1138);
  assert.equal(counts.pending ?? 0, 0);
  assert.equal(counts.excluded ?? 0, 0);
  assert.equal(catalog.filter((p) => p.stock === 'in-stock').length, 778);
  assert.equal(catalog.filter((p) => p.stock === 'out-of-stock').length, 360);
});

test('quota keyword/FAQ maps and generator are retired, not regenerated', () => {
  for (const path of [
    'data/seo/product-keywords',
    'data/seo/product-faqs',
    'src/lib/product-keywords-faq-data.ts',
    'scripts/catalog/product-keywords-faq.mjs',
    'scripts/catalog/audit-product-keywords-faq.mjs',
    'scripts/catalog/extend-product-keywords-faq.mjs',
  ])
    assert.equal(existsSync(path), false, `${path} must stay retired`);
  for (const p of catalog.slice(0, 20)) {
    assert.deepEqual(productKeywordsFor(p.id), []);
    assert.equal(productPrimaryKeyword(p.id), null);
    assert.deepEqual(productFaqsFor(p.id), []);
  }
});

test('every product gets specific fact FAQs, not a 70-question template', () => {
  for (const p of catalog) {
    const faqs = productSpecificFaqs(p);
    assert.ok(faqs.length >= 5 && faqs.length <= 8, `${p.id}: ${faqs.length} FAQs`);
    const questions = new Set(faqs.map((f) => f.q.toLowerCase()));
    assert.equal(questions.size, faqs.length, `${p.id}: duplicate FAQ questions`);
    const topics = faqs.map((f) => f.topic);
    for (const topic of ['price', 'payment', 'duration', 'warranty', 'access', 'order'])
      assert.ok(topics.includes(topic), `${p.id}: missing ${topic} FAQ`);
  }
});

test('every PKR amount in a fact FAQ equals the catalog price', () => {
  for (const p of catalog) {
    for (const faq of productSpecificFaqs(p)) {
      for (const m of faq.a.matchAll(/PKR ([\d,]+)/g)) {
        assert.equal(
          Number(m[1].replace(/,/g, '')),
          p.price,
          `${p.id}: answer states PKR ${m[1]} but price is PKR ${p.price} ("${faq.q}")`
        );
      }
    }
  }
});

test('fact FAQs state the verified payment methods and invent no facts', () => {
  for (const p of catalog) {
    const faqs = productSpecificFaqs(p);
    const payment = faqs.find((f) => f.topic === 'payment');
    assert.match(payment.a, /Easypaisa or JazzCash/);
    assert.match(payment.a, /Binance/);
    assert.doesNotMatch(payment.a, /not stated/);
    const warranty = faqs.find((f) => f.topic === 'warranty');
    assert.ok(
      warranty.a.includes(p.warranty),
      `${p.id}: warranty FAQ must state the catalog warranty label`
    );
    const duration = faqs.find((f) => f.topic === 'duration');
    assert.ok(
      duration.a.includes(p.duration),
      `${p.id}: duration FAQ must state the catalog duration`
    );
    const blob = JSON.stringify(faqs).toLowerCase();
    for (const banned of ['sadapay', 'aitoolspak', 'subscheap', 'nexatechcore'])
      assert.ok(!blob.includes(banned), `${p.id}: FAQ mentions ${banned}`);
  }
});

test('SEO validator allows the FAQPage product pages intentionally emit', () => {
  const run = readFileSync('scripts/seo/run.mjs', 'utf8');
  assert.ok(!run.includes("'Review', 'AggregateRating', 'FAQPage'"));
  assert.ok(run.includes("'Review', 'AggregateRating'"));
  assert.ok(run.includes('FAQPage is deliberately NOT blocked'));
});
