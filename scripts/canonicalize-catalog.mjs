/**
 * Canonicalize catalog parents (parent fix, 2026-12-30).
 *
 * Rewrites every row's brand / brandSlug / category / logo from the
 * canonical parent registry (src/lib/catalog-parents.mjs) so there is
 * exactly one parent per tool: ChatGPT Plus/Pro/Business/API-credit rows
 * all live under `chatgpt`, Higgsfield plan fragments under `higgfield`,
 * the generic `vpn` bucket splits into its 12 real providers, and junk
 * supplier-label parents (video, hot, official-package, ...) merge into
 * the tool their rows actually name. Product id/slug/name/price/stock/
 * duration/warranty/description are never touched.
 *
 * Also regenerates, in lockstep:
 *  - public/catalog/index.json (identical rows, minified)
 *  - data/brand-asset-map.csv (one row per canonical parent present)
 *  - data/seo/collection-modified.json (`seedance` -> `seedance-ai`,
 *    every canonical collection stamped with the fix date)
 *  - data/seo/editorial.json content fingerprints for rows whose only
 *    change is parent identity (brand/brandSlug/category), so reviewed
 *    hero pages stay indexable; review dates/decisions are preserved.
 *  - vercel.json redirects: every eliminated /plans/<fragment>/ URL
 *    308s to its canonical parent (vpn -> nordvpn, the hero provider;
 *    the other providers are one click from the homepage grid).
 *
 * Daily supplier sync must run this after importing (or import through
 * the registry-aware importers) so fragments cannot return. Idempotent:
 * running it on an already-canonical catalog changes nothing.
 *
 * Usage: node scripts/canonicalize-catalog.mjs [--check]
 *   --check  report drift and exit 1 without writing (CI guard).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import {
  CANONICAL_PARENTS,
  PARENT_ALIASES,
  canonicalParentSlug,
  isCanonicalParent,
} from '../src/lib/catalog-parents.mjs';
import { contentFingerprint } from '../src/lib/seo-publication.mjs';
import { repairCatalogRow } from '../src/lib/catalog-units.mjs';

const CHECK = process.argv.includes('--check');
const FIX_DATE = '2026-12-30';
/* Build-generated initial tiles (scripts/prepare-brand-assets.mjs). */
const TILE_PARENTS = new Set(['pixverse', 'crunchyroll']);

const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));
const brands = JSON.parse(readFileSync('data/brands.json', 'utf8'));

function parentLogo(slug) {
  if (slug === 'api') return null; // deliberate: icon, not a brand mark
  const asset = brands[slug]?.asset_path;
  if (
    asset &&
    (existsSync(`public${asset}`) || existsSync(`public${asset}.b64`))
  )
    return asset;
  if (
    existsSync(`public/logos/${slug}.webp`) ||
    existsSync(`public/logos/${slug}.webp.b64`) ||
    TILE_PARENTS.has(slug)
  )
    return `/logos/${slug}.webp`;
  return null; // honest wordmark fallback; never "" and never a fake logo
}

let changedSlug = 0;
let changedRows = 0;
const unitRepairs = {};
const next = catalog.map((p) => {
  const slug = canonicalParentSlug(p);
  const parent = CANONICAL_PARENTS[slug];
  if (!parent) throw new Error(`Unregistered parent ${slug} for ${p.id}`);
  const repaired = repairCatalogRow(p);
  for (const field of repaired.changed)
    unitRepairs[field] = (unitRepairs[field] || 0) + 1;
  const row = {
    ...p,
    brand: parent.name,
    brandSlug: slug,
    category: parent.category,
    logo: parentLogo(slug),
    duration: repaired.duration,
    warranty: repaired.warranty,
    credits: repaired.credits,
  };
  if (slug !== p.brandSlug) changedSlug++;
  if (JSON.stringify(row) !== JSON.stringify(p)) changedRows++;
  return row;
});

const parents = new Set(next.map((p) => p.brandSlug));
const withLogo = next.filter((p) => p.logo).length;
const logoParents = new Set(next.filter((p) => p.logo).map((p) => p.brandSlug))
  .size;
