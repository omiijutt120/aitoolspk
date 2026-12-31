import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { collectionFacts } from '../src/lib/collection-facts.ts';

const plan = (warranty, index) => ({
  id: `fixture-${index}`, name: 'Fixture', slug: `fixture-${index}`,
  price: 100, duration: '1 month', warranty,
});

test('unknown warranty placeholders are not counted as stated coverage', () => {
  const labels = ['Full Warranty (listed; unverified)', 'Not specified', ' unknown ', 'N/A', '-', '', ' No Warranty (listed; unverified) '];
  const facts = collectionFacts(labels.map(plan));
  assert.equal(facts.warrantyStated, 1);
  assert.equal(facts.warrantyNone, 1);
});

test('real Netflix records distinguish labels from unspecified warranty without mutating records', () => {
  const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));
  const netflix = catalog.filter((p) => p.brandSlug === 'netflix');
  const before = JSON.stringify(netflix);
  const facts = collectionFacts(netflix);
  // SEO repair 2026-12-31: warranty labels now state what each name
  // always said — 10 Netflix rows: 7 full warranty, 2 no warranty,
  // 1 confirm on WhatsApp (not counted as stated coverage).
  assert.equal(facts.count, 10);
  assert.equal(facts.warrantyStated, 7);
  assert.equal(facts.warrantyNone, 2);
  assert.equal(JSON.stringify(netflix), before);
});

test('generic warranty labels do not become verified periods in collection prose', () => {
  const source = readFileSync('src/components/collection-guide.tsx', 'utf8');
  assert.doesNotMatch(source, /rows state a seller warranty period/);
  assert.doesNotMatch(source, /leaves' : 'leave'} the field blank/);
  assert.match(source, /rows carry a seller warranty label/);
  // Owner terms 2026-12-30 replaced the old hedging sentence: warranty and
  // refund run within each product's given period; no-warranty rows neither.
  assert.match(source, /warranty and refund both run within it/);
  assert.doesNotMatch(source, /A label alone does not establish/);
});
