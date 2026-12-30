import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readFileSync,
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  rmSync,
} from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { tmpdir } from 'node:os';
import {
  premiumProducts,
  mergePremiumProducts,
  preserveCommittedReviews,
} from '../scripts/premium-catalog.mjs';
import { whatsappUrl, whatsappIntent } from '../src/lib/commerce.mjs';

/*
 * Catalog migration 2026-12-29 removed the seller-listed premium rows
 * (Helium 10 / Midjourney / Envato / vidIQ) with the old catalog;
 * data/premium-products.json is now empty and must not resurrect them on
 * import. The premium mechanism itself stays guarded with synthetic
 * definitions so a future owner-authored offer still passes the same
 * evidence, sanitization and idempotence gates.
 */
const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));
const definitions = JSON.parse(
  readFileSync('data/premium-products.json', 'utf8')
);
const brands = JSON.parse(readFileSync('data/brands.json', 'utf8'));

const syntheticDefinitions = {
  updatedAt: '2026-12-29',
  products: [
    {
      key: 'example-tool',
      name: 'Example Tool Pro',
      brand: 'Example',
      brandSlug: 'example',
      category: 'productivity',
      summary: 'Example summary.',
      description: 'Example description with explicit limits.',
      features: ['Feature one'],
      exclusions: [],
      fairUsage: 'Fair usage limits apply.',
      notes: [],
      plans: [
        { slug: 'example-tool-pro', months: 1, price: 2500 },
        { slug: 'example-tool-pro-3-months', months: 3, price: 6000 },
      ],
    },
  ],
};
const syntheticBrands = {
  example: {
    source_verified: true,
    license_review_status: 'approved',
    asset_path: '/logos/example.webp',
  },
};
const additions = premiumProducts(syntheticDefinitions, syntheticBrands);

test('committed premium definitions are empty and catalog has no seller-listed rows', () => {
  assert.deepEqual(definitions.products, []);
  assert.equal(
    catalog.filter((p) => p.sourceType === 'seller-listed').length,
    0
  );
  assert.deepEqual(premiumProducts(definitions, brands), []);
});

test('premium approvals reject blank or placeholder terms after public sanitization', () => {
  const product = additions[0];
  const approved = {
    status: 'approved',
    authorizationEvidence: 'synthetic fixture',
    deliveryEvidence: 'synthetic fixture',
    reviewedAt: '2026-12-29',
    stockCheckedAt: '2026-12-29',
    stockStatus: 'in-stock',
    description: 'Reviewed package and its explicit limits',
    duration: '1 month',
    warranty: 'Seller replacement under agreed exclusions',
    access: 'Authorized invitation',
    renewal: 'Manual renewal with a new quote',
  };
  for (const access of ['https://example.com', '<b> </b>', 'Not specified'])
    assert.throws(
      () =>
        premiumProducts(syntheticDefinitions, syntheticBrands, {}, {
          [product.id]: { ...approved, access },
        }),
      /sanitized public terms/
    );
  const result = premiumProducts(syntheticDefinitions, syntheticBrands, {}, {
    [product.id]: approved,
  }).find((p) => p.id === product.id);
  assert.equal(result.access, approved.access);
  assert.equal(result.warranty, approved.warranty);
  assert.equal(
    result.sellerWarranty,
    false,
    'A narrower reviewed warranty cannot inherit full-duration promises'
  );
  assert.equal(result.description, approved.description);
  assert.equal(result.renewal, approved.renewal);
});

test('clean CI preserves commercial review/exclusion and refuses changed approved prices', () => {
  const generated = additions[0];
  const approved = {
    ...generated,
    approval: 'approved',
    description: 'Reviewed exact terms',
    access: 'Authorized invitation',
  };
  assert.equal(
    preserveCommittedReviews([approved], [generated])[0].approval,
    'approved'
  );
  assert.equal(
    preserveCommittedReviews([approved], [generated])[0].description,
    approved.description
  );
  assert.equal(
    preserveCommittedReviews(
      [{ ...approved, approval: 'excluded' }],
      [generated]
    )[0].approval,
    'excluded'
  );
  assert.throws(
    () =>
      preserveCommittedReviews(
        [approved],
        [{ ...generated, price: generated.price + 1 }]
      ),
    /Reimport locally/
  );
  assert.equal(
    preserveCommittedReviews([approved], [generated], {
      [generated.id]: { status: 'pending' },
    })[0].approval,
    'pending'
  );
});

