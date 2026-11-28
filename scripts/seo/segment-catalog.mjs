#!/usr/bin/env node
/**
 * Segment the catalog into honest, buyer-meaningful buckets per brand.
 *
 * The catalog is an inventory dump: "ChatGPT Free (GMAIL account)" at Rs 29
 * sits next to "Chatgpt Pro $500 1 month" at Rs 96,936. A single min/max
 * price band for a brand is therefore meaningless and would mislead a buyer.
 * This script classifies each offer so price guides can quote a band for one
 * real product instead of a whole brand.
 *
 * Usage: node scripts/seo/segment-catalog.mjs [--json]
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const catalogPath = resolve(here, '../../data/catalog.json');
const products = JSON.parse(readFileSync(catalogPath, 'utf8'));

const has = (p, re) => re.test(`${p.name} ${p.description ?? ''}`);

/** Coarse product family — what is actually being sold. */
export function family(p) {
  if (has(p, /\bapi\b|token|rpm|credit/i)) return 'api-or-credits';
  if (has(p, /\botp\b|\brent\b|\bcdk\b|number rental/i)) return 'otp-rental';
  if (has(p, /\bfree\b|\bgmail account\b|\btrial\b/i)) return 'free-or-trial';
  if (has(p, /\bteam\b|\bbusiness\b|\benterprise\b/i)) return 'team';
  if (has(p, /\bpro\b.*\$?\s*(200|500)\b|\$500|\$200/i)) return 'top-tier';
  if (has(p, /\bplus\b/i)) return 'plus';
  if (has(p, /\bpro\b/i)) return 'pro';
  if (has(p, /\bstudent/i)) return 'student';
  return 'other';
}

/** Normalise a free-text duration into a bucket. */
export function durationBucket(raw) {
  const d = String(raw ?? '').toLowerCase();
  if (!d || /not specified/.test(d)) return 'unknown';
  if (/hour|hr\b|24h|1 day|1day/.test(d)) return 'day';
  if (/week/.test(d)) return 'week';
  if (/3 month|quarter/.test(d)) return '3-month';
  if (/6 month|half/.test(d)) return '6-month';
  if (/year|annual|12 month|1 yr/.test(d)) return 'year';
  if (/month|30 day/.test(d)) return 'month';
  return 'other';
}

/** Verified enough to quote publicly: no risk flag, real duration, real warranty. */
export function quotable(p) {
  return (
    !p.risk &&
    durationBucket(p.duration) !== 'unknown' &&
    typeof p.price === 'number' &&
    p.price >= 500 &&
    !/no warranty|unverified|not specified|not confirmed/i.test(
      p.warranty ?? ''
    ) &&
    !/free|otp|rent|cdk|trial|sample|demo/i.test(p.name)
  );
}

const band = (nums) => {
  const s = [...nums].sort((a, b) => a - b);
  if (!s.length) return null;
  return {
    min: s[0],
    median: s[Math.floor(s.length / 2)],
    max: s[s.length - 1],
    n: s.length,
  };
};

const byBrand = new Map();
for (const p of products) {
  if (!byBrand.has(p.brandSlug)) byBrand.set(p.brandSlug, []);
  byBrand.get(p.brandSlug).push(p);
}

const report = [];
for (const [brandSlug, items] of byBrand) {
  const families = {};
  for (const p of items) {
    const key = `${family(p)}/${durationBucket(p.duration)}`;
    if (!families[key]) families[key] = [];
    families[key].push(p);
  }
  const rows = Object.entries(families)
    .map(([key, list]) => ({
      segment: key,
      ...band(list.map((p) => p.price)),
      quotable: list.filter(quotable).length,
    }))
    .sort((a, b) => b.n - a.n);
  report.push({
    brand: items[0].brand,
    brandSlug,
    total: items.length,
    quotable: items.filter(quotable).length,
    segments: rows,
  });
}

report.sort((a, b) => b.total - a.total);

if (process.argv.includes('--json')) {
  process.stdout.write(JSON.stringify(report, null, 2));
} else {
  const focus = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const show = focus.length
    ? report.filter((r) => focus.includes(r.brandSlug))
    : report.slice(0, 12);
  for (const r of show) {
    console.log(
      `\n${r.brand} (${r.brandSlug}) — ${r.total} offers, ${r.quotable} quotable`
    );
    for (const s of r.segments) {
      const band = `Rs ${s.min.toLocaleString('en-PK')}–${s.max.toLocaleString('en-PK')}`;
      const med = `median Rs ${s.median.toLocaleString('en-PK')}`;
      console.log(
        `  ${s.segment.padEnd(22)} n=${String(s.n).padStart(3)}  ${band.padEnd(24)} ${med.padEnd(20)} quotable=${s.quotable}`
      );
    }
  }
  const total = products.length;
  const q = products.filter(quotable).length;
  console.log(
    `\nTOTAL ${total} offers, ${q} quotable (${((q / total) * 100).toFixed(1)}%)`
  );
}
