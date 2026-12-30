#!/usr/bin/env node
/*
 * SUPERSEDED 2026-12-30 (shrink round 2): src/lib/indexable-allowlist.mjs
 * is now hand-curated (34 indexable collections, 32 heroes, 1 per money
 * cluster). Do NOT rerun this script — it would restore the 76-hero
 * list and delete the collection allowlist. Kept for round-1 history.
 *
 * Selects the hero product variants that stay indexable after the
 * 2026-12-27 indexable-set shrink (user decision: "150-250 best pages
 * pehle rank karo"). Regenerates src/lib/indexable-allowlist.mjs.
 *
 * Why: GSC 2026-12-27 — 90 indexed / 896 not, 392 Discovered-not-indexed,
 * 0 Crawled-not-indexed. Google will not crawl 737 near-identical product
 * variants on this domain, so the indexable ask shrinks to collections,
 * guides, free tools and 1-2 hero variants per priority cluster. Every
 * other product page stays live and purchasable (noindex, follow; out of
 * the sitemap; still linked from collection plan tables for buyers).
 *
 * Widening later is a data change: raise HERO_BUDGET / PRIORITY_COLLECTIONS
 * here and rerun, or hand-add ids to HERO_PRODUCT_IDS in the generated
 * file. Nothing else needs to change — publicationDecision, the sitemap
 * and internal-link rel all read the same allowlist.
 *
 * Criteria (applied from catalog data only, nothing invented):
 *  - Eligible only if APPROVED_INDEXABLE before the shrink gate (approved,
 *    editorially reviewed, not held, not risky). The 36 risky held and
 *    79 held listings therefore stay noindex regardless.
 *  - In stock, sane price (PKR 150-60,000; excludes junk/below-cost rows
 *    and absurd outliers), no trial/free/gift/redeem rows.
 *  - Score: freshest quote, full warranty, private/personal/owned access
 *    over shared/slot/edu, standard duration (1 month / 1 year), price
 *    near the buyable middle, shorter cleaner name.
 *  - Hand-curated hero SKUs (src/lib/hero-skus.ts) are forced in when
 *    eligible — they are the prices collections already headline.
 *  - Priority collections get up to 2 heroes in distinct duration bands
 *    and distinct name clusters; the API collection is capped at 1 (it is
 *    the worst variant mass: 133 indexable rows). Remaining budget goes
 *    1-per-collection by approved-listing count.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { publicationDecision } from '../../src/lib/seo-publication.mjs';
import { collectionSlug } from '../../src/lib/catalog-identity.mjs';

const HERO_BUDGET = 56;
const PRIORITY_COLLECTIONS = [
  'chatgpt',
  'gemini',
  'claude',
  'canva',
  'capcut',
  'cursor',
  'lovable',
  'netflix',
  'elevenlabs',
  'perplexity',
  'figma',
  'adobe',
  'tradingview',
];
const COLLECTION_CAPS = { api: 1, tradingview: 1, google: 1 };
/* Collections whose listings are account-rental / spam / unlock services,
 * not subscriptions a buyer searches for. No heroes, and the collection
 * page itself goes noindex (still live for buyers). */
const NOINDEX_COLLECTIONS = ['google', 'tele', 'facebook'];

const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));
const editorial = JSON.parse(readFileSync('data/seo/editorial.json', 'utf8'));
const heroSkuIds = new Set(
  [...readFileSync('src/lib/hero-skus.ts', 'utf8').matchAll(/productId: '([^']+)'/g)].map(
    (m) => m[1]
  )
);

const JUNK = /\b(trial|free|gift|redeem|k12|lifetime|unlock|suspended|spam|farm|boost|bot|automation|promo|buff)\b/i;

/* Warranty must be a real term: full, or at least 7 days. 24H/2-day and
 * no-warranty rows are exactly the trust defect competitors beat us on;
 * hand-curated headline SKUs are the only exception. */
