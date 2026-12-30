import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('src/components/collection-guide.tsx', 'utf8');
const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));

test('collection comparison does not invent different entitlements for equivalent rows', () => {
  // Migrated catalog (2026-12-29): every row carries the same
  // confirm-on-WhatsApp access wording, so no comparison may claim rows
  // differ (or match) in entitlements beyond their stated facts.
  assert.ok(catalog.length > 0);
  assert.ok(
    catalog.every((plan) =>
      plan.access.startsWith('Access is confirmed on WhatsApp')
    )
  );
  const byBrand = new Map();
  for (const plan of catalog) {
    const rows = byBrand.get(plan.brandSlug) ?? [];
    rows.push(plan);
    byBrand.set(plan.brandSlug, rows);
  }
  const equivalent = [...byBrand.values()].find(
    (rows) =>
      rows.length >= 2 &&
      new Set(rows.map((plan) => plan.duration)).size < rows.length
  );
  assert.ok(equivalent, 'a collection with equivalent-duration rows exists');
  assert.equal(new Set(equivalent.map((plan) => plan.access)).size, 1);
  assert.doesNotMatch(source, /Both sit under one brand because/);
  assert.doesNotMatch(source, /Har plan ki duration, access aur warranty alag hoti hai/);
  assert.match(source, /A shared brand label does not establish identical or different/);
});
