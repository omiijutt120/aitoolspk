import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  contentFingerprint,
  publicationDecision,
} from '../src/lib/seo-publication.mjs';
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
  assert.equal(HERO_PRODUCT_IDS.length, 76);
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
  // Editorial reviews now exist only for heroes, so construct the review
  // a non-hero would need: even fully reviewed, the shrink gate keeps it
  // noindex while it stays live and purchasable.
  const nonHero = catalog.find(
    (p) =>
      !isHeroProduct(p) &&
      p.approval === 'approved' &&
      p.stock === 'in-stock' &&
      p.purchasable &&
      !p.risk
  );
  assert.ok(nonHero, 'a purchasable non-hero variant exists');
  const review = {
    reviewedAt: '2026-12-29',
    contentFingerprint: contentFingerprint(nonHero),
    distinctIntent: true,
    usefulContent: true,
    publication: 'ready',
  };
  assert.equal(
    publicationDecision(nonHero, review, new Date(), {
      heroAllowlist: null,
    }).indexable,
    true,
    'without the shrink gate this variant would index'
  );
  const decision = publicationDecision(nonHero, review);
  assert.equal(decision.state, 'INFORMATIONAL_NOINDEX');
  assert.equal(decision.robots, 'noindex, follow');
  assert.equal(decision.sitemapEligible, false);
  assert.ok(decision.reasons.includes('indexable-set-shrink-non-hero-variant'));
  assert.equal(nonHero.purchasable, true);
});
