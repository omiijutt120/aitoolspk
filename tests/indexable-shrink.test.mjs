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
  INDEXABLE_COLLECTIONS,
  NOINDEX_COLLECTIONS,
  PRIORITY_COLLECTIONS,
  isHeroProduct,
  isIndexableCollection,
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
  assert.equal(HERO_PRODUCT_IDS.length, 32);
  for (const id of HERO_PRODUCT_IDS) {
    const p = byId.get(id);
    assert.ok(p, `hero ${id} exists in catalog`);
    assert.equal(p.approval, 'approved');
    assert.equal(p.stock, 'in-stock');
    assert.equal(p.risk, false);
    assert.ok(p.price >= 150 && p.price <= 60000, `${id} price sane`);
    assert.ok(!NOINDEX_COLLECTIONS.includes(collectionSlug(p)));
    // Round 2: every hero sits in a curated indexable collection, and
    // exactly one hero per money cluster.
    assert.ok(
      isIndexableCollection(collectionSlug(p)),
      `${id} collection ${collectionSlug(p)} is indexable`
    );
    assert.ok(
      !/without warranty|no warranty|not guaranteed|pretium/i.test(p.name),
      `${id} is not a no-warranty/risky/typo hero: ${p.name}`
    );
  }
  for (const [slug, ids] of Object.entries(HEROES_BY_COLLECTION))
    assert.equal(ids.length, 1, `${slug} has exactly one hero`);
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

test('shrink round 2: curated collection allowlist, fragments/risky out', () => {
  assert.ok(
    INDEXABLE_COLLECTIONS.length >= 25 && INDEXABLE_COLLECTIONS.length <= 35,
    `allowlist size ${INDEXABLE_COLLECTIONS.length} in 25-35`
  );
  assert.equal(new Set(INDEXABLE_COLLECTIONS).size, INDEXABLE_COLLECTIONS.length);
  const present = new Set(catalog.map((p) => collectionSlug(p)));
  for (const slug of INDEXABLE_COLLECTIONS)
    assert.ok(present.has(slug), `${slug} exists in catalog`);
  for (const slug of PRIORITY_COLLECTIONS)
    assert.ok(isIndexableCollection(slug), `priority ${slug} indexable`);
  // Fragment, typo and risky collections from the 2026-12-30 audit stay
  // live for buyers but out of the indexable set.
  for (const slug of [
    'admin-cavan',
    'grammrly-1',
    'hot-loveable',
    'chat-gpt',
    'genuine',
    'only',
    'hot',
    'new',
    'super',
    'clearance',
    'slot-chat',
    'auto-spam',
    'boost-1000',
    'onlyfan-account',
    'edu-mail',
    'telegram-account',
    'telegram-pretium',
    'tiktok-vn',
    'gamma-plus',
    'official-gpm',
    'discord',
    'linkedin',
    'windows',
  ])
    assert.equal(isIndexableCollection(slug), false, `${slug} noindex`);
});

test('shrink round 2: sitemap, plans robots and llms read the allowlist', () => {
  const sitemap = readFileSync('src/app/sitemap.ts', 'utf8');
  assert.ok(sitemap.includes('isIndexableCollection(c.slug)'));
  const plans = readFileSync('src/app/plans/[slug]/page.tsx', 'utf8');
  assert.ok(plans.includes('!isIndexableCollection(slug)'));
  const discovery = readFileSync(
    'scripts/generate-discovery-assets.mjs',
    'utf8'
  );
  assert.ok(discovery.includes('curatedGroups'));
  assert.ok(!discovery.includes('...[...groups]'));
});
