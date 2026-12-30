import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  CANONICAL_PARENTS,
  JUNK_PARENT_WORDS,
  PARENT_ALIASES,
  canonicalParentSlug,
  detectCanonicalParent,
  isCanonicalParent,
} from '../src/lib/catalog-parents.mjs';
import {
  INDEXABLE_COLLECTIONS,
  HEROES_BY_COLLECTION,
  PRIORITY_COLLECTIONS,
} from '../src/lib/indexable-allowlist.mjs';
import { normalize } from '../scripts/import-catalog.mjs';

const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));
const byParent = new Map();
for (const p of catalog) {
  if (!byParent.has(p.brandSlug)) byParent.set(p.brandSlug, []);
  byParent.get(p.brandSlug).push(p);
}

test('parent fix: 281 fragment parents merged into 135 canonical parents', () => {
  assert.equal(catalog.length, 1138);
  assert.equal(byParent.size, 135);
  assert.equal(Object.keys(CANONICAL_PARENTS).length, 135);
  for (const slug of byParent.keys())
    assert.ok(isCanonicalParent(slug), `${slug} is canonical`);
  // One parent per tool: every ChatGPT plan family inside chatgpt.
  assert.equal(byParent.get('chatgpt').length, 62);
  assert.equal(byParent.get('higgsfield').length, 26);
  assert.equal(byParent.get('gemini').length, 112);
  assert.equal(byParent.get('tiktok').length, 24);
  assert.equal(byParent.get('elevenlabs').length, 24);
  // The generic vpn bucket is gone; providers are their own parents.
  assert.equal(byParent.has('vpn'), false);
  assert.equal(byParent.get('express').length, 16);
  assert.equal(byParent.get('nordvpn').length, 10);
  assert.equal(byParent.get('surfshark').length, 5);
  // Junk supplier-label parents no longer exist.
  for (const junk of [
    'video',
    'hot-video',
    'hot',
    'new',
    'super',
    'only',
    'genuine',
    'official-package',
    'slot-chat',
    'chat-gpt',
    'admin-cavan',
    'higgsfield-starter',
    'gamma-plus',
    'telegram-pretium',
    'tiktok-vietnam',
    '200m-credit',
  ])
    assert.equal(byParent.has(junk), false, `${junk} merged away`);
});

test('parent fix: clean display names, one category and logo per parent', () => {
  for (const [slug, rows] of byParent) {
    const parent = CANONICAL_PARENTS[slug];
    for (const p of rows) {
      assert.equal(p.brand, parent.name, `${p.id} brand`);
      assert.equal(p.category, parent.category, `${p.id} category`);
      assert.notEqual(p.logo, '', `${p.id} logo never empty string`);
      if (p.logo)
        assert.ok(
          existsSync(`public${p.logo}`) ||
            existsSync(`public${p.logo}.b64`) ||
            ['pixverse', 'crunchyroll'].includes(slug),
          `${p.id} logo file ${p.logo}`
        );
    }
    assert.ok(
      !/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(parent.name),
      `${slug} display name has no emoji`
    );
    const logos = new Set(rows.map((p) => p.logo));
    assert.equal(logos.size, 1, `${slug} logo uniform across variants`);
  }
  const withLogo = catalog.filter((p) => p.logo).length;
  assert.ok(withLogo >= 1100, `${withLogo}/1138 rows carry a logo`);
  const logoParents = [...byParent].filter(([, rows]) => rows[0].logo).length;
  assert.ok(logoParents >= 123, `${logoParents}/135 parents carry a logo`);
});

test('parent fix: indexability not widened, vpn hero moved to nordvpn', () => {
  assert.equal(INDEXABLE_COLLECTIONS.length, 35);
  assert.equal(Object.keys(HEROES_BY_COLLECTION).length, 32);
  assert.ok(INDEXABLE_COLLECTIONS.includes('nordvpn'));
  assert.equal(INDEXABLE_COLLECTIONS.includes('vpn'), false);
  assert.deepEqual(HEROES_BY_COLLECTION.nordvpn, ['PK-91EEFE76403C']);
  for (const slug of INDEXABLE_COLLECTIONS)
    assert.ok(slug === 'api' || byParent.has(slug), `indexable ${slug} exists`);
  for (const slug of PRIORITY_COLLECTIONS)
    assert.ok(byParent.has(slug), `priority ${slug} exists`);
});

test('parent fix: fragment URLs redirect to canonical parents', () => {
  const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'));
  const redirects = new Map(
    (vercel.redirects ?? []).map((r) => [r.source, r.destination])
  );
  assert.equal(redirects.size, 219);
  for (const [from, to] of Object.entries(PARENT_ALIASES))
    assert.equal(
      redirects.get(`/plans/${from}/`),
      `/plans/${to}/`,
      `${from} -> ${to}`
    );
  assert.equal(redirects.get('/plans/vpn/'), '/plans/nordvpn/');
  assert.equal(redirects.get('/plans/video/'), '/plans/google/');
  assert.equal(redirects.get('/plans/chat-gpt/'), '/plans/chatgpt/');
});