function warrantyOk(p) {
  const w = String(p.warranty || '').toLowerCase();
  if (/full/.test(w)) return true;
  if (/no warranty|not promised|not specified/.test(w)) return false;
  const days = w.match(/(\d+)\s*(?:days?|d\b)/);
  if (days) return Number(days[1]) >= 7;
  if (/\d+\s*-?\s*h(?:ours?)?\b/.test(w)) return false;
  return /warranty/.test(w);
}
const SHARED = /\b(shared|slot|edu|student)\b/i;
const PRIVATE = /\b(private|personal|owned|official account|own email)\b/i;

function durationBand(duration) {
  const d = String(duration || '').toLowerCase();
  if (/^(30 days|1 month|31 days)$/.test(d)) return 'month';
  if (/^(1 year|12 months|365 days)$/.test(d)) return 'year';
  return 'other';
}

function clusterKey(p) {
  const stop = new Set([
    'full', 'warranty', 'month', 'months', 'year', 'years', 'day', 'days',
    'plan', 'premium', 'access', 'account', 'subscription', 'the', 'and',
    'for', 'with', 'without', 'no', 'one', 'time', 'per',
  ]);
  const brandTokens = new Set(p.brand.toLowerCase().split(/[^a-z]+/).filter(Boolean));
  const stem = p.name
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2 && !stop.has(t) && !brandTokens.has(t) && !/^\d+$/.test(t))
    .sort()
    .join('-');
  return `${collectionSlug(p)}:${stem}`;
}

function score(p) {
  let s = 0;
  const ageDays = (Date.parse('2026-12-27T00:00:00+05:00') - Date.parse(`${p.date}T00:00:00+05:00`)) / 86400000;
  s += Math.max(0, 30 - ageDays); // freshest quote wins
  if (/full warranty/i.test(p.warranty)) s += 20;
  else if (/warranty/i.test(p.warranty) && !/no warranty/i.test(p.warranty)) s += 8;
  if (PRIVATE.test(p.name) || PRIVATE.test(p.access)) s += 12;
  if (SHARED.test(p.name)) s -= 22;
  if (/\badmin\b/i.test(p.name)) s -= 10;
  if ((p.name.match(/\+/g) || []).length >= 2) s -= 10; // multi-brand bundle
  const band = durationBand(p.duration);
  s += band === 'month' ? 16 : band === 'year' ? 12 : 2;
  s -= Math.min(24, Math.abs(Math.log10(Math.max(p.price, 1)) - 3.4) * 16);
  s -= Math.min(8, p.name.length / 14);
  if (heroSkuIds.has(p.id)) s += 1000; // hand-curated headline plan
  return s;
}

const eligible = catalog.filter((p) => {
  if (NOINDEX_COLLECTIONS.includes(collectionSlug(p))) return false;
  if (!publicationDecision(p, editorial[p.id], new Date(), { heroAllowlist: null }).indexable)
    return false;
  if (p.stock !== 'in-stock' || p.risk) return false;
  if (p.price < 150 || p.price > 60000) return false;
  if (JUNK.test(p.name) && !heroSkuIds.has(p.id)) return false;
  if (!warrantyOk(p) && !heroSkuIds.has(p.id)) return false;
  return true;
});

const byCollection = new Map();
for (const p of eligible) {
  const slug = collectionSlug(p);
  if (!byCollection.has(slug)) byCollection.set(slug, []);
  byCollection.get(slug).push(p);
}
for (const rows of byCollection.values())
  rows.sort((a, b) => score(b) - score(a) || a.price - b.price);

const approvedCount = new Map();
for (const p of catalog)
  if (p.approval === 'approved')
    approvedCount.set(collectionSlug(p), (approvedCount.get(collectionSlug(p)) ?? 0) + 1);

const heroes = [];
const heroIds = new Set();
function take(slug, cap) {
  const rows = byCollection.get(slug) ?? [];
  const bands = new Set();
  const clusters = new Set();
  let taken = 0;
  for (const p of rows) {
    if (taken >= cap || heroes.length >= HERO_BUDGET) break;
    if (heroIds.has(p.id)) continue;
    // Second hero must add a distinct duration band or name cluster.
    if (
      taken > 0 &&
      bands.has(durationBand(p.duration)) &&
      clusters.has(clusterKey(p))
    )
      continue;
    heroes.push(p);
    heroIds.add(p.id);
    bands.add(durationBand(p.duration));
    clusters.add(clusterKey(p));
    taken++;
  }
  return taken;
}