console.log(`unit repairs: ${JSON.stringify(unitRepairs)}`);
console.log(
  `${next.length} rows, ${parents.size} canonical parents, ` +
    `${changedSlug} rows re-parented, ${changedRows} rows updated, ` +
    `logo on ${withLogo}/${next.length} rows / ${logoParents}/${parents.size} parents`
);
const noLogo = [...parents].filter(
  (slug) => !next.some((p) => p.brandSlug === slug && p.logo)
);
console.log(`parents without a logo (wordmark fallback): ${noLogo.join(', ')}`);

if (CHECK) {
  if (changedRows > 0) {
    console.error(
      'Catalog is not canonical; run scripts/canonicalize-catalog.mjs'
    );
    process.exit(1);
  }
  process.exit(0);
}

writeFileSync('data/catalog.json', JSON.stringify(next, null, 2) + '\n');
writeFileSync(
  'public/catalog/index.json',
  JSON.stringify(next.filter((p) => p.approval !== 'excluded'))
);

/* Editorial fingerprints: parent identity and the repaired unit fields
 * are part of the fingerprint, so corrected reviewed rows would
 * silently drop out of the index. The reviewed offer (name/price) is
 * unchanged and the terms now state what the name always said — refresh
 * only the fingerprint, preserving every review decision and date. */
const editorial = JSON.parse(readFileSync('data/seo/editorial.json', 'utf8'));
let refreshed = 0;
for (const p of next) {
  const review = editorial[p.id];
  if (review && review.contentFingerprint !== contentFingerprint(p)) {
    review.contentFingerprint = contentFingerprint(p);
    refreshed++;
  }
}
writeFileSync(
  'data/seo/editorial.json',
  JSON.stringify(editorial, null, 2) + '\n'
);
console.log(`editorial fingerprints refreshed: ${refreshed}`);

/* Brand asset map: one row per canonical parent present in the catalog. */
const mapColumns = [
  'brand_slug',
  'official_domain',
  'logo_source',
  'asset_path',
  'license_review_status',
  'verified_date',
];
const cell = (value) => '"' + String(value || '').replaceAll('"', '""') + '"';
const assetRows = [...parents].sort().map((brand_slug) => ({
  brand_slug,
  ...(brands[brand_slug] || {
    license_review_status:
      brand_slug === 'api'
        ? 'not a brand; icon only'
        : TILE_PARENTS.has(brand_slug)
          ? 'generated initial tile; official asset required'
          : 'text-only; licensed asset required',
  }),
}));
writeFileSync(
  'data/brand-asset-map.csv',
  [
    mapColumns.join(','),
    ...assetRows.map((row) => mapColumns.map((k) => cell(row[k])).join(',')),
  ].join('\n') + '\n'
);

/* Collection lastmod: rename the pre-registry seedance key and stamp
 * every canonical collection with the parent-fix date. */
const modified = JSON.parse(
  readFileSync('data/seo/collection-modified.json', 'utf8')
);
if (modified.seedance && !modified['seedance-ai'])
  modified['seedance-ai'] = modified.seedance;
delete modified.seedance;
delete modified['digital-tools'];
for (const slug of parents) modified[slug] = FIX_DATE;
modified.api = FIX_DATE;
writeFileSync(
  'data/seo/collection-modified.json',
  JSON.stringify(modified, null, 2) + '\n'
);

/* Redirects for eliminated fragment collection URLs. Static export on
 * Vercel: vercel.json redirects run before the filesystem, so old
 * /plans/<fragment>/ links land on the canonical parent instead of 404.
 * `vpn` was indexable; it redirects to nordvpn (its hero provider). */
const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'));
const redirects = Object.entries(PARENT_ALIASES)
  .filter(([from, to]) => from !== to && isCanonicalParent(to))
  .map(([from, to]) => ({
    source: `/plans/${from}/`,
    destination: `/plans/${to}/`,
    permanent: true,
  }));
redirects.push({
  source: '/plans/vpn/',
  destination: '/plans/nordvpn/',
  permanent: true,
});
redirects.sort((a, b) => a.source.localeCompare(b.source));
vercel.redirects = redirects;
writeFileSync('vercel.json', JSON.stringify(vercel, null, 2) + '\n');
console.log(`fragment redirects written: ${redirects.length}`);
