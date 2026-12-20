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

test('all four collection snippet overrides carry the payment line', () => {
  const overrides = source.slice(
    source.indexOf('const collectionSeoOverrides'),
    source.indexOf('const paymentCollections')
  );
  const descriptions = [...overrides.matchAll(/description:\s*\n?\s*'([^']+)'/g)].map(
    (m) => m[1]
  );
  assert.equal(descriptions.length, 4);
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

test('generic priority-collection meta tail carries the payment line', () => {
  assert.ok(
    source.includes('paymentCollections.has(slug)') &&
      source.includes(`. ${PAYMENT_LINE}.`),
    'priority-collection tail no longer states Easypaisa/JazzCash payment'
  );
});

test('Canva title matches observed demand phrasing', () => {
  assert.ok(
    source.includes("title: 'Canva Pro Price in Pakistan: 1 Month from PKR 72'"),
    'Canva override title drifted from "Canva Pro price in Pakistan" demand'
  );
});
