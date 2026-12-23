/**
 * Import NEW products from a Canboso supplier API snapshot (GET products only;
 * this script never calls the API and never purchases).
 *
 * Usage:
 *   node scripts/catalog/import-supplier-products.mjs <snapshot.json> \
 *     [--rate 276.6] [--markup 1.5] [--date 2026-12-22] [--dry-run]
 *
 * Rules (owner directive 2026-12-22):
 * - Only products whose normalized name is not already in data/catalog.json.
 * - Selling price = USD amount x rate (PKR per USDT) x markup, rounded to the
 *   nearest PKR 10 (floor PKR 50). Existing product prices are never touched.
 * - The API has no image field: known brands reuse their existing logo asset,
 *   new brands get a generated initial tile (scripts/prepare-brand-assets.mjs),
 *   brands with no asset keep the wordmark fallback (logo: null).
 * - In stock + complete facts (brand, duration, stated warranty incl.
 *   "no warranty", describable access) -> approved + editorial review entry,
 *   so the page is indexable with the fact-based SEO template.
 * - Out of stock, incomplete, or risky (OTP / credential / account-sale
 *   signals, matching the existing pending rules) -> pending (noindex),
 *   still listed with honest SEO copy.
 * - Supplier descriptions are NEVER copied (they contain credentials and
 *   unverified claims); public copy is built from parsed name facts only.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { normalize } from '../import-catalog.mjs';
import { contentFingerprint } from '../../src/lib/seo-publication.mjs';

const args = process.argv.slice(2);
const snapshotPath = args.find((a) => !a.startsWith('--'));
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const RATE = Number(opt('rate', '276.6')); // PKR per USDT, Bitget 2026-12-22
const MARKUP = Number(opt('markup', '1.5')); // +50%
const DATE = opt('date', '2026-12-22');
const DRY = args.includes('--dry-run');
if (!snapshotPath) throw new Error('Snapshot path required');

const snapshot = JSON.parse(readFileSync(snapshotPath, 'utf8'));
const supplier = snapshot.products;
const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));
const brands = JSON.parse(readFileSync('data/brands.json', 'utf8'));
const editorial = JSON.parse(readFileSync('data/seo/editorial.json', 'utf8'));
const inventory = JSON.parse(readFileSync('data/inventory.json', 'utf8'));

export const normName = (s) =>
  String(s)
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');

/** Strip emojis and seller marketing tags; keep every plan fact. */
export function cleanSupplierName(raw) {
  return String(raw)
    .normalize('NFKC')
    .replace(/\[(?:king|queen|cdk|hot|random|auto add)\]/gi, ' ')
    .replace(/\([^)]*(?:exclusive|official package|new package)[^)]*\)/gi, ' ')
    .replace(/\bflash sale\b/gi, ' ')
    .replace(/\bsale off\b/gi, ' ')
    .replace(/^[^\p{L}\p{N}]+/u, '')
    .replace(/^vip\b[\s🔥]*/iu, '')
    .replace(/^\(?([^()]{1,30})\)\s*/, (m, inner) =>
      /no limit|auto add|only android/i.test(inner) ? `${inner.replace(/^\(/, '')} ` : m
    )
    .replace(/[^\p{L}\p{N}+#&/().,'’%~:$ -]/gu, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s\-–—|]+|[\s\-–—|]+$/g, '')
    .trim();
}

/* Brand overrides for names the shared brandRules miss or misassign.
   [pattern, brand, brandSlug, category] — first match wins. */
const brandOverrides = [
  [/gmail|googlemail/i, 'Google', 'google', 'productivity'],
  [/pixverse/i, 'PixVerse', 'pixverse', 'video'],
  [/crunchyroll/i, 'Crunchyroll', 'crunchyroll', 'entertainment'],
  [/elevanlabs|elevenlabs/i, 'ElevenLabs', 'elevenlabs', 'video'],
  [/vidiq/i, 'vidIQ', 'vidiq', 'youtube-seo'],
  [/\bytb premium\b|youtube/i, 'YouTube', 'youtube', 'entertainment'],
  [/veo\s?[34]|antigravity/i, 'Gemini', 'gemini', 'ai-chat'],
  [/meitu/i, 'meitu', 'meitu', 'design'],
  [/loveable|lovable/i, 'Lovable', 'lovable', 'coding'],
  [/\bwink\b/i, 'wink', 'wink', 'video'],
  [/codex/i, 'apigpt', 'apigpt', 'software'],
  [/express\s*vpn/i, 'express', 'express', 'security'],
  [/\bhma\b/i, 'hma vpn', 'hma-vpn', 'security'],
  [/proton\s*vpn/i, 'proton', 'proton', 'security'],
  [/\bhigg/i, 'Higgsfield', 'higgfield', 'video'],
  [/seedance/i, 'seedance', 'seedance', 'video'],
  [/stock x account|account x stock/i, 'x', 'x', 'software'],
  [/gpm/i, 'GPM Login', 'gpm-login', 'software'],
  [/nord\s*vpn/i, 'NordVPN', 'nordvpn', 'security'],
  [/wispr flow/i, 'wispr flow', 'wispr-flow', 'productivity'],
  [/\baws\b/i, 'aws', 'aws', 'software'],
  [/\bkrea\b/i, 'krea', 'krea', 'design'],
  [/open\s?art/i, 'openart', 'openart', 'design'],
  [/\bmuse\b/i, 'Muse AI', 'muse-ai', 'video'],
];

/* Account-sale / credential signals that keep a listing pending, matching
   the existing pending set (Gmail/Hotmail/OTP/clone/stock accounts).
   "edu" or "unlimited" alone do not flag: existing approved rows carry
   those plan labels with risk resolved. */
const RISKY =
  /gmail|googlemail|hotmail|outlook|\botp\b|2fa|password|credential|cookie|clone account|stock .*account|\brent\b|followers|ancient .*channel|soaked|login phone|edu live|tiktok.*(?:live|shop|cart|shopping)|buff \d/i;

const STANDARD_ACCESS =
  'Access is confirmed on WhatsApp before payment; no passwords or security codes are requested';

function parseWarranty(name, base) {
  if (/without warranty|not under warranty|not guaranteed|does not have warranty/i.test(name))
    return 'no warranty';
  if (/full coverage/i.test(name)) return 'full warranty';
  const coverage = name.match(/(\d+)\s*D\s+coverage/i);
  if (coverage) return `${coverage[1]}D warranty`;
  if (base.warranty !== 'Not specified')
    return base.warranty.replace(/\s*\(listed; unverified\)$/i, '');
  return 'Not specified';
}

function parseDuration(name, base) {
  if (/permanent/i.test(name)) return 'Permanent';
  if (/redeem/i.test(name) && base.duration === 'Not specified')
    return 'One-time credit redeem';
  const limit = name.match(/(\d+)-(day|month) limit/i);
  if (limit) return `${limit[1]} ${limit[2]}${limit[1] === '1' ? '' : 's'}`;
  const dayRange = name.match(/(\d+)\s*-\s*(\d+)D\b/);
  if (dayRange && !/warranty/i.test(name.slice(dayRange.index, dayRange.index + dayRange[0].length + 9)))
    return `${dayRange[1]}–${dayRange[2]} days`;
  const toRange = name.match(/(\d+) to (\d+) months/i);
  if (toRange) return `${toRange[1]}–${toRange[2]} months`;
  const termWarranty = name.match(/(\d+)-(month|day) warranty \d/i);
  if (termWarranty) return `${termWarranty[1]} ${termWarranty[2]}${termWarranty[1] === '1' ? '' : 's'}`;
  const range = name.match(/(\d+)-(\d+) days warranty/i);
  if (range) return `${range[1]}–${range[2]} days`;
  if (/first month warranty/i.test(name)) return '1 month';
  if (/\[1M\]/i.test(name)) return '1 month';
  if (/gamma/i.test(name) && /10-year warranty/i.test(name)) return '10 years';
  // "2D coverage" is warranty, not a second duration.
  return base.duration
    .replace(/\s*\/\s*\d+ days?$/i, (m) => (/coverage/i.test(name) ? '' : m))
    .replace(/^1 (months|years|days|hours)$/, (m, u) => `1 ${u.slice(0, -1)}`);
}

function parseAccess(name, productType, base) {
  if (productType === 'slot' || /\bslot/i.test(name)) return 'Workspace slot';
  if (productType === 'admin_ultra_invite') return 'Invitation';
  if (productType === 'upgrade_account' || /upgrade|extend/i.test(name))
    return 'Upgrade / renewal';
  if (/shared|sharing/i.test(name)) return 'Shared access';
  if (/private|personal/i.test(name)) return 'Private plan';
  if (/invite|join link|link to join|activation link|gift link/i.test(name))
    return 'Invitation';
  if (/key|license/i.test(name)) return 'License key';
  if (/redeem/i.test(name)) return 'Credit redeem';
  if (/admin/i.test(name)) return 'Admin access';
  if (base.access !== 'Not specified') return base.access;
  return STANDARD_ACCESS;
}

const existingNames = new Set(catalog.map((p) => normName(p.name)));
const existingIds = new Set(catalog.map((p) => p.id));
const logoByBrand = new Map();
for (const p of catalog) if (p.logo && !logoByBrand.has(p.brandSlug)) logoByBrand.set(p.brandSlug, p.logo);
// New brands with a generated initial tile (prepare-brand-assets.mjs).
const TILE_BRANDS = new Set(['pixverse', 'crunchyroll']);

const report = {
  api: supplier.length,
  duplicatesSkipped: 0,
  addedApproved: 0,
  addedPending: 0,
  pendingReasons: {},
  newBrands: new Set(),
  examples: [],
};
const additions = [];

for (const item of supplier) {
  if (existingNames.has(normName(item.name))) {
    report.duplicatesSkipped++;
    continue;
  }
  const name = cleanSupplierName(item.name);
  const price = Math.max(50, Math.round((item.price.amount * RATE * MARKUP) / 10) * 10);
  const available = item.availability?.available;
  const stock =
    available === null || available === undefined
      ? 'unconfirmed'
      : available > 0
        ? 'in-stock'
        : 'out-of-stock';
  const id =
    'PK-' +
    createHash('sha256').update(`canboso:${item.productId}`).digest('hex').slice(0, 12).toUpperCase();
  if (existingIds.has(id)) throw new Error(`Duplicate id ${id}`);

  const base = normalize(
    {
      Source: 'canboso',
      ProductID: item.productId,
      Name: item.name,
      Category: 'none',
      SellingPricePKR: String(price),
      AvailableStock: available ?? '',
      ListingStatus: stock === 'in-stock' ? 'In stock' : '',
      RateDate: DATE,
    },
    {},
    brands,
    {}
  );

  const override = brandOverrides.find(([re]) => re.test(name));
  const brand = override?.[1] ?? base.brand;
  const brandSlug = override?.[2] ?? base.brandSlug;
  const category = override?.[3] ?? base.category;
  if (!catalog.some((p) => p.brandSlug === brandSlug)) report.newBrands.add(brandSlug);

  const duration = parseDuration(name, base);
  let warranty = parseWarranty(name, base);
  // One-time credit redeem rows follow the existing approved convention:
  // no warranty is promised on the page (stated, not invented coverage).
  if (duration === 'One-time credit redeem' && warranty === 'Not specified')
    warranty = 'No warranty promised on this page; coverage is confirmed on WhatsApp before payment';
  const access = parseAccess(name, item.productType, base);
  const risky = RISKY.test(name);
  const contradictory = /\(not available\)/i.test(name);

  const reasons = [];
  if (stock !== 'in-stock') reasons.push(stock === 'out-of-stock' ? 'out-of-stock' : 'stock-unconfirmed');
  if (brandSlug === 'digital-tools') reasons.push('brand-unresolved');
  if (duration === 'Not specified' || /unverified/i.test(duration)) reasons.push('duration-unresolved');
  if (warranty === 'Not specified') reasons.push('warranty-unstated');
  if (risky) reasons.push('risky-account-or-credential');
  if (contradictory) reasons.push('supplier-says-not-available');
  const approved = reasons.length === 0;

  const money = `PKR ${price.toLocaleString('en-PK')}`;
  const description = approved
    ? `${name} is a ${duration} ${brand} offer listed at ${money} in Pakistan. Access: ${access}. Warranty: ${warranty}. Confirm the exact package on WhatsApp before payment.`
    : `${name} is listed at ${money} in Pakistan. Duration: ${duration}. Warranty: ${warranty}. Availability and access require seller verification before this offer can be ordered; confirm on WhatsApp.`;

  const logo =
    logoByBrand.get(brandSlug) ??
    (existsSync(`public/logos/${brandSlug}.webp`) || TILE_BRANDS.has(brandSlug)
      ? `/logos/${brandSlug}.webp`
      : null);

  const product = {
    id,
    slug: `${name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100)}-${id.toLowerCase()}`,
    name,
    brand,
    brandSlug,
    category,
    price,
    duration,
    warranty,
    access: approved ? access : base.access,
    credits: base.credits,
    stock: contradictory ? 'unconfirmed' : stock,
    approval: approved ? 'approved' : 'pending',
    description,
    date: DATE,
    logo,
    purchasable: approved && stock === 'in-stock',
    risk: risky,
    renewal: approved
      ? 'Manual renewal; confirm the next price before renewal.'
      : 'Renewal terms are not confirmed. Do not assume automatic renewal or the same renewal price.',
  };
  additions.push(product);
  if (approved) {
    report.addedApproved++;
    editorial[id] = {
      reviewedAt: DATE,
      contentFingerprint: contentFingerprint(product),
      distinctIntent: true,
      usefulContent: true,
      publication: 'ready',
    };
  } else {
    report.addedPending++;
    for (const r of reasons) report.pendingReasons[r] = (report.pendingReasons[r] || 0) + 1;
  }
  inventory[id] = { stock: product.stock, checkedAt: DATE };
  if (report.examples.length < 8 && approved)
    report.examples.push(`${name} — USD ${item.price.amount} -> ${money}`);
}

const slugs = new Set(catalog.map((p) => p.slug));
for (const p of additions) {
  if (slugs.has(p.slug)) throw new Error(`Duplicate slug ${p.slug}`);
  slugs.add(p.slug);
}

console.log(
  JSON.stringify(
    { ...report, newBrands: [...report.newBrands], catalogBefore: catalog.length, catalogAfter: catalog.length + additions.length },
    null,
    2
  )
);
if (!DRY) {
  const next = [
    ...catalog.filter((p) => p.sourceType !== 'seller-listed'),
    ...additions,
    ...catalog.filter((p) => p.sourceType === 'seller-listed'),
  ];
  writeFileSync('data/catalog.json', JSON.stringify(next, null, 2) + '\n');
  writeFileSync('data/seo/editorial.json', JSON.stringify(editorial, null, 2) + '\n');
  writeFileSync('data/inventory.json', JSON.stringify(inventory, null, 2) + '\n');
  writeFileSync(
    'public/catalog/index.json',
    JSON.stringify(next.filter((p) => p.approval !== 'excluded'))
  );
}
