import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  productSpecificFaqs,
  VERIFIED_PAYMENT_ANSWER,
} from '../src/lib/product-keywords-faq.ts';

/*
 * Regression guard for T-08-PRODUCT-PAYMENT-FAQ (2026-12-18), updated
 * for the catalog migration 2026-12-29.
 *
 * Owner-confirmed payment methods (Easypaisa/JazzCash in Pakistan,
 * Binance for international clients, confirmed 2026-12-13) must be
 * stated on every product page. The quota FAQ shards that once carried
 * stale "not stated" answers are retired; fact FAQs and the visible
 * "How to pay" section carry the verified answer. Account title, fees,
 * delivery and refund specifics were never provided and must not be
 * invented.
 */
const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));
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

test('fact FAQs never emit a not-stated payment answer', () => {
  const samples = [
    catalog.find((p) => p.brandSlug === 'chatgpt'),
    catalog.find((p) => /veo/i.test(p.name)),
    catalog.find((p) => p.brandSlug === 'netflix'),
    catalog.find((p) => p.stock === 'out-of-stock'),
  ];
  for (const p of samples) {
    assert.ok(p, 'sample product exists');
    const faqs = productSpecificFaqs(p);
    assert.ok(
      faqs.some((faq) => faq.a.includes('Easypaisa')),
      `${p.id}: payment FAQ present`
    );
    for (const faq of faqs)
      assert.doesNotMatch(
        faq.a,
        STALE_PAYMENT,
        `${p.id}: stale payment answer in "${faq.q}"`
      );
  }
  // Catalog-wide: every product's payment FAQ is the verified answer.
  for (const p of catalog) {
    const payment = productSpecificFaqs(p).find((f) => f.topic === 'payment');
    assert.equal(payment.a, VERIFIED_PAYMENT_ANSWER, p.id);
  }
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
