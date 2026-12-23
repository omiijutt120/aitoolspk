import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import {
  buildKeywords,
  buildFaqs,
  loadFaqMap,
  loadKeywordMap,
  researchForBrand,
  CONFIRM,
} from '../scripts/catalog/product-keywords-faq.mjs';

const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));
// Sharded maps (read via their manifests) — the old single 5.9 MB / 11.8 MB
// files were deleted after they 413'd through the GitHub connector.
const keywordsFile = loadKeywordMap();
const faqsFile = loadFaqMap();
const researchRaw = JSON.parse(readFileSync('data/seo/research-queries.json', 'utf8'));

test('catalog counts: 1094 products, 816 approved / 276 needs-review / 2 excluded (277 supplier additions 2026-12-22)', () => {
  assert.equal(catalog.length, 1094);
  const counts = {};
  for (const p of catalog) counts[p.approval] = (counts[p.approval] || 0) + 1;
  assert.equal(counts.approved, 816);
  assert.equal(counts.pending, 276);
  assert.equal(counts.excluded, 2);
});

test('every product has >= 100 keywords with a valid source label', () => {
  let total = 0;
  let researchTotal = 0;
  for (const p of catalog) {
    const entry = keywordsFile.products[p.id];
    assert.ok(entry, `${p.id} missing from keyword map`);
    assert.ok(entry.primary, `${p.id} missing primary keyword`);
    assert.ok(entry.keywords.length >= 100, `${p.id}: ${entry.keywords.length} keywords`);
    assert.ok(entry.keywords.length <= 130, `${p.id}: over 130 cap`);
    total += entry.keywords.length;
    for (const [kw, source, position] of entry.keywords) {
      assert.ok(kw, `${p.id} has an empty keyword`);
      assert.ok(['GSC', 'RESEARCH', 'PATTERN', 'DERIVED'].includes(source), `${p.id}: bad source ${source}`);
      assert.equal(position === null || typeof position === 'number', true);
      if (source === 'GSC') assert.equal(typeof position, 'number', `${p.id}: GSC keyword "${kw}" needs a position`);
      if (source === 'RESEARCH') researchTotal += 1;
    }
  }
  assert.ok(total >= 109400, `total keywords ${total} < 109400`);
  assert.ok(researchTotal > 10000, `only ${researchTotal} RESEARCH keywords`);
});

test('every product has exactly 70 FAQs, no duplicates', () => {
  for (const p of catalog) {
    const entry = faqsFile.products[p.id];
    assert.ok(entry, `${p.id} missing from FAQ map`);
    assert.equal(entry.faqs.length, 70, `${p.id}: ${entry.faqs.length} FAQs`);
    const seen = new Set(entry.faqs.map((f) => f[1].toLowerCase()));
    assert.equal(seen.size, 70, `${p.id}: duplicate FAQ questions`);
  }
  assert.equal(Object.keys(faqsFile.products).length, 1094);
});

test('RESEARCH keywords are observed queries for the product group, not invented', () => {
  // Every RESEARCH-labelled keyword must appear in research-queries.json for
  // that brand group or in the generic list.
  const observed = new Map(); // normalized query -> Set<brandKey>
  const norm = (s) =>
    String(s).toLowerCase().replace(/[^a-z0-9$]+/g, ' ').replace(/\s+/g, ' ').trim();
  const bk = (b) => String(b).toLowerCase().replace(/[^a-z0-9]/g, '');
  for (const gq of researchRaw.generic.queries) {
    const s = observed.get(norm(gq.query)) || new Set();
    s.add(null);
    observed.set(norm(gq.query), s);
  }
  for (const g of researchRaw.groups) {
    for (const q of g.queries) {
      const s = observed.get(norm(q.query)) || new Set();
      for (const b of g.brands) s.add(bk(b));
      observed.set(norm(q.query), s);
    }
  }
  for (const p of catalog) {
    for (const [kw, source] of keywordsFile.products[p.id].keywords) {
      if (source !== 'RESEARCH') continue;
      const brands = observed.get(norm(kw));
      assert.ok(
        brands && (brands.has(null) || brands.has(bk(p.brand))),
        `${p.id}: RESEARCH keyword "${kw}" not observed for brand "${p.brand}"`,
      );
    }
  }
});

test('products in a research group carry that group’s observed queries and PAA answers', () => {
  for (const p of catalog) {
    const research = researchForBrand(String(p.brand || '').toLowerCase());
    if (research.queries.length <= 9) continue; // no group, generic only
    const kws = keywordsFile.products[p.id].keywords;
    assert.ok(
      kws.some((k) => k[1] === 'RESEARCH'),
      `${p.id} (${p.brand}) has a research group but no RESEARCH keywords`,
    );
    const questions = new Set(faqsFile.products[p.id].faqs.map((f) => f[1].toLowerCase()));
    for (const { q } of research.paa)
      assert.ok(questions.has(q.toLowerCase()), `${p.id}: PAA not answered: "${q}"`);
  }
  // Spot checks on verbatim observed queries.
  const chatgpt = catalog.find((p) => p.brand === 'ChatGPT');
  const chatKws = new Map(keywordsFile.products[chatgpt.id].keywords.map((k) => [k[0], k[1]]));
  assert.equal(chatKws.get('how much is a chatgpt subscription in rupees'), 'RESEARCH');
  assert.equal(chatKws.get('chatgpt plus price in pak'), 'RESEARCH');
  const netflix = catalog.find((p) => p.brand === 'Netflix');
  const netKws = new Map(keywordsFile.products[netflix.id].keywords.map((k) => [k[0], k[1]]));
  assert.equal(netKws.get('can i buy netflix from easypaisa'), 'RESEARCH');
});

