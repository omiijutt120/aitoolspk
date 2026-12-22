import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { collectionSlug } from '../src/lib/catalog-identity.mjs';

/*
 * Regression guard for T-08 + COPY-WAVE1 (2026-12-17).
 *
 * The Gemini/Canva/Netflix collection intros once hardcoded all-rows
 * figures and "awaiting commercial verification" wording that contradicted
 * the approved-basis headline on the same page (Gemini intro typical
 * PKR 29,111 vs approved typical PKR 35,578). The payment answer
 * (Easypaisa/JazzCash/Binance, owner-confirmed) was live on the homepage,
 * /faq/, /contact/ and the ChatGPT collection only, so priority-collection
 * landing pages never answered the buyer's first question.
 */
const source = readFileSync('src/app/plans/[slug]/page.tsx', 'utf8');
const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8')).filter(
  (p) => p.approval !== 'excluded'
);

const fmt = (n) => n.toLocaleString('en-US');

function approvedStats(slug) {
  const rows = catalog.filter((p) => collectionSlug(p) === slug);
  const approved = rows.filter((p) => p.approval === 'approved');
  const basis = approved.length ? approved : rows;
  const prices = basis.map((p) => p.price).sort((a, b) => a - b);
  const middle = Math.floor((prices.length - 1) / 2);
  return {
    approved: approved.length,
    pending: rows.length - approved.length,
    min: prices[0],
    max: prices.at(-1),
    median:
      prices.length % 2 === 0
        ? Math.round((prices[middle] + prices[middle + 1]) / 2)
        : prices[middle],
  };
}

test('every collection states the verified payment methods on-page', () => {
  // Extended 2026-12-21 from the 12 priority collections to all collections
  // under the owner's every-product/every-page mandate; TradingView (GSC
  // position 19) was the verified gap. No slug gate may return.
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
    'tradingview',
    'notion',
    'midjourney',
  ]) {
    assert.ok(
      catalog.some((p) => collectionSlug(p) === slug),
      `${slug} is a real collection`
    );
  }
  assert.match(source, /How to pay for \{c\.brand\} in Pakistan/);
  assert.match(source, /pay\s+in PKR via Easypaisa or JazzCash/);
  assert.match(source, /International clients can pay via Binance/);
  // ChatGPT wording (live experiment since 2026-12-13) is preserved.
  assert.match(
    source,
    /Official ChatGPT billing needs a card or app-store payment/
  );
});

test('Gemini, Canva and Netflix intros lead with hero price (SEO reset P0)', () => {
  // 2026-12-22: intros no longer lead with approved-basis median/ceiling
  // outlier figures; they lead with the hero SKU price from hero-skus.ts.
  assert.doesNotMatch(source, /awaiting commercial verification/);
  assert.doesNotMatch(source, /typically PKR 29,111/);
  assert.doesNotMatch(source, /typical PKR 35,578/);
  for (const figure of ['PKR 1,200 for 18 months', 'PKR 1,224 for a 1-year slot', 'PKR 758 for 1 month']) {
    assert.ok(source.includes(figure), `hero intro figure ${figure}`);
  }
});
