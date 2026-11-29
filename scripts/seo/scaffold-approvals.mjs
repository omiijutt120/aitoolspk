#!/usr/bin/env node
/**
 * Scaffold private/approvals.json — the owner-only commercial-approval file.
 *
 * Why this exists
 * ---------------
 * Every product page is noindex until src/lib/seo-publication.mjs sees
 * approval: 'approved'. For the owner-authored premium offers that approval
 * comes from private/approvals.json, which scripts/import-catalog.mjs merges
 * during prebuild. That file is gitignored and currently absent, so the
 * committed catalog is 100% pending and no product page can ever index.
 *
 * This script writes the file in the exact shape the gate validates, with the
 * evidence fields left blank on purpose. Blank means "not yet supplied", which
 * keeps the product pending. Filling them in is the owner's act, not this
 * script's: the gate is deliberately built so an agent cannot grant it.
 *
 * The evidence values must never be committed — check-repository.mjs fails the
 * build if authorizationEvidence or deliveryEvidence reaches data/.
 *
 * Usage:
 *   node scripts/seo/scaffold-approvals.mjs            # report, write nothing
 *   node scripts/seo/scaffold-approvals.mjs --write
 *   node scripts/seo/scaffold-approvals.mjs --write --force
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const TARGET = 'private/approvals.json';

/** Must match the id derivation in scripts/premium-catalog.mjs exactly. */
const premiumId = (slug) =>
  'PK-' +
  createHash('sha256')
    .update(`aitoolspk:${slug}`)
    .digest('hex')
    .slice(0, 12)
    .toUpperCase();

/** Fields scripts/premium-catalog.mjs demands before it accepts approval. */
const REQUIRED = [
  'authorizationEvidence',
  'deliveryEvidence',
  'reviewedAt',
  'stockCheckedAt',
  'description',
  'warranty',
  'duration',
  'access',
  'renewal',
];

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);

const premium = JSON.parse(readFileSync('data/premium-products.json', 'utf8'));
const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));

const entries = [];
for (const product of premium.products) {
  for (const plan of product.plans) {
    entries.push({
      id: premiumId(plan.slug),
      label: `${product.brand} — ${product.name} (${plan.months} mo, Rs ${plan.price})`,
      slug: plan.slug,
    });
  }
}

console.log(`Premium offers awaiting approval: ${entries.length}\n`);
for (const e of entries) console.log(`  ${e.id}  ${e.label}`);

const skeleton = {};
for (const e of entries) {
  // The four public terms are already reviewed in data/premium-products.json and
  // reach the catalog verbatim, so they are filled here. The five fields below
  // them are owner facts and are left blank on purpose.
  const row = catalog.find((p) => p.id === e.id) ?? {};
  skeleton[e.id] = {
    status: 'pending',
    authorizationEvidence: '',
    deliveryEvidence: '',
    reviewedAt: '',
    stockCheckedAt: '',
    description: row.description ?? '',
    warranty: row.warranty ?? '',
    duration: row.duration ?? '',
    access: '',
    renewal: row.renewal ?? '',
  };
}

console.log(
  '\nRequired fields per product before status can become "approved":'
);
for (const field of REQUIRED) console.log(`  - ${field}`);
console.log(
  '\naccess must use a real access model, e.g. "Private plan", "Workspace slot",'
);
console.log(
  '"License key", "Shared access" or "Invitation" — not a placeholder.'
);

if (!flag('write')) {
  console.log(`\nNothing written. Re-run with --write to create ${TARGET}.`);
  process.exit(0);
}

if (existsSync(TARGET) && !flag('force')) {
  console.error(
    `\n${TARGET} already exists. Refusing to overwrite real evidence. Pass --force only if it is a throwaway.`
  );
  process.exit(1);
}

mkdirSync('private', { recursive: true });
writeFileSync(TARGET, `${JSON.stringify(skeleton, null, 2)}\n`);
console.log(
  `\nWrote ${TARGET} with ${entries.length} pending entries. Fill the evidence, then run \`npm run build\`.`
);