test('no FAQ answer invents a fact for products missing that field (5+ cases each)', () => {
  const noWarranty = catalog.filter((p) => /^no warranty$/i.test(String(p.warranty || '')));
  assert.ok(noWarranty.length >= 5, `only ${noWarranty.length} no-warranty products`);
  for (const p of noWarranty.slice(0, 10)) {
    for (const [, q, a] of faqsFile.products[p.id].faqs) {
      assert.ok(
        !/full warranty|warranty as:|warranty covers|comes with a warranty/i.test(a),
        `${p.id}: warranty invented in "${q}"`,
      );
    }
  }
  const noDuration = catalog.filter(
    (p) => !p.duration || /not specified/i.test(String(p.duration)),
  );
  assert.ok(noDuration.length >= 5, `only ${noDuration.length} unspecified-duration products`);
  for (const p of noDuration.slice(0, 10)) {
    for (const [, q, a] of faqsFile.products[p.id].faqs) {
      assert.ok(!/the listed duration is/i.test(a), `${p.id}: duration invented in "${q}"`);
    }
  }
  const noCredits = catalog.filter((p) => !String(p.credits || '').trim());
  assert.ok(noCredits.length >= 5);
  for (const p of noCredits.slice(0, 10)) {
    const creditFaq = faqsFile.products[p.id].faqs.find((f) =>
      /credits|tokens/i.test(f[1]),
    );
    assert.ok(creditFaq, `${p.id}: no credits FAQ`);
    assert.ok(
      creditFaq[2].includes(CONFIRM),
      `${p.id}: credits answer must say not verified: "${creditFaq[2]}"`,
    );
  }
});

test('every PKR amount in an FAQ answer equals the catalog price', () => {
  for (const p of catalog) {
    for (const [, q, a] of faqsFile.products[p.id].faqs) {
      for (const m of String(a).matchAll(/PKR ([\d,]+)/g)) {
        assert.equal(
          Number(m[1].replace(/,/g, '')),
          Number(p.price),
          `${p.id}: answer states PKR ${m[1]} but price is PKR ${p.price} ("${q}")`,
        );
      }
    }
  }
});

test('no keyword or FAQ mentions a competitor store or a competitor price', () => {
  const banned = [
    'subscheap', 'ocean computer', 'pakera', 'sasta.store', 'subbazaar',
    'king motions', 'malik data centre', 'sunday product', 'stakzey',
    'nexatechcore', 'sadapay', 'sekho.com', 'whizi.io', 'aitoolspak',
    'amazontoolsbuy',
  ];
  // Scan only the per-product maps, not the evidence metadata block, which
  // legitimately names the competitor sources (report §16) for provenance.
  const blob = JSON.stringify(keywordsFile.products) + JSON.stringify(faqsFile.products);
  for (const b of banned) assert.ok(!blob.toLowerCase().includes(b), `output mentions ${b}`);
});

test('keyword volumes are UNKNOWN everywhere (never invented)', () => {
  const sample = catalog.slice(0, 20);
  for (const p of sample) {
    for (const k of buildKeywords(p).keywords) assert.equal(k.volume, 'UNKNOWN');
  }
});

test('generator is deterministic and re-runnable: counts hold on a fresh build', () => {
  const p = catalog.find((x) => x.brand === 'ChatGPT');
  const kw = buildKeywords(p);
  assert.ok(kw.keywords.length >= 100 && kw.keywords.length <= 130);
  assert.ok(kw.keywords.some((k) => k.source === 'RESEARCH'));
  const faqs = buildFaqs(p);
  assert.equal(faqs.length, 70);
  assert.ok(faqs.some((f) => f.topic === 'research-paa'));
});

test('audit script passes 1094/1094', () => {
  const out = execFileSync('node', ['scripts/catalog/audit-product-keywords-faq.mjs'], {
    encoding: 'utf8',
  });
  assert.match(out, /AUDIT PASS: 1094\/1094 products\./);
  assert.match(out, /"failures": 0/);
});

test('SEO validator allows the FAQPage product pages intentionally emit', () => {
  // scripts/seo/run.mjs used to block FAQPage everywhere; the per-product
  // build requires it on approved product pages (first 10 visible FAQs
  // only). Review / AggregateRating stay blocked (unverified claims).
  const run = readFileSync('scripts/seo/run.mjs', 'utf8');
  assert.ok(!run.includes("'Review', 'AggregateRating', 'FAQPage'"));
  assert.ok(run.includes("'Review', 'AggregateRating'"));
  assert.ok(run.includes('FAQPage is deliberately NOT blocked'));
});
