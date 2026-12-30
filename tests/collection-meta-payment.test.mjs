import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/*
 * Regression guard for META-CTR-PAYMENT-12 (2026-12-19), updated for the
 * catalog migration 2026-12-29.
 *
 * Payment without an international card is the documented buyer blocker
 * in this market, so every collection snippet must carry the
 * Easypaisa/JazzCash line. Snippets now derive from the hero SKU at
 * build time (no hardcoded overrides), and the generic tail keeps the
 * payment line for collections without a hero.
 */
const source = readFileSync('src/app/plans/[slug]/page.tsx', 'utf8');
const PAYMENT_LINE = 'Pay via Easypaisa/JazzCash, no card needed';

test('hero collection snippets carry the payment line', () => {
  assert.doesNotMatch(source, /collectionSeoOverrides/);
  assert.match(
    source,
    /Pay via Easypaisa\/JazzCash, no card needed — confirm before paying\./
  );
  assert.match(source, /hero\.price\.toLocaleString\('en-PK'\)/);
});

test('generic collection meta tail carries the payment line for every collection', () => {
  // Extended 2026-12-21 from the priority collections to all collections:
  // no slug gate.
  assert.ok(
    !source.includes('paymentCollections') &&
      source.includes(`}. ${PAYMENT_LINE}.`),
    'collection tail no longer states Easypaisa/JazzCash payment for all collections'
  );
  // Observed demand phrasing leads the Netflix and Canva titles, with the
  // price still derived from the catalog hero.
  assert.match(source, /'Netflix Packages'/);
  assert.match(source, /'Canva Pro'/);
  assert.doesNotMatch(source, /TradingView Price in Pakistan: PKR 827/);
  assert.doesNotMatch(source, /Canva Pro Price in Pakistan: PKR 1,224/);
});