test('parent fix: importer detection cannot re-fragment parents', () => {
  const cases = [
    ['Higgsfield Starter 60 credits 1 month', 'higgsfield'],
    ['🔥Higgsfield Ultra 9K credits', 'higgsfield'],
    ['ChatGPT Plus 1 month', 'chatgpt'],
    ['SLOT CHAT GPT BUSINESS 1 MONTH', 'chatgpt'],
    ['200M Credit API Codex 14 Days', 'chatgpt'],
    ['(Official package) ElevanLabs 131K Credit', 'elevenlabs'],
    ['Link Gift EleveneReadr Ultra 1 year', 'elevenreader'],
    ['[ HOT NEW ] VIETNAMESE TIKTOK 1000+ FOLLOWERS', 'tiktok'],
    ['Admin Cavan Pro 50 SLOT 12 Months', 'canva'],
    ['🎬 Video fix Google Family error for 12 months', 'google'],
    ['NordVPN Premium 1 year', 'nordvpn'],
    ['Express VPN 12 months', 'express'],
    ['KEY HMA AND/PC 20-30 DAYS', 'hma-vpn'],
    ['Gamma Plus 40K credits', 'gamma'],
    ['Seedance 2.5 700-1K credits', 'seedance-ai'],
    ['Upgrade to Telegram Premium 3 months', 'tele'],
    ['ADMIN ULTRA FULL FAM X20 FULL QUOTA', 'gemini'],
    ['100K Image and Video API Credits – Seedance, Veo, Muse, Kling', 'api'],
    ['VidIQ Boost - YouTube Advanced tools', 'vidiq'],
    ['Key Office 2024 Pro Plus Permanent', 'microsoft'],
    ['Grammrly Premium 1 year', 'grammarly'],
  ];
  for (const [name, slug] of cases)
    assert.equal(detectCanonicalParent(name), slug, name);
  // Unresolved names park for review instead of minting junk parents.
  for (const name of [
    'KING STAND 700-850 credit 1 month',
    'Boost 1000 users using Bot for 1 month',
    'Beautiful edu 1 year',
    'EDU Mail Method',
    'Hot New Official Package Super Sale',
  ])
    assert.equal(detectCanonicalParent(name), null, name);
  for (const word of JUNK_PARENT_WORDS)
    assert.equal(isCanonicalParent(word), false, `${word} never a parent`);
});

test('parent fix: normalize() assigns canonical parents', () => {
  const row = {
    Source: 'test',
    ProductID: '1',
    Name: 'Higgsfield Starter 60 credits 1 month full warranty',
    Category: 'none',
    SellingPricePKR: '1000',
    AvailableStock: '5',
    ListingStatus: 'In stock',
    RateDate: '2026-12-30',
  };
  const product = normalize(row, {}, {}, {});
  assert.equal(product.brandSlug, 'higgsfield');
  assert.equal(product.brand, 'Higgsfield');
  assert.equal(product.category, 'video');
  const junk = normalize(
    { ...row, ProductID: '2', Name: 'Hot New Super Sale Package 1 month' },
    {},
    {},
    {}
  );
  assert.equal(junk.brandSlug, 'digital-tools');
});

test('parent fix: canonical resolution is idempotent on the catalog', () => {
  for (const p of catalog)
    assert.equal(canonicalParentSlug(p), p.brandSlug, p.id);
});

test('parent fix: homepage shows all parents, priority first, no mobile hiding', () => {
  const collections = readFileSync('src/lib/collections.ts', 'utf8');
  assert.match(collections, /export function homeCollections/);
  assert.match(collections, /PRIORITY_COLLECTIONS/);
  assert.doesNotMatch(
    collections,
    /homeCollections[\s\S]{0,400}isIndexableCollection\(g\.slug\)/
  );
  const page = readFileSync('src/app/page.tsx', 'utf8');
  assert.match(page, /HomeParentGrid/);
  assert.match(page, /All tools, one card each/);
  const grid = readFileSync('src/components/home-parent-grid.tsx', 'utf8');
  assert.match(grid, /type="search"/);
  assert.match(grid, /presentCategories/);
  const globals = readFileSync('src/app/globals.css', 'utf8');
  assert.doesNotMatch(globals, /\.home-collection-grid > \*:nth-child/);
});

test('parent fix: editorial /plans/ links use canonical parents only', () => {
  // check:export failed CI on related/guide links to eliminated fragment
  // parents (n8n-starter, google-ai, akool-pro, tv360-standard). Every
  // hard-coded /plans/<slug>/ href in editorial sources must be canonical.
  for (const file of [
    'src/lib/collection-guides.ts',
    'src/lib/guides.ts',
    'data/seo/collection-content.json',
    'data/seo/additional-guides.json',
  ]) {
    const text = readFileSync(file, 'utf8');
    for (const [, slug] of text.matchAll(/\/plans\/([a-z0-9-]+)\//g))
      assert.ok(
        isCanonicalParent(slug),
        `${file} links to non-canonical parent ${slug}`
      );
  }
});
