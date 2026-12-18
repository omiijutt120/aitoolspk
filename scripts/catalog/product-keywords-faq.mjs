/**
 * Per-product keyword map + FAQ generator for aitoolspk.tech.
 *
 * User directive 2026-12-07: every product gets 100+ keywords and 70 FAQs so it
 * can rank in SEO/GEO/AEO. The user reported 0 clicks in the last 24 hours;
 * eligibility alone is not working, depth per product is the fix.
 *
 * CORRECTION (same day): keywords and FAQs must be the ones that actually RANK,
 * not invented variants. Grounding:
 * - Real GSC evidence: owner Performance export 2026-12-04, window 2026-12-03
 *   (75 impressions, 0 clicks). Real ranking queries are almost all Netflix
 *   variants at positions 68-90 ("netflix price in pakistan", "netflix
 *   subscription price in pakistan", "netflix packages price", "monthly netflix
 *   subscription", "netflix premium plan", ...), plus "adobe pricing" (64),
 *   "adobe cost" (66), "tradingview pricing" (73), "vidiq price" (74),
 *   "surfshark price" (77) and "ai tools pak" (10, site-level). The
 *   price-index page ranks at position 4.5. The ai#### queries in the export
 *   are a fake numeric pattern and are NOT used.
 * - Every keyword carries a source label:
 *   GSC     — the exact query was seen in the GSC export for this brand, with
 *             its reported position. Only these are evidence-backed ranking
 *             queries.
 *   PATTERN — the same proven query shape as a GSC query, applied to this
 *             product (e.g. "{brand} price in pakistan"). Plausible target,
 *             NOT proven to rank for this product.
 *   RESEARCH — query observed in real Pakistan search behaviour by the
 *             separate deep-research run (data/seo/research-queries.json).
 *             Merge-in only; the build never waits for it.
 *   DERIVED — combinatorial variant (price/duration/Roman-Urdu/WhatsApp).
 *             NOT claimed as ranking.
 * - Keyword volume is always "UNKNOWN": no volumes are invented.
 * - FAQs answer the questions behind the real queries (price, plans, monthly
 *   vs yearly, duration, what you get, how to order on WhatsApp). Any fact
 *   not present in the verified catalog is answered "not verified — confirm on
 *   WhatsApp before payment", never invented.
 * - HONEST LIMIT: without a fresh 28-day GSC export or autocomplete/SERP
 *   checks, per-product ranking keywords cannot be proven. This build uses
 *   proven patterns + GSC evidence; Day 8 SERP analysis must verify the top
 *   collections. Nothing here claims these keywords rank until evidence exists.
 *
 * Usage: node scripts/catalog/product-keywords-faq.mjs
 * Writes (sharded — the single 5.9 MB / 11.8 MB files failed the GitHub
 * connector with HTTP 413, so each map is split into ~500-800 KB shards):
 *   data/seo/product-keywords/part-NNN.json + manifest.json
 *   data/seo/product-faqs/part-NNN.json + manifest.json
 *   src/lib/product-keywords-faq-data.ts (generated static-import index)
 * (817 products each; every product >= 100 keywords, exactly 70 FAQs).
 * The two old single files are deleted by the generator when present; a
 * backup lives outside the repo for reference only.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CATALOG_PATH = path.join(ROOT, 'data/catalog.json');
const KEYWORDS_DIR = path.join(ROOT, 'data/seo/product-keywords');
const FAQS_DIR = path.join(ROOT, 'data/seo/product-faqs');
const KEYWORDS_SHARD_SIZE = 80; // ~570 KB per shard
const FAQS_SHARD_SIZE = 40; // ~580 KB per shard
const SHARD_INDEX_TS = path.join(ROOT, 'src/lib/product-keywords-faq-data.ts');
// Old single files (deleted — they 413'd through the GitHub connector).
const LEGACY_KEYWORDS_FILE = path.join(ROOT, 'data/seo/product-keywords.json');
const LEGACY_FAQS_FILE = path.join(ROOT, 'data/seo/product-faqs.json');

export const WHATSAPP_NUMBER = '+92 371 4549245';
export const WHATSAPP_URL = 'https://wa.me/923714549245';
export const CONFIRM = 'Not verified — confirm on WhatsApp before payment.';
// Owner-confirmed store payment methods (2026-12-13): Easypaisa/JazzCash in
// Pakistan, Binance for international clients. Account title, fees, delivery
// and refund specifics were NOT provided and must never be invented here.
export const VERIFIED_PAYMENT_ANSWER =
  `Yes. In Pakistan you can pay via Easypaisa or JazzCash; international clients can pay via Binance. Confirm the exact plan and price on WhatsApp at ${WHATSAPP_NUMBER} before paying.`;

/** Exact commercial queries from the owner GSC export (2026-12-04, window 2026-12-03).
 *  ai#### numeric queries excluded (fake pattern). "ai tools pak" is site-level. */
export const GSC_QUERIES = [
  { query: 'netflix packages', position: 87.5 },
  { query: 'yearly subscription for netflix', position: 35 },
  { query: 'netflix plan', position: 38 },
  { query: 'netflix packages price', position: 41 },
  { query: 'netflix subscription yearly', position: 52 },
  { query: 'netflix yearly subscription', position: 56 },
  { query: 'netflix plans for 1 year', position: 57 },
  { query: 'yearly subscription netflix', position: 58 },
  { query: 'adobe pricing', position: 64 },
  { query: 'adobe cost', position: 66 },
  { query: 'monthly netflix subscription', position: 67 },
  { query: 'netflix fee per month', position: 68 },
  { query: 'netflix package prices', position: 68 },
  { query: 'netflix packages price in pakistan', position: 68 },
  { query: 'netflix sharing price', position: 68 },
  { query: 'netflix subscription price in pakistan', position: 68 },
  { query: 'netflix monthly subscription', position: 69 },
  { query: 'netflix plans', position: 69 },
  { query: 'netflix yearly membership', position: 69 },
  { query: 'netflix pakistan packages', position: 70 },
  { query: 'netflix pakistan prices', position: 70 },
  { query: 'netflix plans and prices', position: 71 },
  { query: 'netflix subscription rates', position: 72 },
  { query: 'netflix subscription in pakistan', position: 73 },
  { query: 'tradingview pricing', position: 73 },
  { query: 'netflix packages and prices', position: 74 },
  { query: 'netflix premium package', position: 74 },
  { query: 'netflix price', position: 74 },
  { query: 'vidiq price', position: 74 },
  { query: 'netflix package price', position: 75 },
  { query: 'netflix screen price', position: 75 },
  { query: 'netflix premium plan', position: 76 },
  { query: 'netflix price pakistan', position: 76 },
  { query: 'netflix plans cost', position: 77 },
  { query: 'netflix subscription fee', position: 77 },
  { query: 'netflix subscription price', position: 77 },
  { query: 'surfshark price', position: 77 },
  { query: 'adobe express price', position: 78 },
  { query: 'netflix subscription fees', position: 81 },
  { query: 'netflix screen prices', position: 83 },
  { query: 'adobe creative price', position: 84 },
  { query: 'subscription fee for netflix', position: 90 },
];

