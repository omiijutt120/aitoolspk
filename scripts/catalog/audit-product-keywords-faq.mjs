/**
 * Full audit for the per-product keyword + FAQ build.
 *
 * User requirement: EVERY single product, without any mistakes.
 * Asserts per product (every catalog product, or exact failures):
 *  - product id present in both sharded maps (data/seo/product-keywords/
 *    and data/seo/product-faqs/, read via their manifests) and no extra
 *    ids in either map
 *  - keywords >= 100 (and <= 130 cap), primary present, every keyword has a
 *    valid source label (GSC / RESEARCH / PATTERN / DERIVED); GSC entries
 *    carry the GSC position; RESEARCH entries are actually observed queries
 *    for that product's brand group (or generic) in
 *    data/seo/research-queries.json — never invented
 *  - FAQs exactly 70, no duplicate questions per product
 *  - no-invention: every PKR amount in an answer equals the catalog price;
 *    products with "no warranty" never claim warranty coverage; products
 *    with unspecified duration never state a listed duration; no answer or
 *    keyword mentions a competitor store or a competitor price
 *  - RESEARCH coverage: every product in a research group has >= 1 RESEARCH
 *    keyword, and every live/index PAA question for its group is answered
 *    by one of its 70 FAQs
 *
 * Usage: node scripts/catalog/audit-product-keywords-faq.mjs
 * Exit 0 = all products pass. Exit 1 = failures listed.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  loadFaqMap,
  loadKeywordMap,
  researchForBrand,
  researchQueries,
} from './product-keywords-faq.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const load = (p) => JSON.parse(readFileSync(path.join(ROOT, p), 'utf8'));

const catalog = load('data/catalog.json');
const keywordsFile = loadKeywordMap();
const faqsFile = loadFaqMap();
const researchRaw = load('data/seo/research-queries.json');

const VALID_SOURCES = new Set(['GSC', 'RESEARCH', 'PATTERN', 'DERIVED']);
const VALID_EVIDENCE = new Set([
  'live-paa',
  'live-autocomplete',
  'live-related',
  'index-title',
  'index-faq',
  'index-forum',
  'marketplace-title',
]);
const COMPETITOR_STRINGS = [
  'subscheap',
  'ocean computer',
  'oceancomputer',
  'pakera',
  'sasta.store',
  'subbazaar',
  'king motions',
  'malik data centre',
  'sunday product',
  'stakzey',
  'nexatechcore',
  'sadapay',
  'sekho.com',
  'whizi.io',
  'aitoolspak',
  'ai tools zone',
  'amazontoolsbuy',
];

const failures = [];
const fail = (id, msg) => failures.push(`${id}: ${msg}`);

const brandKey = (b) => String(b).toLowerCase().replace(/[^a-z0-9]/g, '');
const normalize = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9$]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// Research file sanity.
const researchGroups = Array.isArray(researchRaw.groups) ? researchRaw.groups : [];
for (const g of researchGroups) {
  for (const q of [...(g.queries || []), ...(g.paa || [])]) {
    const text = q.query || q.q || '';
    if (!text.trim()) fail('research-queries.json', `empty query in group ${g.id}`);
    if (q.evidence && !VALID_EVIDENCE.has(q.evidence))
      fail('research-queries.json', `bad evidence label "${q.evidence}" for "${text}"`);
  }
}
const researchMap = researchQueries(); // normalized query -> Set<brandKey|null>

const kwIds = new Set(Object.keys(keywordsFile.products || {}));
const faqIds = new Set(Object.keys(faqsFile.products || {}));
const catalogIds = new Set(catalog.map((p) => p.id));

if (catalog.length !== 1094) fail('catalog', `expected 1094 products, found ${catalog.length}`);
for (const id of catalogIds) {
  if (!kwIds.has(id)) fail(id, 'missing from product-keywords shards');
  if (!faqIds.has(id)) fail(id, 'missing from product-faqs shards');
}
for (const id of kwIds) if (!catalogIds.has(id)) fail(id, 'extra id in product-keywords shards');
for (const id of faqIds) if (!catalogIds.has(id)) fail(id, 'extra id in product-faqs shards');

let researchKeywordTotal = 0;
let researchPaaTotal = 0;

for (const p of catalog) {
  const id = p.id;
  const kwEntry = keywordsFile.products[id];
  const faqEntry = faqsFile.products[id];
  if (!kwEntry || !faqEntry) continue;

  // --- Keywords ---
  if (!kwEntry.primary || !String(kwEntry.primary).trim())
    fail(id, 'missing primary keyword');
  const kws = kwEntry.keywords || [];
  if (kws.length < 100) fail(id, `only ${kws.length} keywords (need >= 100)`);
  if (kws.length > 130) fail(id, `${kws.length} keywords (over 130 cap)`);
  const seenKw = new Set();
  let researchCount = 0;
  for (const [kw, source, position] of kws) {
    const n = normalize(kw);
    if (!kw || !n) {
      fail(id, 'empty keyword');
      continue;
    }
    if (seenKw.has(n)) fail(id, `duplicate keyword "${kw}"`);
    seenKw.add(n);
    if (!VALID_SOURCES.has(source)) fail(id, `bad source "${source}" for "${kw}"`);
    if (source === 'GSC' && (position === null || position === undefined))
      fail(id, `GSC keyword "${kw}" has no position`);
    if (source !== 'GSC' && position !== null && position !== undefined)
      fail(id, `non-GSC keyword "${kw}" carries a position`);
    if (source === 'RESEARCH') {
      researchCount += 1;
      const brands = researchMap.get(n);
      if (!brands || (!brands.has(null) && !brands.has(brandKey(p.brand))))
        fail(id, `RESEARCH keyword "${kw}" is not an observed query for brand "${p.brand}"`);
    }
    const lower = String(kw).toLowerCase();
    for (const c of COMPETITOR_STRINGS)
      if (lower.includes(c)) fail(id, `keyword mentions competitor "${c}": "${kw}"`);
  }
  researchKeywordTotal += researchCount;

  // --- FAQs ---
  const faqs = faqEntry.faqs || [];
  if (faqs.length !== 70) fail(id, `${faqs.length} FAQs (need exactly 70)`);
  const seenQ = new Set();
  const price = Number(p.price);
  const noWarranty = /^no warranty$/i.test(String(p.warranty || '').trim());
  const durationSpecified =
    typeof p.duration === 'string' && p.duration.trim() && !/not specified/i.test(p.duration);
  for (const [topic, q, a] of faqs) {
    if (!q || !a) {
      fail(id, 'empty FAQ question/answer');
      continue;
    }
    const nq = normalize(q);
    if (seenQ.has(nq)) fail(id, `duplicate FAQ question "${q}"`);
    seenQ.add(nq);
    // Every PKR amount in an answer must be this product's catalog price.
    for (const m of String(a).matchAll(/PKR ([\d,]+)/g)) {
      if (Number(m[1].replace(/,/g, '')) !== price)
        fail(id, `answer states PKR ${m[1]} but catalog price is PKR ${price}: "${q}"`);
    }
    // No warranty invented for no-warranty products.
    if (noWarranty && /full warranty|warranty as:|warranty covers|comes with a warranty/i.test(a))
      fail(id, `answer claims warranty for a no-warranty product: "${q}"`);
    // No listed duration invented for unspecified-duration products.
    if (!durationSpecified && /the listed duration is/i.test(a))
      fail(id, `answer states a listed duration for an unspecified-duration product: "${q}"`);
    const lowerA = String(a).toLowerCase();
    for (const c of COMPETITOR_STRINGS)
      if (lowerA.includes(c)) fail(id, `answer mentions competitor "${c}": "${q}"`);
  }
  researchPaaTotal += faqs.filter((f) => f[0] === 'research-paa').length;

  // --- RESEARCH coverage for this product's group ---
  const research = researchForBrand(String(p.brand || '').toLowerCase());
  if (research.queries.length > 9) {
    // More than the 9 generic queries => this brand has a research group.
    if (researchCount < 1) fail(id, `brand "${p.brand}" has a research group but 0 RESEARCH keywords`);
  }
  const faqQuestions = new Set(faqs.map((f) => normalize(f[1])));
  for (const { q } of research.paa) {
    if (!faqQuestions.has(normalize(q)))
      fail(id, `PAA question not answered in FAQs: "${q}"`);
  }
}

const failedIds = new Set(
  failures.map((f) => f.split(':')[0]).filter((id) => catalogIds.has(id)),
);
const passed = catalog.length - failedIds.size;
console.log(
  JSON.stringify(
    {
      products: catalog.length,
      productsPassingAllChecks: passed,
      failures: failures.length,
      researchKeywords: researchKeywordTotal,
      researchPaaAnswers: researchPaaTotal,
    },
    null,
    2,
  ),
);
if (failures.length) {
  console.log('\nFAILURES:');
  for (const f of failures.slice(0, 100)) console.log(` - ${f}`);
  if (failures.length > 100) console.log(` ... and ${failures.length - 100} more`);
  process.exit(1);
}
console.log(`AUDIT PASS: ${catalog.length}/${catalog.length} products.`);