test('synthetic premium plans produce exact prices and stay pending without approval evidence', () => {
  assert.deepEqual(
    Object.fromEntries(additions.map((p) => [p.slug, p.price])),
    { 'example-tool-pro': 2500, 'example-tool-pro-3-months': 6000 }
  );
  for (const p of additions) {
    assert.equal(p.approval, 'pending');
    assert.equal(p.purchasable, false);
    assert.equal(p.sourceType, 'seller-listed');
    assert.ok(p.features.length > 0 && p.summary && p.fairUsage);
  }
});

test('each premium WhatsApp message preserves duration, PKR price, warranty and identity', () => {
  for (const p of additions) {
    const link = new URL(
      whatsappUrl(p, whatsappIntent(p, new Date('2026-12-29T12:00:00+05:00')))
    );
    assert.equal(link.hostname, 'wa.me');
    assert.equal(link.pathname, '/923714549245');
    for (const value of [
      p.name,
      p.duration,
      p.price.toLocaleString('en-PK'),
      p.warranty,
      p.id,
    ])
      assert.ok(link.searchParams.get('text').includes(value));
  }
  assert.notEqual(additions[0].id, additions[1].id);
});

test('reimports reject collisions and preserve original rows when premium offers are merged', () => {
  assert.deepEqual(mergePremiumProducts(catalog, []), catalog);
  assert.throws(() => mergePremiumProducts(catalog, [catalog[0]]), /Duplicate/);
  assert.throws(
    () =>
      mergePremiumProducts(catalog, [{ ...additions[0], id: catalog[0].id }]),
    /Duplicate/
  );
  assert.throws(
    () =>
      premiumProducts(
        { ...syntheticDefinitions, updatedAt: 'invalid' },
        syntheticBrands
      ),
    /confirmation date/
  );
  assert.throws(
    () =>
      premiumProducts(syntheticDefinitions, syntheticBrands, {}, {
        [additions[0].id]: { status: 'approved' },
      }),
    /Approval evidence/
  );
});

test('clean-checkout imports stay idempotent without the private CSV and never resurrect premium rows', () => {
  const root = path.resolve(tmpdir());
  const dir = mkdtempSync(path.join(root, 'aitoolspk-premium-test-'));
  try {
    mkdirSync(path.join(dir, 'data'));
    mkdirSync(path.join(dir, 'public', 'catalog'), { recursive: true });
    for (const file of [
      'premium-products.json',
      'brands.json',
      'inventory.json',
      'catalog-updates.json',
    ])
      writeFileSync(path.join(dir, 'data', file), readFileSync(`data/${file}`));
    writeFileSync(
      path.join(dir, 'data', 'catalog.json'),
      JSON.stringify(catalog)
    );
    const script = path.resolve('scripts/import-catalog.mjs');
    execFileSync(process.execPath, [script, '--if-present'], { cwd: dir });
    const first = readFileSync(path.join(dir, 'data', 'catalog.json'), 'utf8');
    assert.deepEqual(JSON.parse(first), catalog);
    execFileSync(process.execPath, [script, '--if-present'], { cwd: dir });
    assert.equal(
      readFileSync(path.join(dir, 'data', 'catalog.json'), 'utf8'),
      first
    );
    assert.deepEqual(
      JSON.parse(
        readFileSync(path.join(dir, 'public', 'catalog', 'index.json'), 'utf8')
      ),
      catalog.filter((p) => p.approval !== 'excluded')
    );
  } finally {
    if (
      path.dirname(path.resolve(dir)) !== root ||
      !path.basename(dir).startsWith('aitoolspk-premium-test-')
    )
      throw new Error('Unsafe test cleanup target');
    rmSync(dir, { recursive: true, force: true });
  }
});

test('new offers respect newer stock updates without changing their quoted price date', () => {
  const p = additions[0];
  const updated = premiumProducts(syntheticDefinitions, syntheticBrands, {
    [p.id]: { stock: 'out-of-stock', checkedAt: '2026-12-29' },
  }).find((item) => item.id === p.id);
  assert.equal(updated.stock, 'out-of-stock');
  assert.equal(updated.purchasable, false);
  assert.equal(updated.date, p.date);
  assert.equal(updated.price, p.price);
  assert.equal(whatsappIntent(updated), 'restock');
});
