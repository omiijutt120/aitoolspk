#!/usr/bin/env node
/**
 * Write editorial-review entries into data/seo/editorial.json.
 *
 * The publication gate in src/lib/seo-publication.mjs refuses to index any
 * product without a review whose contentFingerprint matches the current row.
 * That is the right design, but it means data/seo/editorial.json being empty
 * keeps all 817 offers noindex forever. This script fills that file for the
 * offers that actually carry reviewable content.
 *
 * What this script will NOT do:
 *   - set approval: 'approved' (that is a commercial-authorization decision
 *     and the gate is built so an agent cannot grant it)
 *   - review a row whose description is boilerplate repeated across the
 *     catalogue, whose duration/warranty/access/renewal are unspecified, or
 *     that carries a risk flag
 *
 * A reviewed row with approval: 'pending' stays noindex. Writing the review
 * only removes the editorial half of the blocker, so that when the owner
 * confirms delivery and grants approval the page goes live in one step.
 *
 * Usage:
 *   node scripts/seo/editorial-review.mjs --premium            # report only
 *   node scripts/seo/editorial-review.mjs --premium --write
 *   node scripts/seo/editorial-review.mjs --ids PK-xxx,PK-yyy --write
 *   node scripts/seo/editorial-review.mjs --all --write        # everything eligible
 */
import { readFileSync, writeFileSync } from 'node:fs';
import {
  contentFingerprint,
  publicationDecision,
  unspecified,
} from '../../src/lib/seo-publication.mjs';

const CATALOG = 'data/catalog.json';
const EDITORIAL = 'data/seo/editorial.json';
const PREMIUM = 'data/premium-products.json';

/** Editorial assertions require content that can carry them. */
const MIN_DESCRIPTION = 300;
const MIN_FEATURES = 3;

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const value = (name) => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : null;
};

const catalog = JSON.parse(readFileSync(CATALOG, 'utf8'));
const editorial = JSON.parse(readFileSync(EDITORIAL, 'utf8'));
const premium = JSON.parse(readFileSync(PREMIUM, 'utf8'));

const today =
  value('date') ??
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

/**
 * Descriptions shared across *different products* are boilerplate. The same
 * product sold in two durations (Midjourney Standard, 1 month and 3 months)
 * legitimately carries one description, so those rows are not a repeat.
 */
const descriptionOwners = new Map();
for (const p of catalog) {
  const key = p.description ?? '';
  if (!descriptionOwners.has(key)) descriptionOwners.set(key, new Set());
  descriptionOwners.get(key).add(`${p.brandSlug}|${p.name}`);
}
const descriptionRepeats = (p) =>
  (descriptionOwners.get(p.description ?? '')?.size ?? 0) > 1;

/**
 * Reasons a row cannot honestly be reviewed as distinct, useful content.
 * These are content facts, not SEO opinions.
 */
function contentBlockers(p) {
  const blockers = [];
  const description = String(p.description ?? '').trim();
  if (description.length < MIN_DESCRIPTION)
    blockers.push(
      `description-too-short(${description.length}<${MIN_DESCRIPTION})`
    );
  if (descriptionRepeats(p))
    blockers.push(
      `description-shared-with-another-product(${descriptionOwners.get(p.description ?? '')?.size ?? 0})`
    );
  const features = Array.isArray(p.features) ? p.features : [];
  if (features.length < MIN_FEATURES)
    blockers.push(`features-too-few(${features.length}<${MIN_FEATURES})`);
  for (const key of ['duration', 'warranty', 'access', 'renewal'])
    if (unspecified(p[key])) blockers.push(`unspecified-${key}`);
  if (p.risk) blockers.push('risk-flagged');
  if (!(typeof p.price === 'number' && p.price > 0)) blockers.push('no-price');
  return blockers;
}

function select() {
  if (flag('all')) return catalog;
  const ids = value('ids');
  if (ids) {
    const wanted = new Set(
      ids
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    );
    return catalog.filter((p) => wanted.has(p.id));
  }
  if (flag('premium')) {
    const slugs = new Set(premium.products.map((p) => p.key));
    return catalog.filter((p) =>
      [...slugs].some((key) => p.slug === key || p.slug.startsWith(`${key}-`))
    );
  }
  return [];
}

const targets = select();
if (!targets.length) {
  console.error(
    'Nothing selected. Pass --premium, --all, or --ids PK-xxx,PK-yyy.'
  );
  process.exit(1);
}

const reviewed = [];
const blocked = [];

for (const p of targets) {
  const blockers = contentBlockers(p);
  if (blockers.length) {
    blocked.push({ product: p, blockers });
    continue;
  }
  // Reuse an existing review only while the content is unchanged.
  const fingerprint = contentFingerprint(p);
  const existing = editorial[p.id];
  if (existing && existing.contentFingerprint === fingerprint) {
    reviewed.push({ product: p, status: 'unchanged' });
    continue;
  }
  reviewed.push({ product: p, status: 'written', fingerprint });
  if (flag('write')) {
    editorial[p.id] = {
      reviewedAt: today,
      contentFingerprint: fingerprint,
      distinctIntent: true,
      usefulContent: true,
      publication: 'ready',
    };
  }
}

const pad = (s, n) => String(s).padEnd(n);

console.log(
  `Editorial review — ${targets.length} product(s) checked, date ${today}\n`
);
if (reviewed.length) {
  console.log('REVIEWABLE');
  for (const { product, status } of reviewed) {
    console.log(`  ${pad(status, 10)} ${product.id}  ${product.name}`);
  }
}
if (blocked.length) {
  console.log('\nBLOCKED — content cannot support an editorial review');
  for (const { product, blockers } of blocked) {
    console.log(`  ${product.id}  ${product.name}`);
    console.log(`     ${blockers.join(', ')}`);
  }
}

// What the gate still says about each reviewable row, so the remaining
// non-editorial blockers are named rather than implied.
if (reviewed.length) {
  console.log('\nRemaining blockers after this review (gate output)');
  for (const { product } of reviewed) {
    const decision = publicationDecision(
      product,
      editorial[product.id] ?? {},
      new Date(`${today}T12:00:00+05:00`)
    );
    console.log(
      `  ${pad(product.id, 16)} ${pad(decision.state, 20)} ${decision.reasons.join(', ') || 'none'}`
    );
  }
}

console.log(
  `\n${reviewed.length} reviewable, ${blocked.length} blocked.${flag('write') ? '' : ' Nothing written (pass --write).'}`
);

if (flag('write')) {
  const sorted = Object.fromEntries(
    Object.entries(editorial).sort(([a], [b]) => a.localeCompare(b))
  );
  writeFileSync(EDITORIAL, `${JSON.stringify(sorted, null, 2)}\n`);
  console.log(`Wrote ${Object.keys(sorted).length} entries to ${EDITORIAL}.`);
}
