import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/*
 * Regression guard for META-CTR-PAYMENT-12 (2026-12-19).
 *
 * Payment without an international card is the documented buyer blocker
 * (demand research 2026-12-10), and the Easypaisa/JazzCash answer was live
 * on-page for all 12 priority collections (PR #37/#38) — but 0 of the 12
 * meta descriptions mentioned it, so the search snippet stayed silent on
 * the main differentiator. The four snippet overrides and the generic
 * priority-collection tail must keep the payment line, within the
 * 160-character snippet budget.
 */
const source = readFileSync('src/app/plans/[slug]/page.tsx', 'utf8');
const PAYMENT_LINE = 'Pay via Easypaisa/JazzCash, no card needed';

test('all collection snippet overrides carry the payment line', () => {
  const overrides = source.slice(
    source.indexOf('const collectionSeoOverrides'),
    source.indexOf('// Every collection states')
  );
  const descriptions = [...overrides.matchAll(/description:\s*\n?\s*'([^']+)'/g)].map(
    (m) => m[1]
  );
  assert.equal(descriptions.length, 13); // SEO reset P0: 13 hero overrides
  for (const description of descriptions) {
    assert.ok(
      description.includes(PAYMENT_LINE),
      `override description missing payment line: ${description}`
    );
    assert.ok(
      description.length <= 160,
      `override description over 160 chars (${description.length}): ${description}`
    );
    assert.ok(
      description.includes('confirm') && description.includes('before paying'),
      `override description lost confirm-before-paying: ${description}`
    );
  }
});

test('generic collection meta tail carries the payment line for every collection', () => {
  // Extended 2026-12-21 from the 12 priority collections to all collections
  // (TradingView, GSC position 19, was the verified gap): no slug gate.
  assert.ok(
    !source.includes('paymentCollections') &&
      source.includes(`}. ${PAYMENT_LINE}.`),
    'collection tail no longer states Easypaisa/JazzCash payment for all collections'
  );
  assert.ok(
    source.includes("title: 'TradingView Price in Pakistan: PKR 827/month'"),
    'TradingView override title drifted'
  );
  assert.ok(
    source.includes("title: 'Netflix Packages Price in Pakistan: From PKR 400'"),
    'Netflix title drifted from observed "netflix packages price in pakistan" demand'
  );
});

test('Canva title matches observed demand phrasing', () => {
  assert.ok(
    source.includes("title: 'Canva Pro Price in Pakistan: PKR 1,224/year'"),
    'Canva override title drifted from "Canva Pro price in Pakistan" demand'
  );
});
