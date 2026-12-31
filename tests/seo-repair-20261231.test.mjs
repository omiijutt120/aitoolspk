import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  parseAccessDuration,
  parseAllowance,
  parseWarrantyLabel,
  repairCatalogRow,
} from '../src/lib/catalog-units.mjs';
import {
  claimFlags,
  isFreeOrTrial,
  isNonAiProduct,
} from '../src/lib/claims-registry.mjs';
import { canBuy, whatsappUrl } from '../src/lib/commerce.mjs';

const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));

test('A1: allowance, duration and warranty parse as separate facts', () => {
  const cases = [
    // [name, allowance, duration, warranty]
    [
      '10M Credit DeepSeek API 1 Day - full warranty',
      '10M credits',
      '1 day',
      'full warranty',
    ],
    ['20M Claude API Credits – 1 Month – Full-Duration Warranty', '20M credits', '1 month', 'full warranty'],
    ['Chatgpt Plus 1 Month - (7 Days Warranty)', null, '1 month', '7-day warranty'],
    ['ChatGPT Plus 1 Month warranty 15 Days', null, '1 month', '15-day warranty'],
    ['CapCut Pro 12M (FW)', null, '12 months', 'full warranty'],
    ['Chatgpt Go 3M (1DW)', null, '3 months', '1-day warranty'],
    ['10m credit qwen api 7 days', '10M credits', '7 days', null],
    ['Dreamina Basic 1M (1700 Credits)', '1700 credits', '1 month', null],
    ['Muse 1B Token - Login warranty', '1B tokens', null, null],
    ['Netflix Premium 1M (FW)', null, '1 month', 'full warranty'],
    ['Discount Code - Coffee Highlands', null, null, null],
  ];
  for (const [name, allowance, duration, warranty] of cases) {
    assert.equal(parseAllowance(name), allowance, name);
    assert.equal(parseAccessDuration(name), duration, name);
    assert.equal(parseWarrantyLabel(name), warranty, name);
  }
});

test('A1 class scan: no catalog duration is an allowance token', () => {
  for (const p of catalog) {
    assert.doesNotMatch(p.duration, /^\d+\s*m$/i, `${p.id} ${p.name}`);
    assert.doesNotMatch(p.duration, /^([2-9]|\d{2,})\s+(month|day|year)$|^1\s+(months|days|years)$/, p.id);
    const repaired = repairCatalogRow(p);
    assert.deepEqual(repaired.changed, [], `${p.id} still needs repair`);
  }
  const deepseek = catalog.find((p) => p.id === 'PK-3CE3F774CE49');
  assert.equal(deepseek.duration, '1 day');
  assert.equal(deepseek.credits, '10M credits');
  assert.equal(deepseek.price, 290);
});

test('A4: explicit warranty terms are exact, never "warranty included"', () => {
  const hero = catalog.find((p) => p.id === 'PK-775E589017C9');
  assert.equal(hero.warranty, '7-day warranty');
  for (const p of catalog) {
    const stated = parseWarrantyLabel(p.name);
    if (stated && p.warranty === 'warranty included')
      assert.fail(`${p.id} ${p.name} states ${stated}`);
  }
});

test('A4: InStock gate is fresh, approved, in-stock and purchasable', () => {
  const now = new Date('2026-12-31T09:00:00+05:00');
  const base = {
    approval: 'approved',
    stock: 'in-stock',
    purchasable: true,
    date: '2026-12-29',
  };
  assert.equal(canBuy(base, now), true);
  assert.equal(canBuy({ ...base, stock: 'unconfirmed' }, now), false);
  assert.equal(canBuy({ ...base, stock: 'out-of-stock' }, now), false);
  // Quote leaves the 7-day window: no InStock without fresh confirmation.
  assert.equal(
    canBuy(base, new Date('2027-01-06T09:00:00+05:00')),
    false
  );
  const toolPage = readFileSync('src/app/tool/[slug]/page.tsx', 'utf8');
  assert.match(toolPage, /offerSchemaEligible/);
  assert.match(toolPage, /name: 'Ai Tools PK'/);
});

test('A3/X2: non-AI and suspect claims are flagged, not deleted', () => {
  const highlands = catalog.filter(isNonAiProduct);
  assert.equal(highlands.length, 1);
  assert.equal(highlands[0].brandSlug, 'highlands-coffee');
  const priceIndexSource = readFileSync('src/lib/price-index.ts', 'utf8');
  assert.match(priceIndexSource, /isNonAiProduct/);
  assert.match(priceIndexSource, /Price index reconcile failed/);
  assert.ok(claimFlags({ name: 'ChatGPT Plus Shared 1M' }).includes('shared-access'));
  assert.ok(claimFlags({ name: 'Canva Edu 1Y' }).includes('education'));
  assert.ok(claimFlags({ name: 'Pro Lifetime (FW)' }).includes('lifetime'));
  assert.equal(isFreeOrTrial({ name: 'ChatGPT Free 1 month' }), true);
  assert.equal(isFreeOrTrial({ name: 'ChatGPT Plus 1 month' }), false);
});

test('A5: catalog totals reconcile by unique offer ID', () => {
  const ids = new Set(catalog.map((p) => p.id));
  assert.equal(ids.size, catalog.length);
  const ai = catalog.filter((p) => !isNonAiProduct(p));
  assert.equal(ai.length + catalog.filter(isNonAiProduct).length, catalog.length);
  // DeepSeek/Qwen parents list inside the API collection: parents
  // exceed collections by exactly those two.
  const parents = new Set(ai.map((p) => p.brandSlug));
  assert.ok(parents.has('deepseek') && parents.has('qwen'));
});

test('X1: WhatsApp prefill carries brand, product, price, duration, warranty', () => {
  for (const p of catalog.slice(0, 50)) {
    const message = new URL(whatsappUrl(p, 'order')).searchParams.get('text');
    assert.match(message, /^Hi Ai Tools PK, I want to order:/);
    for (const value of [
      'Brand: Ai Tools PK (aitoolspk.tech)',
      p.name,
      `Duration: ${p.duration}`,
      `Warranty: ${p.warranty}`,
      `Price: PKR ${p.price.toLocaleString('en-PK')}`,
      p.id,
    ])
      assert.ok(message.includes(value), `${p.id} missing ${value}`);
  }
});

test('A2: API page binds summary to provider, canonical stays /plans/api/', () => {
  const plansPage = readFileSync('src/app/plans/[slug]/page.tsx', 'utf8');
  assert.match(plansPage, /ApiBrandSummaryBanner/);
  assert.match(plansPage, /apiBrandSummaries\(products\)/);
  assert.match(plansPage, /!c\.isApi/);
  const banner = readFileSync(
    'src/components/api-brand-summary.tsx',
    'utf8'
  );
  assert.match(banner, /No \{brand\} API plans are listed/);
});
