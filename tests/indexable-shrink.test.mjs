import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { publicationDecision } from '../src/lib/seo-publication.mjs';
import {
  HERO_PRODUCT_IDS,
  HEROES_BY_COLLECTION,
  NOINDEX_COLLECTIONS,
  PRIORITY_COLLECTIONS,
  isHeroProduct,
} from '../src/lib/indexable-allowlist.mjs';
import { collectionSlug } from '../src/lib/catalog-identity.mjs';

const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));
const editorial = JSON.parse(readFileSync('data/seo/editorial.json', 'utf8'));
const byId = new Map(catalog.map((p) => [p.id, p]));

test('shrink: only hero variants stay indexable, held pages never re-index', () => {
  const indexable = catalog.filter(
    (p) => publicationDecision(p, editorial[p.id]).indexable
  );
  assert.equal(indexable.length, HERO_PRODUCT_IDS.length);
  assert.ok(indexable.every((p) => isHeroProduct(p)));
  // Held/risky listings stay noindex even if an id were hand-added.
  for (const p of catalog) {
    const pre = publicationDecision(p, editorial[p.id], new Date(), {
      heroAllowlist: null,
    });
    if (!pre.indexable)
      assert.equal(publicationDecision(p, editorial[p.id]).indexable, false);
  }
});

test('shrink: heroes are buyable, sane-priced, priority collections covered', () => {
  assert.ok(HERO_PRODUCT_IDS.length >= 40 && HERO_PRODUCT_IDS.length <= 80);
  for (const id of HERO_PRODUCT_IDS) {
    const p = byId.get(id);
    assert.ok(p, `hero ${id} exists in catalog`);
    assert.equal(p.approval, 'approved');
    assert.equal(p.stock, 'in-stock');
    assert.equal(p.risk, false);
    assert.ok(p.price >= 150 && p.price <= 60000, `${id} price sane`);
    assert.ok(!NOINDEX_COLLECTIONS.includes(collectionSlug(p)));
  }
  for (const slug of PRIORITY_COLLECTIONS)
    assert.ok(
      (HEROES_BY_COLLECTION[slug] ?? []).length >= 1,
      `${slug} has a hero`
    );
});

test('shrink: non-hero approved variant is noindex but stays purchasable', () => {
  const nonHero = catalog.find(
    (p) =>
      !isHeroProduct(p) &&
      publicationDecision(p, editorial[p.id], new Date(), {
        heroAllowlist: null,
      }).indexable
  );
  const decision = publicationDecision(nonHero, editorial[nonHero.id]);
  assert.equal(decision.state, 'INFORMATIONAL_NOINDEX');
  assert.equal(decision.robots, 'noindex, follow');
  assert.equal(decision.sitemapEligible, false);
  assert.ok(decision.reasons.includes('indexable-set-shrink-non-hero-variant'));
});