const GSC_BY_QUERY = new Map(GSC_QUERIES.map((q) => [q.query, q.position]));

/** Optional merge-in for the separate deep-research run
 *  (research run aitoolspk-pakistan-search-queries-20261207-0930).
 *  data/seo/research-queries.json holds OBSERVED queries only (live PAA,
 *  live autocomplete, live related searches, index page titles / FAQ
 *  headings) grouped by brand, plus the live PAA questions per group and a
 *  competitor analysis (report §16: what the top-ranking competitor pages
 *  target — titles, FAQ questions, shared-vs-private framing, PKR price in
 *  title, JazzCash/Easypaisa/WhatsApp ordering — recorded WITHOUT their
 *  prices or claims). The generator stays re-runnable: drop the file in and
 *  re-run; no build is blocked waiting for it.
 *  researchQueries() -> Map normalized query -> Set of brandKeys it applies
 *  to (null in the set = generic, applies to every product).
 *  researchForBrand(brandKey) -> {queries, paa} for that brand. */
let RESEARCH_CACHE = null;
function loadResearch() {
  if (RESEARCH_CACHE !== null) return RESEARCH_CACHE;
  const empty = { byQuery: new Map(), byBrand: new Map(), generic: [] };
  RESEARCH_CACHE = empty;
  try {
    const raw = JSON.parse(
      readFileSync(path.join(ROOT, 'data/seo/research-queries.json'), 'utf8'),
    );
    // Legacy shape: flat array or {queries} of {query, brand?}.
    if (Array.isArray(raw) || Array.isArray(raw.queries)) {
      const arr = Array.isArray(raw) ? raw : raw.queries || [];
      for (const entry of arr) {
        const q = typeof entry === 'string' ? entry : entry.query;
        const brand = typeof entry === 'string' ? null : entry.brand || null;
        if (q)
          empty.byQuery.set(normalizeKw(q), new Set([brand ? brandKey(brand) : null]));
      }
      return RESEARCH_CACHE;
    }
    const addQuery = (q, brands) => {
      const key = normalizeKw(q);
      if (!key) return;
      const set = empty.byQuery.get(key) || new Set();
      for (const b of brands) set.add(b);
      empty.byQuery.set(key, set);
    };
    const genericBrands = [null];
    for (const gq of raw.generic?.queries || []) {
      empty.generic.push({ query: gq.query, evidence: gq.evidence });
      addQuery(gq.query, genericBrands);
    }
    for (const group of raw.groups || []) {
      const brands = (group.brands || []).map(brandKey);
      for (const b of brands) {
        const cur = empty.byBrand.get(b) || { queries: [], paa: [] };
        for (const q of group.queries || [])
          cur.queries.push({ query: q.query, evidence: q.evidence });
        for (const p of group.paa || []) cur.paa.push({ q: p.q, evidence: p.evidence });
        empty.byBrand.set(b, cur);
      }
      for (const q of group.queries || []) addQuery(q.query, brands);
    }
  } catch {
    // No research file yet — the build does not wait for it.
  }
  return RESEARCH_CACHE;
}

export function researchQueries() {
  return loadResearch().byQuery;
}

export function researchForBrand(brand) {
  const r = loadResearch();
  const own = r.byBrand.get(brandKey(brand)) || { queries: [], paa: [] };
  return {
    queries: [...own.queries, ...r.generic],
    paa: own.paa,
  };
}

const brandKey = (brand) => String(brand).toLowerCase().replace(/[^a-z0-9]/g, '');