const summary = {};
for (const slug of PRIORITY_COLLECTIONS) {
  summary[slug] = take(slug, COLLECTION_CAPS[slug] ?? 2);
  if (!summary[slug]) {
    // Priority collection with no warranty-clean hero (Figma: the only
    // indexable row is a private plan with warranty confirmed on
    // WhatsApp). One honest hero beats none; the page states the term.
    const fallback = catalog
      .filter(
        (p) =>
          collectionSlug(p) === slug &&
          p.stock === 'in-stock' &&
          publicationDecision(p, editorial[p.id], new Date(), {
            heroAllowlist: null,
          }).indexable
      )
      .sort((a, b) => score(b) - score(a))[0];
    if (fallback && heroes.length < HERO_BUDGET) {
      heroes.push(fallback);
      heroIds.add(fallback.id);
      summary[slug] = 1;
    }
  }
}
const rest = [...byCollection.keys()]
  .filter((slug) => !PRIORITY_COLLECTIONS.includes(slug))
  .sort((a, b) => (approvedCount.get(b) ?? 0) - (approvedCount.get(a) ?? 0));
for (const slug of rest) {
  if (heroes.length >= HERO_BUDGET) break;
  const taken = take(slug, COLLECTION_CAPS[slug] ?? 1);
  if (taken) summary[slug] = taken;
}

const missingHandHeroes = [...heroSkuIds].filter((id) => !heroIds.has(id));
const byCollectionOut = {};
for (const p of heroes)
  (byCollectionOut[collectionSlug(p)] ??= []).push(p.id);

const out = `/*
 * GENERATED by scripts/seo/select-indexable-heroes.mjs on 2026-12-27.
 * Do not hand-edit the id list without updating that script's criteria —
 * rerun it instead. Widening the indexable set later: raise HERO_BUDGET
 * or PRIORITY_COLLECTIONS in the selector and rerun, or append ids here;
 * publicationDecision, the sitemap and internal-link rel all read this
 * file, so no other code change is needed.
 *
 * User decision 2026-12-27: shrink the indexable set to ~150-250 best
 * pages (collections, guides, blog, free tools by route pattern, and
 * these hero product variants). Non-hero products stay live, purchasable
 * and linked from collection plan tables — they are noindex, follow and
 * out of the sitemap until widened.
 */

export const PRIORITY_COLLECTIONS = ${JSON.stringify(PRIORITY_COLLECTIONS)};

export const NOINDEX_COLLECTIONS = ${JSON.stringify(NOINDEX_COLLECTIONS)};

/*
 * Route patterns that stay indexable by type, so pages added by other
 * branches (restored free tools under /tools/<slug>/, restored blog
 * guides under /blog/<slug>/) are indexable without editing this file.
 * Product pages (/tool/<slug>/) are the only gated type.
 */
export const INDEXABLE_ROUTE_PATTERNS = [
  '/',
  '/plans/<collection>/',
  '/category/<category>/',
  '/blog/<slug>/',
  '/guides/<slug>/',
  '/tools/<slug>/',
  '/price-index/',
];

export const HEROES_BY_COLLECTION = ${JSON.stringify(byCollectionOut, null, 2)};

export const HERO_PRODUCT_IDS = Object.values(HEROES_BY_COLLECTION).flat();

const heroSet = new Set(HERO_PRODUCT_IDS);
export const isHeroProduct = (product) =>
  Boolean(product) && heroSet.has(product.id);
`;
writeFileSync('src/lib/indexable-allowlist.mjs', out);
console.log(`eligible=${eligible.length} heroes=${heroes.length} budget=${HERO_BUDGET}`);
console.log('per-collection:', JSON.stringify(summary));
console.log('hand hero SKUs not selected:', missingHandHeroes.join(', ') || 'none');
for (const p of heroes)
  console.log(`${collectionSlug(p)}\t${p.id}\tPKR ${p.price}\t${p.duration}\t${p.warranty}\t${p.date}\t${p.name}`);
