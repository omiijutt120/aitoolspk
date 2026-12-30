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
 * "How to pay" section carry the verified answer. Account title and fees
 * were never provided and must not be invented. Owner terms 2026-12-30:
 * Instant Delivery on in-stock plans after payment confirmation, and
 * warranty AND refund within each product's given warranty period
 * (no-warranty variants carry neither) — asserted below.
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

test('owner terms: stock-aware delivery and warranty/refund FAQs', () => {
  for (const p of catalog) {
    const faqs = productSpecificFaqs(p);
    const delivery = faqs.find((f) => f.topic === 'delivery');
    assert.ok(delivery, `${p.id}: delivery FAQ present`);
    if (p.stock === 'out-of-stock') {
      assert.match(delivery.a, /out of stock/i, p.id);
      assert.doesNotMatch(delivery.a, /Instant Delivery:/, p.id);
    } else if (p.stock === 'unconfirmed') {
      assert.match(delivery.a, /confirmed on WhatsApp first/i, p.id);
    } else {
      assert.match(delivery.a, /Instant Delivery/, p.id);
    }
    const warranty = faqs.find((f) => f.topic === 'warranty');
    if (/no warranty/i.test(p.warranty)) {
      assert.match(warranty.a, /neither warranty nor refund/i, p.id);
    } else {
      assert.match(warranty.a, /warranty.*refund/i, p.id);
    }
    for (const faq of faqs)
      assert.doesNotMatch(faq.a, /No delivery time is guaranteed/i, p.id);
  }
  assert.doesNotMatch(productPage, /No delivery time is\s+guaranteed/);
  assert.match(productPage, /Instant Delivery/);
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