const normalizeKw = (kw) =>
  String(kw)
    .toLowerCase()
    .replace(/[^a-z0-9$]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const CATEGORY_LABELS = {
  'ai-chat': 'ai chat',
  software: 'software',
  video: 'video',
  productivity: 'productivity',
  entertainment: 'entertainment',
  coding: 'coding',
  design: 'design',
  security: 'security',
  writing: 'writing',
  'amazon-fba': 'amazon fba',
  'ai-image-generation': 'ai image generation',
  'creative-resources': 'creative resources',
  'youtube-seo': 'youtube seo',
};

/** Distinctive plan tokens from the product name: brand, duration, warranty,
 *  brackets, prices and filler words removed. */
export function planTokens(product) {
  let name = String(product.name || '').toLowerCase();
  name = name.replace(/\([^)]*\)/g, ' ');
  name = name.replace(/\$\d+(?:\.\d+)?/g, ' ');
  name = name.replace(/no warranty|full warranty|\d+\s*days?\s*warranty|\d+-day warranty|seller warranty/gi, ' ');
  name = name.replace(/\b\d+\s*(?:day|days|month|months|year|years|hour|hours)\b/g, ' ');
  name = name.replace(/\b\d+\s*–\s*\d+\s*(?:day|days|month|months)\b/g, ' ');
  name = name.replace(/permanent(?: license)?|one-time(?: [a-z]+)?|lifetime/gi, ' ');
  const brandWords = new Set(String(product.brand || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
  const stop = new Set(['for', 'the', 'a', 'an', 'and', 'of', 'offer', 'offers', 'with', 'in', 'on', 'pack', 'package']);
  const tokens = name
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .filter((t) => !brandWords.has(t) && !stop.has(t));
  return [...new Set(tokens)].slice(0, 4);
}

export function planPhrase(product) {
  return planTokens(product).join(' ');
}

const durationSpecified = (p) =>
  typeof p.duration === 'string' && p.duration.trim() && !/not specified/i.test(p.duration);

const isYearly = (p) => /12\s*months|\b1\s*year\b|\b2\s*years\b|\b3\s*years\b/i.test(p.duration || '');
const isMonthly = (p) => /\b1\s*month\b/i.test(p.duration || '');

export function buildKeywords(product) {
  const b = String(product.brand || '').toLowerCase().trim();
  const p = planPhrase(product);
  const d = durationSpecified(product) ? String(product.duration).toLowerCase().trim() : '';
  const price = Number(product.price);
  const nameLower = String(product.name || '').toLowerCase();
  const hasScreen = /screen/.test(nameLower);
  const hasPremium = /premium/.test(nameLower) || p.includes('premium');
  const hasSharing = /sharing/.test(nameLower);
  const categoryLabel = CATEGORY_LABELS[product.category] || String(product.category || '').replace(/-/g, ' ');
  const warrantyLower = String(product.warranty || '').toLowerCase();
  const hasWarranty = warrantyLower && warrantyLower !== 'no warranty';
  const credits = String(product.credits || '').trim().toLowerCase();

  // keyword -> source (PATTERN or DERIVED); GSC relabelling happens at the end.
  const map = new Map();
  const add = (kw, source) => {
    const k = normalizeKw(kw);
    if (k && !map.has(k)) map.set(k, source);
  };
  const bp = p ? `${b} ${p}` : b; // brand + plan base
  const bpd = d && p ? `${b} ${p} ${d}` : bp;

  // ---- PATTERN: proven GSC query shapes, applied to this product ----
  const pattern = [
    `${b} price in pakistan`,
    `${b} subscription price in pakistan`,
    `${bp} price`,
    `${bp} price in pakistan`,
    `${bp} subscription price in pakistan`,
    `${bp} pricing`,
    `${b} pricing`,
    `${b} cost`,
    `${bp} cost`,
    `${b} plans`,
    `${b} plans and prices`,
    `${bp} plans and prices`,
    `${b} subscription`,
    `${bp} subscription`,
    `${b} monthly subscription`,
    `${b} yearly subscription`,
    `${bp} monthly subscription`,
    `${bp} yearly subscription`,
    `${b} subscription fee`,
    `${bp} subscription fee`,
    `${b} subscription fees`,
    `${b} subscription rates`,
    `${b} fee per month`,
    `${bp} fee per month`,
    `${b} packages price`,
    `${b} packages price in pakistan`,
    `${b} package price`,
    `${bp} package price`,
    `${b} pakistan price`,
    `${b} pakistan packages`,
    `${b} pakistan prices`,
    `${b} price`,
    `${b} price pakistan`,
    `${b} pricing pakistan`,
    `${b} subscription in pakistan`,
    `${bp} subscription in pakistan`,
    `${b} plans cost`,
    `${bp} plans cost`,
    `yearly subscription for ${b}`,
    `yearly subscription ${b}`,
    `${b} yearly membership`,
  ];
  if (isYearly(product)) pattern.push(`${b} plans for 1 year`, `${bp} plans for 1 year`);
  if (d) {
    pattern.push(
      `${bp} ${d} subscription`,
      `${bp} ${d}`,
      `${bp} ${d} price in pakistan`,
      `${b} ${d} subscription`,
      `${bp} ${d} price`,
    );
  }
  if (hasPremium) pattern.push(`${b} premium plan`, `${b} premium package`);
  if (hasScreen) pattern.push(`${b} screen price`, `${b} screen prices`);
  if (/2\s*screen/.test(nameLower)) pattern.push(`${b} 2 screens price in pakistan`);
  if (hasSharing) pattern.push(`${b} sharing price`);
  for (const kw of pattern) add(kw, 'PATTERN');

  // ---- PATTERN: competitor angles (research report §16) — the query
  // angles ranking reseller pages target that we can answer truthfully
  // with our own catalog facts: shared vs private, JazzCash/Easypaisa,
  // no-credit-card ordering, cheapest. No competitor prices used. ----
  const competitorPattern = [
    `${bp} shared account`,
    `${bp} private account`,
    `${bp} shared vs private`,
    `${b} shared account price in pakistan`,
    `${b} private account price in pakistan`,
    `${bp} easypaisa`,
    `${bp} jazzcash`,
    `buy ${bp} with easypaisa`,
    `buy ${bp} with jazzcash`,
    `${bp} without credit card`,
    `${bp} without international card`,
    `buy ${bp} without international card`,
    `how to buy ${bp} without a credit card`,
    `${bp} cheapest`,
    `cheapest ${bp} price in pakistan`,
  ];
  for (const kw of competitorPattern) add(kw, 'PATTERN');

  // ---- DERIVED: combinatorial variants (no ranking claim) ----
  const bases = [...new Set([b, bp, bpd])];
  const suffixes = [
    'buy in pakistan',
    'buy online pakistan',
    'order in pakistan',
    'order on whatsapp',
    'buy on whatsapp',
    'whatsapp order',
    'how to buy',
    'how to order in pakistan',
    'kahan se khareedein',
    'kitne ka hai',
    'price pakistan mein',
    'pakistan mein price',
    'sasta price pakistan',
    'cheap price pakistan',
    'best price pakistan',
    'pkr price',
    'renewal',
    'renew',
    'duration',
    'account',
    'account price in pakistan',
    '2026 price',
    'price in pakistan 2026',
    'subscription 2026',
    'in pakistan',
    'pakistan',
    'online',
    'online pakistan',
    'subscription pakistan',
    'plans pakistan',
    'price list',
    'price list pakistan',
    'rates',
    'charges',
    'monthly price',
    'yearly price',
    'per month',
    'per year',
    'store',
    'shop in pakistan',
    'buy now',
    'order now',
    'get it in pakistan',
    'for pakistan',
    'pakistan 2026',
  ];
  for (const base of bases)
    for (const s of suffixes) add(`${base} ${s}`, 'DERIVED');
  if (Number.isSafeInteger(price) && price > 0) {
    for (const base of bases) {
      add(`${base} price pkr ${price}`, 'DERIVED');
      add(`${base} pkr ${price}`, 'DERIVED');
      add(`${base} price ${price}`, 'DERIVED');
      add(`${base} ${price} pkr`, 'DERIVED');
      add(`rs ${price} ${base}`, 'DERIVED');
    }
  }
  if (hasWarranty) {
    add(`${bp} warranty`, 'DERIVED');
    add(`${bp} ${warrantyLower}`, 'DERIVED');
    add(`${b} ${p} warranty in pakistan`, 'DERIVED');
  } else {
    add(`${bp} no warranty`, 'DERIVED');
  }
  if (credits) {
    add(`${b} ${credits}`, 'DERIVED');
    add(`${bp} ${credits}`, 'DERIVED');
    add(`${credits} ${b}`, 'DERIVED');
  }
  if (categoryLabel) {
    add(`${bp} ${categoryLabel}`, 'DERIVED');
    add(`${bp} ${categoryLabel} subscription`, 'DERIVED');
    add(`${categoryLabel} ${b} price in pakistan`, 'DERIVED');
  }
  // Question forms (GEO/AEO phrasing of the real queries).
  for (const base of [bp, b]) {
    add(`how much is ${base} in pakistan`, 'DERIVED');
    add(`what is the price of ${base} in pakistan`, 'DERIVED');
    add(`is ${base} available in pakistan`, 'DERIVED');
    add(`how much does ${base} cost in pakistan`, 'DERIVED');
    add(`can i buy ${base} in pakistan`, 'DERIVED');
    add(`where can i buy ${base} in pakistan`, 'DERIVED');
    add(`how to pay for ${base} in pakistan`, 'DERIVED');
    add(`is ${base} worth it`, 'DERIVED');
    add(`is it worth buying ${base}`, 'DERIVED');
  }
  // Roman Urdu extras (only used as filler to reach 100+, still DERIVED).
  if (map.size < 110) {
    for (const base of bases) {
      add(`${base} lena hai`, 'DERIVED');
      add(`${base} khareedna hai`, 'DERIVED');
      add(`${base} price kitni hai`, 'DERIVED');
      add(`${base} subscription lena hai pakistan`, 'DERIVED');
      add(`${base} sasta subscription pakistan`, 'DERIVED');
      add(`${base} online lena hai`, 'DERIVED');
    }
  }

  // ---- RESEARCH: OBSERVED queries for this product's group (live PAA /
  // autocomplete / related searches / ranking-page titles and FAQ headings
  // from the 2026-12-07 deep-research run) plus the generic cross-product
  // buying queries. Added as RESEARCH; the relabel step below keeps GSC
  // priority for any query that is also an exact GSC query for this brand.
  for (const rq of researchForBrand(b).queries) add(rq.query, 'RESEARCH');

  // ---- Relabel exact GSC / RESEARCH matches (brand must match) ----
  const research = researchQueries();
  const keywords = [];
  for (const [kw, source] of map) {
    const gscPos = GSC_BY_QUERY.get(kw);
    const gscBrand = kw.split(' ')[0];
    const researchBrands = research.get(kw);
    let finalSource = source;
    if (gscPos !== undefined && gscBrand === brandKey(b)) finalSource = 'GSC';
    else if (
      researchBrands !== undefined &&
      (researchBrands.has(null) || researchBrands.has(brandKey(b)))
    )
      finalSource = 'RESEARCH';
    keywords.push({
      keyword: kw,
      source: finalSource,
      position: finalSource === 'GSC' ? gscPos : null,
      volume: 'UNKNOWN',
    });
  }
  keywords.sort((a, b) => {
    const rank = { GSC: 0, RESEARCH: 1, PATTERN: 2, DERIVED: 3 };
    return rank[a.source] - rank[b.source] || a.keyword.localeCompare(b.keyword);
  });
  // Cap at 130: GSC + PATTERN sort first, so the cap drops the weakest
  // DERIVED variants. Keeps the data files small enough to ship and review.
  const capped = keywords.slice(0, 130);
  const primary = `${bp} price in pakistan`;
  return { primary, keywords: capped };
}

/* ------------------------------------------------------------------ */
/* FAQ generator: exactly 70 template questions per product.          */
/* Every answer uses only verified catalog facts (name, brand, price, */
/* duration, warranty, renewal, credits, access text, date, product   */
/* ID, stock label). Anything else is answered with CONFIRM, never    */
/* invented. Refund/delivery-time/shared-vs-private/multi-device/     */
/* cancellation/payment-method facts are NOT in the catalog, so those */
/* answers always say so.                                             */
/* ------------------------------------------------------------------ */

const money = (n) => `PKR ${Number(n).toLocaleString('en-US')}`;

function faqContext(product) {
  const price = Number(product.price);
  const duration = durationSpecified(product) ? String(product.duration) : '';
  const warranty = String(product.warranty || '').trim();
  const renewal = String(product.renewal || '').trim();
  const credits = String(product.credits || '').trim();
  const access = String(product.access || '').trim();
  const plan = planPhrase(product) || String(product.brand || '').toLowerCase();
  const brand = String(product.brand || '');
  const brandLower = brand.toLowerCase();
  const collectionUrl = `/plans/${String(product.brandSlug || brandLower).toLowerCase()}/`;
  const toolUrl = `/tool/${product.slug}/`;
  const date = String(product.date || '');
  const stock = String(product.stock || '');
  const isPremium = /premium/i.test(String(product.name || ''));
  const manualRenewal = /manual renewal/i.test(renewal);
  return {
    product,
    name: String(product.name || ''),
    brand,
    brandLower,
    plan,
    price,
    priceText: money(price),
    duration,
    durationSpecified: durationSpecified(product),
    durationText: duration || 'not specified',
    warranty,
    warrantyText: warranty || 'not specified',
    noWarranty: /^no warranty$/i.test(warranty),
    renewal,
    renewalText: renewal || 'not specified',
    manualRenewal,
    credits,
    creditsSpecified: Boolean(credits),
    access,
    productId: String(product.id || ''),
    date,
    stock,
    isPremium,
    isYearly: isYearly(product),
    isMonthly: isMonthly(product),
    collectionUrl,
    toolUrl,
  };
}

const C = (ctx) => ctx; // readability alias

/** Each entry: [topic, question(ctx), answer(ctx)] — 70 total. */
const FAQ_TEMPLATES = [
  // ---- Price & value (10) ----
  ['price', (x) => `What is the price of ${x.name} in Pakistan?`,
    (x) => `The listed price is ${x.priceText} for ${x.durationText}. The quote is dated ${x.date}. Confirm the current price before payment.`],
  ['price', (x) => `How much is ${x.brand} ${x.plan} per month in Pakistan?`,
    (x) => x.isMonthly
      ? `This offer is ${x.priceText} for 1 month. Other ${x.brand} plans and prices are listed at ${x.collectionUrl}.`
      : `This offer is priced ${x.priceText} for ${x.durationText}, not per month. A per-month figure is not listed for it — ${CONFIRM}`],
  ['price', (x) => `Is the price in PKR or USD?`,
    (x) => `The listed price is ${x.priceText} in Pakistani rupees (PKR). Prices on this site are listed in PKR.`],
  ['price', (x) => `Does the price of ${x.name} change often?`,
    (x) => `The price shown is a seller quote dated ${x.date}. Prices are snapshots and can change, so confirm the current price on WhatsApp before payment.`],
  ['price', (x) => `Are there cheaper ${x.brand} offers in Pakistan?`,
    (x) => `Each ${x.brand} offer has its own duration, price and terms. See all ${x.brand} plans at ${x.collectionUrl} and compare them before ordering.`],
  ['price', (x) => `What does the price of ${x.name} cover?`,
    (x) => `The listed price covers ${x.name} for ${x.durationText}. Anything beyond the listed description is not specified — ${CONFIRM}`],
  ['price', (x) => `Is there a discount on ${x.brand} ${x.plan}?`,
    (x) => `No discount is listed for this offer. The listed price is ${x.priceText} for ${x.durationText}.`],
  ['price', (x) => `Can I pay for ${x.name} in instalments?`,
    (x) => `Instalment payment is not stated for this offer. ${CONFIRM}`],
  ['price', (x) => `Is the listed price of ${x.name} the final price?`,
    (x) => `It is the listed retail price as of ${x.date}. Confirm the final amount with the seller on WhatsApp before payment.`],
  ['price', (x) => `Why do ${x.brand} prices differ between offers?`,
    (x) => `Different offers have different durations, plans, credits and warranty terms. Each offer has its own product ID, price and terms — compare them at ${x.collectionUrl}.`],
  // ---- Plan & what you get (10) ----
  ['plan', (x) => `What is ${x.name}?`,
    (x) => `${x.name} is a ${x.durationText} ${x.brand} offer listed at ${x.priceText} in Pakistan.`],
  ['plan', (x) => `What plan is ${x.name}?`,
    (x) => `The listed plan name is "${x.name}". It is a ${x.brand} offer for ${x.durationText}.`],
  ['plan', (x) => `How long does ${x.name} last?`,
    (x) => x.durationSpecified
      ? `The listed duration is ${x.duration}.`
      : `The duration is not specified in this listing. ${CONFIRM}`],
  ['plan', (x) => `Is ${x.name} the premium plan?`,
    (x) => x.isPremium
      ? `The listing names it as a Premium plan. The listed price is ${x.priceText} for ${x.durationText}.`
      : `The listing does not call this the premium plan. It is listed as ${x.name} for ${x.durationText}.`],
  ['plan', (x) => `What credits or tokens are included in ${x.name}?`,
    (x) => x.creditsSpecified
      ? `The listing states ${x.credits} are included.`
      : `No credit or token amount is listed for this offer. ${CONFIRM}`],
  ['plan', (x) => `Is ${x.name} a shared account or a private account?`,
    (x) => `Whether this is a shared or private account is not stated in the listing. ${CONFIRM}`],
  ['plan', (x) => `Can I use ${x.name} on more than one device?`,
    (x) => `Multi-device use is not stated for this offer. ${CONFIRM}`],
  ['plan', (x) => `Is AiToolsPk an official ${x.brand} partner?`,
    (x) => `No. AiToolsPk is independent and no official vendor partnership is claimed for ${x.brand} offers.`],
  ['plan', (x) => `What is the difference between ${x.name} and other ${x.brand} offers?`,
    (x) => `Duration, price, credits and warranty differ between offers. Compare all ${x.brand} plans at ${x.collectionUrl}.`],
  ['plan', (x) => `Which ${x.brand} duration should I choose?`,
    (x) => `Choose the duration that matches how long you need the subscription. This offer is ${x.durationText} at ${x.priceText}. Confirm the exact package on WhatsApp before payment.`],
  // ---- Duration & credits (6) ----
  ['duration', (x) => `How long is the ${x.brand} ${x.plan} subscription?`,
    (x) => x.durationSpecified
      ? `The listed duration is ${x.duration}.`
      : `The duration is not specified in this listing. ${CONFIRM}`],
  ['duration', (x) => `Does the ${x.name} subscription start immediately?`,
    (x) => `The start time is not stated for this offer. ${CONFIRM}`],
  ['duration', (x) => `Can I extend the duration of ${x.name} later?`,
    (x) => `Renewal for this offer is listed as: ${x.renewalText}. An extension is not listed separately. ${CONFIRM}`],
  ['duration', (x) => `What happens when the ${x.name} duration ends?`,
    (x) => `Renewal is listed as: ${x.renewalText}. What happens to access after expiry is not specified. ${CONFIRM}`],
  ['duration', (x) => `How many credits do I get with ${x.name}?`,
    (x) => x.creditsSpecified
      ? `The listing states ${x.credits}.`
      : `No credit amount is listed for this offer. ${CONFIRM}`],
  ['duration', (x) => `Do unused credits carry over after the duration ends?`,
    (x) => `Credit carry-over is not stated for this offer. ${CONFIRM}`],
  // ---- Warranty & refunds (8) ----
  ['warranty', (x) => `What warranty does ${x.name} come with?`,
    (x) => x.noWarranty
      ? `This offer lists no warranty.`
      : `The listing states the warranty as: ${x.warrantyText}. Ask for the start date and agreed remedy in writing before paying.`],
  ['warranty', (x) => `What does the warranty on ${x.name} cover?`,
    (x) => x.noWarranty
      ? `This offer lists no warranty, so there is no warranty coverage to claim.`
      : `The listing only states "${x.warrantyText}". Exact coverage and exclusions are not specified here. ${CONFIRM}`],
  ['warranty', (x) => `How do I claim the warranty on ${x.name}?`,
    (x) => x.noWarranty
      ? `This offer lists no warranty, so there is no warranty to claim.`
      : `Ask for the start date and agreed remedy in writing before paying, and read the seller warranty terms at /terms/#seller-warranty. The listing states the warranty as: ${x.warrantyText}.`],
  ['warranty', (x) => `What is the refund policy for ${x.name}?`,
    (x) => `Read the refund policy at /refund-policy/. Refund eligibility for this specific offer is not stated here. ${CONFIRM}`],
  ['warranty', (x) => `Can I get a refund if ${x.name} stops working?`,
    (x) => `Refund eligibility for this offer is not stated. ${CONFIRM} Read the refund policy at /refund-policy/.`],
  ['warranty', (x) => `Is there a replacement if the ${x.name} account stops working?`,
    (x) => `A replacement is not promised for this offer. ${CONFIRM}`],
  ['warranty', (x) => `Does the warranty on ${x.name} last the full duration?`,
    (x) => x.noWarranty
      ? `No. This offer lists no warranty.`
      : /full warranty/i.test(x.warranty)
        ? `The listing states full warranty. Confirm the exact start and end dates in writing before paying.`
        : `The listing states "${x.warrantyText}", which is not described as the full duration. Confirm the exact coverage on WhatsApp before payment.`],
  ['warranty', (x) => `Who provides the warranty for ${x.name}?`,
    (x) => x.noWarranty
      ? `This offer lists no warranty, so there is no warranty provider.`
      : `The warranty is a seller-listed term. AiToolsPk provides it independently of the original software company.`],
  // ---- Ordering on WhatsApp (10) ----
  ['ordering', (x) => `How do I order ${x.name}?`,
    (x) => `Message AiToolsPk on WhatsApp at ${WHATSAPP_NUMBER} — the Buy Now button opens WhatsApp with this offer already filled in. The seller confirms eligibility, the current price, payment details and the delivery method before accepting the order.`],
  ['ordering', (x) => `What is the WhatsApp number for AiToolsPk?`,
    (x) => `The WhatsApp number is ${WHATSAPP_NUMBER}.`],
  ['ordering', (x) => `What should I send in my WhatsApp message for ${x.name}?`,
    (x) => `Send the exact offer name "${x.name}" and the duration ${x.durationText} — the Buy Now button already fills in this offer's details. The seller confirms the exact package before the order is accepted.`],
  ['ordering', (x) => `Do I pay on the website or on WhatsApp for ${x.name}?`,
    (x) => `Buy Now opens WhatsApp with the exact product and terms. Payment details are confirmed by the seller before the order is accepted.`],
  ['ordering', (x) => `Should I share my password on WhatsApp to order ${x.name}?`,
    (x) => `Never. Never provide passwords, recovery keys, cookies or two-factor authentication codes. Use an approved license or invitation method.`],
  ['ordering', (x) => `How do I know my ${x.name} order is confirmed?`,
    (x) => `The seller confirms eligibility, current pricing, payment details and a safe delivery method before accepting the order.`],
  ['ordering', (x) => `Can I ask a question before ordering ${x.name}?`,
    (x) => `Yes. Message ${WHATSAPP_NUMBER} on WhatsApp — the Buy Now button opens WhatsApp with this offer already filled in.`],
  ['ordering', (x) => `Is there a minimum order for ${x.name}?`,
    (x) => `A minimum order is not stated for this offer. ${CONFIRM}`],
  ['ordering', (x) => `Can I order ${x.name} from outside Pakistan?`,
    (x) => `Ordering from outside Pakistan is not stated for this offer. ${CONFIRM}`],
  ['ordering', (x) => `What if ${x.name} is out of stock?`,
    (x) => x.stock === 'out-of-stock'
      ? `This offer is listed as out of stock. Ask about restock; no order can be placed.`
      : x.stock === 'in-stock'
        ? `This offer is listed as in-stock on ${x.date}. Availability must still be reconfirmed before payment.`
        : `Stock status is not stated for this offer. ${CONFIRM}`],
  // ---- Delivery & access (8) ----
  ['delivery', (x) => `How does delivery work for ${x.name}?`,
    (x) => `Buy Now opens WhatsApp with the exact product and terms. The seller confirms a safe delivery method before accepting the order. No delivery time is guaranteed on this website.`],
  ['delivery', (x) => `How long does delivery of ${x.name} take?`,
    (x) => `Delivery time is not stated for this offer. ${CONFIRM} No delivery time is guaranteed on this website.`],
  ['delivery', (x) => `How do I get access to ${x.name} after payment?`,
    (x) => `Access is listed as: ${x.access} The exact delivery method is confirmed by the seller before the order is accepted.`],
  ['delivery', (x) => `Do I get a login email and password for ${x.name}?`,
    (x) => `Never share passwords. Access is confirmed on WhatsApp before payment; use an approved license or invitation method.`],
  ['delivery', (x) => `Can I use my existing ${x.brand} account for this offer?`,
    (x) => `Whether an existing ${x.brand} account can be used is not stated for this offer. ${CONFIRM}`],
  ['delivery', (x) => `Will I get an invitation link or a shared login for ${x.name}?`,
    (x) => `The delivery method is not stated beyond this: ${x.access} ${CONFIRM}`],
  ['delivery', (x) => `Does ${x.name} work on mobile and desktop?`,
    (x) => `Device support is not stated for this offer. ${CONFIRM}`],
  ['delivery', (x) => `What if access to ${x.name} stops working?`,
    (x) => `Ask for the agreed remedy in writing before paying. The listed warranty is: ${x.warrantyText}.`],
  // ---- Renewal & account (6) ----
  ['renewal', (x) => `How do I renew ${x.name}?`,
    (x) => `Renewal is listed as: ${x.renewalText}.`],
  ['renewal', (x) => `Will ${x.name} renew automatically?`,
    (x) => x.manualRenewal
      ? `No. Renewal is listed as manual renewal — it does not renew automatically. Confirm the next price before renewal.`
      : `Automatic renewal is not stated. Renewal is listed as: ${x.renewalText}. ${CONFIRM}`],
  ['renewal', (x) => `Will the renewal price of ${x.name} be the same?`,
    (x) => `The renewal price is not stated. The renewal note says to confirm the next price before renewal.`],
  ['renewal', (x) => `Can I change the duration of ${x.name} at renewal?`,
    (x) => `Changing the duration at renewal is not stated for this offer. ${CONFIRM}`],
  ['renewal', (x) => `Can I cancel ${x.name} before renewal?`,
    (x) => `Cancellation terms are not stated for this offer. ${CONFIRM} Read the refund policy at /refund-policy/.`],
  ['renewal', (x) => `What happens to my data if I do not renew ${x.name}?`,
    (x) => `What happens to data after the subscription ends is not stated for this offer. ${CONFIRM}`],
  // ---- Real-query questions (12) — the GSC query shapes, answered ----
  ['gsc-query', (x) => `How much is ${x.brand} per month in Pakistan?`,
    (x) => x.isMonthly
      ? `This ${x.brand} offer is ${x.priceText} for 1 month. Other ${x.brand} plans and prices are at ${x.collectionUrl}.`
      : `This ${x.brand} offer is ${x.priceText} for ${x.durationText}. Monthly ${x.brand} plans are listed at ${x.collectionUrl}.`],
  ['gsc-query', (x) => `What is the ${x.brand} subscription price in Pakistan?`,
    (x) => `This offer is ${x.priceText} for ${x.durationText}. Other ${x.brand} plans and prices are at ${x.collectionUrl}.`],
  ['gsc-query', (x) => `What are the ${x.brand} packages and prices?`,
    (x) => `All ${x.brand} plans are listed at ${x.collectionUrl}. This offer is ${x.priceText} for ${x.durationText}.`],
  ['gsc-query', (x) => `What is the ${x.brand} premium plan price in Pakistan?`,
    (x) => x.isPremium
      ? `This premium offer is ${x.priceText} for ${x.durationText}.`
      : `This offer is not listed as the premium plan. ${x.brand} plans and prices are at ${x.collectionUrl}.`],
  ['gsc-query', (x) => `Is ${x.brand} available in Pakistan?`,
    (x) => `AiToolsPk lists ${x.brand} offers in Pakistan in PKR. This offer is ${x.priceText} for ${x.durationText}. Availability must be confirmed before payment.`],
  ['gsc-query', (x) => `How to buy ${x.brand} in Pakistan?`,
    (x) => `Message AiToolsPk on WhatsApp at ${WHATSAPP_NUMBER} — the Buy Now button opens WhatsApp with this offer already filled in. The seller confirms the exact package before the order is accepted.`],
  ['gsc-query', (x) => `What is the yearly subscription price for ${x.brand}?`,
    (x) => x.isYearly
      ? `This yearly offer is ${x.priceText} for ${x.durationText}.`
      : `This offer is ${x.durationText}, not a yearly plan. Yearly ${x.brand} plans are listed at ${x.collectionUrl}.`],
  ['gsc-query', (x) => `How much does ${x.brand} cost per month?`,
    (x) => x.isMonthly
      ? `This offer costs ${x.priceText} for 1 month.`
      : `This offer costs ${x.priceText} for ${x.durationText}. A per-month cost is not listed for it. ${CONFIRM}`],
  ['gsc-query', (x) => `Can I pay for ${x.name} with JazzCash or Easypaisa?`,
    () => VERIFIED_PAYMENT_ANSWER],
  ['gsc-query', (x) => `Can I buy ${x.brand} without a credit card?`,
    () => `Yes. You order by messaging AiToolsPk on WhatsApp at ${WHATSAPP_NUMBER} — no card details are entered on this website. In Pakistan you can pay via Easypaisa or JazzCash; international clients can pay via Binance. Confirm the exact plan and price on WhatsApp before paying.`],
  ['gsc-query', (x) => `Is there a free ${x.brand} plan?`,
    (x) => `No free plan is listed for this offer. The listed price is ${x.priceText} for ${x.durationText}.`],
  ['gsc-query', (x) => `Where can I buy ${x.brand} in Pakistan?`,
    (x) => `AiToolsPk lists ${x.brand} offers in Pakistan. Order via WhatsApp at ${WHATSAPP_NUMBER} — the Buy Now button opens WhatsApp with this offer already filled in.`],
];

/** Answer a live / index-observed People Also Ask question for this product
 *  using only verified catalog facts. Every branch either states the
 *  catalog fact (price, duration, warranty, renewal) or says plainly that
 *  the fact is not listed and must be confirmed on WhatsApp. Never a worth
 *  judgement, never a competitor price, never an invented fact. */
export function researchPaaAnswer(question, ctx) {
  const x = ctx;
  const q = question.toLowerCase();
  if (/3-month|3 month/.test(q))
    return /3\s*months?/.test(x.duration)
      ? `Yes — this offer is listed as ${x.duration} at ${x.priceText}.`
      : `This offer is ${x.durationText}, not a 3-month plan. A 3-month plan is not listed for this offer. Other ${x.brand} plans are at ${x.collectionUrl}.`;
  if (/4 devices|devices|2 screens|screens/.test(q))
    return `The number of devices or screens is not stated for this offer. ${CONFIRM}`;
  if (/worth buying|worth it/.test(q))
    return `Whether it is worth buying depends on what you need it for — no worth or performance claim is made here. This offer is ${x.priceText} for ${x.durationText}.`;
  if (/easypaisa|jazzcash|meezan|telenor balance|pay in rupees|charge in rupees/.test(q))
    return q.includes('rupees')
      ? `The listed price is ${x.priceText} in Pakistani rupees (PKR). In Pakistan you can pay via Easypaisa or JazzCash; international clients can pay via Binance. Confirm the exact plan and price on WhatsApp at ${WHATSAPP_NUMBER} before paying.`
      : VERIFIED_PAYMENT_ANSWER;
  if (/cheaper than/.test(q))
    return `Prices differ by offer. This ${x.brand} offer is ${x.priceText} for ${x.durationText}. Compare all ${x.brand} plans at ${x.collectionUrl}.`;
  if (/cheapest/.test(q))
    return `This offer is ${x.priceText} for ${x.durationText}. Compare all ${x.brand} plans at ${x.collectionUrl} to find the cheapest one for the duration you need.`;
  if (/auto-renew|auto renew/.test(q))
    return x.manualRenewal
      ? `No. Renewal is listed as manual renewal — it does not renew automatically. Confirm the next price before renewal.`
      : `Automatic renewal is not stated for this offer. Renewal is listed as: ${x.renewalText}. ${CONFIRM}`;
  if (/free/.test(q))
    return `No free plan is listed for this offer. The listed price is ${x.priceText} for ${x.durationText}.`;
  if (/student/.test(q))
    return `No student plan or discount is listed for this offer. ${CONFIRM}`;
  if (/without a credit card|without an international card|pakistani card/.test(q))
    return `Yes. You order by messaging AiToolsPk on WhatsApp at ${WHATSAPP_NUMBER} — no card details are entered on this website. In Pakistan you can pay via Easypaisa or JazzCash; international clients can pay via Binance. Confirm the exact plan and price on WhatsApp before paying.`;
  if (/warranty/.test(q))
    return x.noWarranty
      ? `This offer lists no warranty.`
      : `The listing states the warranty as: ${x.warrantyText}. Ask for the start date and agreed remedy in writing before paying.`;
  if (/safe|legit/.test(q))
    return `Whether a shared seat is safe for a particular use is not stated for this offer, and shared/private status is not stated either. ${CONFIRM}`;
  if (/ vs /.test(q))
    return `Compare the plans at ${x.collectionUrl}. This offer is ${x.priceText} for ${x.durationText}.`;
  if (/how much|what is the (cost|price)|cost|price/.test(q))
    return `This offer is ${x.priceText} for ${x.durationText}. The quote is dated ${x.date}. Other ${x.brand} plans and prices are at ${x.collectionUrl}.`;
  if (/available in pakistan/.test(q))
    return `AiToolsPk lists ${x.brand} offers in Pakistan in PKR. This offer is ${x.priceText} for ${x.durationText}. Availability must be confirmed before payment.`;
  // Fallback: state the verified facts, invent nothing.
  return `This offer is ${x.priceText} for ${x.durationText}. Anything beyond the listed description is not specified — ${CONFIRM}`;
}

export function buildFaqs(product) {
  const ctx = faqContext(product);
  const faqs = FAQ_TEMPLATES.map(([topic, q, a], i) => ({
    id: i + 1,
    topic,
    q: q(ctx),
    a: a(ctx),
  }));
  // Merge the group's OBSERVED PAA questions in: replace 'gsc-query' slots
  // (from the end) with the group's PAA Q&As, answered from catalog facts.
  // Questions already covered by a template are skipped, not duplicated.
  const seen = new Set(faqs.map((f) => f.q.toLowerCase()));
  const paa = researchForBrand(String(product.brand || '').toLowerCase()).paa;
  let slot = faqs.length - 1;
  for (const { q } of paa) {
    const question = q.trim();
    if (seen.has(question.toLowerCase())) continue;
    while (slot >= 0 && faqs[slot].topic !== 'gsc-query') slot -= 1;
    if (slot < 0) break;
    faqs[slot] = {
      id: faqs[slot].id,
      topic: 'research-paa',
      q: question,
      a: researchPaaAnswer(question, ctx),
    };
    seen.add(question.toLowerCase());
    slot -= 1;
  }
  const questions = new Set(faqs.map((f) => f.q.toLowerCase()));
  if (questions.size !== faqs.length)
    throw new Error(`Duplicate FAQ questions for ${product.id}`);
  return faqs;
}

/* ------------------------------------------------------------------ */
/* CLI: generate both data files with count assertions.                */
/* ------------------------------------------------------------------ */

export function loadCatalog() {
  const raw = JSON.parse(readFileSync(CATALOG_PATH, 'utf8'));
  const products = Array.isArray(raw) ? raw : raw.products;
  if (!Array.isArray(products)) throw new Error('catalog.json is not an array');
  return products;
}

/** Read a sharded map (manifest.json + part-*.json) back into the old
 *  single-file shape {generatedAt, products, evidence}. Used by the audit
 *  and the tests so they keep asserting on the full 817-product maps. */
export function loadShardedMap(dirName) {
  const dir = path.join(ROOT, 'data/seo', dirName);
  const manifest = JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  const products = {};
  for (const shard of manifest.shards || []) {
    const data = JSON.parse(readFileSync(path.join(dir, shard.file), 'utf8'));
    for (const [id, entry] of Object.entries(data.products || {})) {
      if (products[id]) throw new Error(`${dirName}: product ${id} appears in two shards`);
      products[id] = entry;
    }
  }
  if (Object.keys(products).length !== manifest.productCount)
    throw new Error(
      `${dirName}: manifest says ${manifest.productCount} products, shards hold ${Object.keys(products).length}`,
    );
  return { generatedAt: manifest.generatedAt, products, evidence: manifest.evidence };
}

export function loadKeywordMap() {
  return loadShardedMap('product-keywords');
}

export function loadFaqMap() {
  return loadShardedMap('product-faqs');
}

function writeShardedMap(dir, shardSize, productsMap, evidence) {
  mkdirSync(dir, { recursive: true });
  // Drop stale shards from earlier runs (e.g. after a shard-size change).
  for (const f of readdirSync(dir))
    if (/^part-\d+\.json$/.test(f)) rmSync(path.join(dir, f));
  const ids = Object.keys(productsMap);
  const shards = [];
  for (let i = 0; i < ids.length; i += shardSize) {
    const chunk = ids.slice(i, i + shardSize);
    const file = `part-${String(shards.length + 1).padStart(3, '0')}.json`;
    const obj = { products: Object.fromEntries(chunk.map((id) => [id, productsMap[id]])) };
    writeFileSync(path.join(dir, file), `${JSON.stringify(obj)}\n`);
    shards.push({
      file,
      products: chunk.length,
      firstId: chunk[0],
      lastId: chunk[chunk.length - 1],
    });
  }
  const manifest = {
    generatedAt: new Date().toISOString().slice(0, 10),
    productCount: ids.length,
    shardSize,
    shards,
    evidence,
  };
  writeFileSync(path.join(dir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest;
}

/** Generated static-import index so the Next.js build can bundle the shards
 *  (dynamic JSON paths are not statically analysable). */
function writeShardIndex(keywordManifest, faqManifest) {
  const lines = [
    '// GENERATED by scripts/catalog/product-keywords-faq.mjs — do not hand-edit.',
    '// Static imports so the Next.js build bundles every shard.',
    '',
  ];
  const kwImports = [];
  for (const s of keywordManifest.shards) {
    const varName = `kw${s.file.replace(/[^0-9]/g, '')}`;
    lines.push(`import ${varName} from '../../data/seo/product-keywords/${s.file}';`);
    kwImports.push(varName);
  }
  lines.push('');
  const faqImports = [];
  for (const s of faqManifest.shards) {
    const varName = `faq${s.file.replace(/[^0-9]/g, '')}`;
    lines.push(`import ${varName} from '../../data/seo/product-faqs/${s.file}';`);
    faqImports.push(varName);
  }
  lines.push('');
  lines.push(
    `export const keywordsProducts = { ${kwImports.map((v) => `...${v}.products`).join(', ')} };`,
    `export const faqsProducts = { ${faqImports.map((v) => `...${v}.products`).join(', ')} };`,
    '',
  );
  writeFileSync(SHARD_INDEX_TS, `${lines.join('\n')}`);
}

function main() {
  const products = loadCatalog();
  const keywordsProducts = {};
  const faqsProducts = {};
  let totalKeywords = 0;
  let gscKeywords = 0;
  let researchKeywords = 0;
  let patternKeywords = 0;
  let derivedKeywords = 0;
  let researchPaaAnswers = 0;
  let confirmAnswers = 0;
  for (const p of products) {
    const kw = buildKeywords(p);
    if (kw.keywords.length < 100)
      throw new Error(`${p.id}: only ${kw.keywords.length} keywords (need >= 100)`);
    const faqs = buildFaqs(p);
    if (faqs.length !== 70) throw new Error(`${p.id}: ${faqs.length} FAQs (need 70)`);
    // Compact on-disk format: [keyword, source, position|null] and
    // [topic, question, answer]. Volume is always "UNKNOWN" (see evidence).
    keywordsProducts[p.id] = {
      primary: kw.primary,
      keywords: kw.keywords.map((k) => [k.keyword, k.source, k.position]),
    };
    faqsProducts[p.id] = { faqs: faqs.map((f) => [f.topic, f.q, f.a]) };
    totalKeywords += kw.keywords.length;
    for (const k of kw.keywords) {
      if (k.source === 'GSC') gscKeywords += 1;
      else if (k.source === 'RESEARCH') researchKeywords += 1;
      else if (k.source === 'PATTERN') patternKeywords += 1;
      else derivedKeywords += 1;
    }
    researchPaaAnswers += faqs.filter((f) => f.topic === 'research-paa').length;
    confirmAnswers += faqs.filter((f) => f.a.includes(CONFIRM)).length;
  }
  const keywordsEvidence = {
    gscExport: 'Owner GSC Performance export 2026-12-04, window 2026-12-03 (75 impressions, 0 clicks).',
    gscQueries: GSC_QUERIES.length,
    research:
      'Deep-research run aitoolspk-pakistan-search-queries-20261207-0930 (2026-12-07): live Google PAA for ChatGPT Plus, Gemini Advanced, Claude Pro, Netflix, Perplexity Pro; live autocomplete for ChatGPT Plus; live related searches; index page titles / FAQ headings for Spotify, YouTube, Canva, Adobe, CapCut, TradingView, Surfshark/VPN, ElevenLabs. RESEARCH-labelled keywords are those OBSERVED queries, applied to their product group. PATTERN rows from that report are NOT labelled RESEARCH.',
    competitorAnalysis:
      'Report section 16 (15 competitors: Ocean Computer, Pakera.pk, AmazonToolsBuy, Malik Data Centre, AI Tools Zone, SubBazaar.pk, King Motions, Sunday Product, Sasta.store, SubsCheap, Stakzey Hub, NexaTechCore, SadaPay blog, Sekho.com.pk, Whizi.io). Their ranked angles — shared vs private framing, PKR price in title, JazzCash/Easypaisa/WhatsApp ordering, no-credit-card guides, vs comparisons — are covered as PATTERN keywords and FAQ templates. No competitor prices or claims are copied; only our own catalog facts are used.',
    webCrossCheck:
      '2026-12-07 public search: competitor pages rank for "{brand} price in Pakistan", "how to buy {brand} in Pakistan", "{brand} vs {brand} price in Pakistan" and reseller WhatsApp/JazzCash ordering — the PATTERN shapes match real search behaviour. No volumes invented.',
    honestLimit:
      'Without a fresh 28-day GSC export or autocomplete/SERP checks, per-product ranking keywords cannot be proven. Only GSC-labelled keywords are evidence-backed; RESEARCH means the query was observed in real Pakistan search behaviour (live PAA/autocomplete/related or a ranking page title/FAQ heading) — it does not prove this site ranks for it; PATTERN is a proven shape applied to this product; DERIVED is combinatorial and carries no ranking claim. No evidence aitoolspk.tech ranks for any query (a different domain, aitoolspak.tech, appeared once in the research — not ours). Day 8 SERP analysis must verify the top collections.',
    volume: 'UNKNOWN for every keyword — no volumes invented.',
  };
  const faqsEvidence = {
    note: 'Template FAQs filled only from verified catalog fields (name, brand, price, duration, warranty, renewal, credits, access text, date, stock). Internal product IDs stay in the data model and the WhatsApp order link, never in visible FAQ text.',
    unverifiedRule: `Any fact not in the catalog is answered "${CONFIRM}" and never invented.`,
    confirmAnswers,
  };
  // Sharded on disk (they are generated data, not hand-edited). The generator
  // is the source of truth; re-run it to regenerate.
  const keywordManifest = writeShardedMap(
    KEYWORDS_DIR,
    KEYWORDS_SHARD_SIZE,
    keywordsProducts,
    keywordsEvidence,
  );
  const faqManifest = writeShardedMap(FAQS_DIR, FAQS_SHARD_SIZE, faqsProducts, faqsEvidence);
  writeShardIndex(keywordManifest, faqManifest);
  // Delete the old single files: they 413'd through the GitHub connector
  // and must never be pushed. A backup lives outside the repo (/tmp).
  for (const legacy of [LEGACY_KEYWORDS_FILE, LEGACY_FAQS_FILE])
    if (existsSync(legacy)) rmSync(legacy);
  const counts = {
    products: products.length,
    totalKeywords,
    totalFaqs: products.length * 70,
    gscKeywords,
    researchKeywords,
    researchPaaAnswers,
    patternKeywords,
    derivedKeywords,
    confirmAnswers,
    minKeywords: Math.min(...products.map((p) => keywordsProducts[p.id].keywords.length)),
    maxKeywords: Math.max(...products.map((p) => keywordsProducts[p.id].keywords.length)),
  };
  console.log(JSON.stringify(counts, null, 2));
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main();
