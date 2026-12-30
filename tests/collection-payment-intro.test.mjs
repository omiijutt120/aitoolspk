import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { collectionSlug } from '../src/lib/catalog-identity.mjs';

/*
 * Regression guard for T-08 + COPY-WAVE1 (2026-12-17), updated for the
 * catalog migration 2026-12-29.
 *
 * Collection intros once hardcoded all-rows figures and "awaiting
 * commercial verification" wording that contradicted the headline on the
 * same page. Intros and snippets now derive from the hero SKU in
 * src/lib/hero-skus.ts at build time, so a catalog replacement cannot
 * leave stale prices behind. The payment answer (Easypaisa/JazzCash/
 * Binance, owner-confirmed) must stay on every collection page.
 */
const source = readFileSync('src/app/plans/[slug]/page.tsx', 'utf8');
const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8')).filter(
  (p) => p.approval !== 'excluded'
);

test('every collection states the verified payment methods on-page', () => {
  // Extended 2026-12-21 from the priority collections to all collections
  // under the owner's every-product/every-page mandate. No slug gate may
  // return. TradingView has no rows in the migrated catalog and is not a
  // collection any more.
  assert.ok(
    !source.includes('paymentCollections'),
    'payment section is gated to a slug set again'
  );
  for (const slug of [
    'chatgpt',
    'gemini',
    'claude',
    'canva',
    'capcut',
    'elevenlabs',
    'lovable',
    'cursor',
    'perplexity',
    'figma',
    'adobe',
    'netflix',
    'notion',
    'midjourney',
  ]) {
    assert.ok(
      catalog.some((p) => collectionSlug(p) === slug),
      `${slug} is a real collection`
    );
  }
  assert.ok(
    !catalog.some((p) => collectionSlug(p) === 'tradingview'),
    'tradingview rows were removed in the migration'
  );
  assert.match(source, /How to pay for \{c\.brand\} in Pakistan/);
  assert.match(source, /pay\s+in PKR via Easypaisa or JazzCash/);
  assert.match(source, /International clients can pay via Binance/);
  // ChatGPT wording (live experiment since 2026-12-13) is preserved.
  assert.match(
    source,
    /Official ChatGPT billing needs a card or app-store payment/
  );
});

test('collection intros lead with the catalog hero price, never stale figures', () => {
  assert.doesNotMatch(source, /awaiting commercial verification/);
  assert.doesNotMatch(source, /collectionSeoOverrides/);
  // Pre-migration hardcoded hero figures must not return.
  for (const stale of [
    'PKR 2,917',
    'PKR 1,200 for 18 months',
    'PKR 1,224 for a 1-year slot',
    'PKR 758 for 1 month',
    'PKR 4,250',
    'PKR 827',
  ])
    assert.ok(!source.includes(stale), `stale figure ${stale} in plans page`);
  // The intro is built from the collection hero (catalog-derived).
  assert.match(source, /c\.hero\.label\} in Pakistan is listed at \$\{heroPrice\(c\.hero\)\}/);
  assert.match(source, /pay via Easypaisa or JazzCash — no international card needed/);
});
