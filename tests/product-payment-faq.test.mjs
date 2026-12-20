import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildFaqs,
  loadFaqMap,
  VERIFIED_PAYMENT_ANSWER,
} from '../scripts/catalog/product-keywords-faq.mjs';

/*
 * Regression guard for T-08-PRODUCT-PAYMENT-FAQ (2026-12-18).
 *
 * Owner-confirmed payment methods (Easypaisa/JazzCash in Pakistan, Binance
 * for international clients, confirmed 2026-12-13) were live on the
 * homepage, /faq/, /contact/ and the 12 priority collections, but 12/12
 * sampled product pages still answered payment methods as "not stated"
 * because the generated FAQ shards predate the confirmation — and Veo-type
 * pages mentioned Easypaisa nowhere (their payment FAQ slot was replaced by
 * research PAA questions). The loader normalizes the stale shard answers at
 * render time, the generator emits the verified answer for future
 * regeneration, and the product template carries a visible "How to pay"
 * section on every product page. Account title, fees, delivery and refund
 * specifics were never provided and must not be invented.
 */
const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));
const faqsFile = loadFaqMap();
const loader = readFileSync('src/lib/product-keywords-faq.ts', 'utf8');
const generator = readFileSync(
  'scripts/catalog/product-keywords-faq.mjs',
  'utf8'
);
const productPage = readFileSync('src/app/tool/[slug]/page.tsx', 'utf8');

const STALE_PAYMENT =
  /payment methods accepted for this offer are not stated|Which payment methods the seller accepts is (not stated|confirmed)/;

test('verified payment answer states only owner-confirmed methods', () => {
  assert.match(VERIFIED_PAYMENT_ANSWER, /Easypaisa or JazzCash/);
  assert.match(VERIFIED_PAYMENT_ANSWER, /Binance/);
  assert.match(
    VERIFIED_PAYMENT_ANSWER,
    /Confirm the exact plan and price on WhatsApp/
  );
  assert.doesNotMatch(VERIFIED_PAYMENT_ANSWER, /not stated/);
});

test('generator never emits a not-stated payment answer', () => {
  assert.doesNotMatch(generator, STALE_PAYMENT);
  // Fresh builds across brands (incl. a Veo/Gemini product whose payment
  // slot is replaced by research PAA) contain no stale payment wording.
  const samples = [
    catalog.find((p) => p.brand === 'ChatGPT'),
    catalog.find((p) => /veo/i.test(p.name)),
    catalog.find((p) => p.brand === 'Netflix'),
  ];
  for (const p of samples) {
    assert.ok(p, 'sample product exists');
    for (const faq of buildFaqs(p)) {
      assert.doesNotMatch(
        faq.a,
        STALE_PAYMENT,
        `${p.id}: stale payment answer in "${faq.q}"`
      );
    }
  }
});

test('loader normalizes stale shard payment answers catalog-wide', () => {
  // The shards still hold the stale wording; the loader must rewrite every
  // variant so no rendered product FAQ says payment is not stated.
  let staleInShards = 0;
  for (const entry of Object.values(faqsFile.products)) {
    for (const [, , a] of entry.faqs) {
      if (STALE_PAYMENT.test(a)) staleInShards += 1;
    }
  }
  assert.ok(staleInShards > 0, 'shards still carry stale answers to rewrite');
  assert.match(loader, /verifiedPaymentAnswer\(a\)/);
  assert.match(
    loader,
    /The payment methods accepted for this offer are not stated/
  );
  assert.match(
    loader,
    /Which payment methods the seller accepts is not stated/
  );
  assert.match(loader, /Which payment methods the seller accepts is confirmed/);
  assert.match(loader, /Easypaisa or JazzCash/);
  assert.match(loader, /international clients can pay via Binance/);
});

test('loader inserts payment FAQ when research PAA displaced it', () => {
  // Gemini/Veo-type products lost the payment slot to extra brand
  // questions (confirmed live 2026-12-20: 70 FAQs, none mentioning
  // Easypaisa). The loader must insert the verified payment FAQ.
  let missingInShards = 0;
  for (const entry of Object.values(faqsFile.products)) {
    if (!entry.faqs.some(([, , a]) => a.includes('Easypaisa'))) {
      missingInShards += 1;
    }
  }
  assert.ok(missingInShards > 0, 'some products lack a payment FAQ in shards');
  assert.match(loader, /Can I pay with Easypaisa or JazzCash\?/);
  assert.match(loader, /!normalized\.some\(\(faq\) => faq\.a\.includes\('Easypaisa'\)\)/);
});

test('every product page template states how to pay', () => {
  assert.match(productPage, /<h2>How to pay<\/h2>/);
  assert.match(productPage, /payment in Pakistan is via Easypaisa or/);
  assert.match(productPage, /International\s+clients can pay via Binance/);
  assert.match(
    productPage,
    /Confirm the exact plan, price\s+and availability on WhatsApp before paying/
  );
});
