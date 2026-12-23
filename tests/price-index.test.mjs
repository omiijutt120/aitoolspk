import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { quoteDateRangeLabel } from '../src/lib/quote-dates.ts';

/*
 * The price-index meta description hardcoded its quote-date range as
 * "19–24 Oct 2026" and kept saying so after the 710 quotes dated
 * 2026-12-04 arrived. The range is now derived from the catalog at build
 * time; these tests pin the label and the counts the description still
 * states literally, so a future quote batch fails loudly instead of
 * silently dating the page wrong.
 */

test('quoteDateRangeLabel formats the catalog range the way the house style does', () => {
  assert.equal(
    quoteDateRangeLabel('2026-10-19', '2026-12-04'),
    '19 Oct – 4 Dec 2026'
  );
  assert.equal(
    quoteDateRangeLabel('2026-10-19', '2026-10-24'),
    '19–24 Oct 2026'
  );
  assert.equal(quoteDateRangeLabel('2026-12-04', '2026-12-04'), '4 Dec 2026');
  assert.equal(
    quoteDateRangeLabel('2026-12-30', '2027-01-02'),
    '30 Dec 2026 – 2 Jan 2027'
  );
  assert.equal(
    quoteDateRangeLabel('not-a-date', '2026-12-04'),
    'not-a-date – 2026-12-04'
  );
});

test('the price-index metadata date range and counts match the catalog', () => {
  const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));
  const listed = Object.values(catalog).filter(
    (p) => p.approval !== 'excluded'
  );
  const dates = listed.map((p) => p.date).sort();
  const oldestQuote = dates[0];
  const newestQuote = dates.at(-1);
  assert.equal(oldestQuote, '2026-10-19');
  assert.equal(newestQuote, '2026-12-22');
  assert.equal(
    quoteDateRangeLabel(oldestQuote, newestQuote),
    '19 Oct – 22 Dec 2026'
  );
  // The description still states these counts literally; pin them so a
  // catalog change that moves them fails here instead of shipping stale copy.
  assert.equal(listed.length, 1092);

  const source = readFileSync('src/app/price-index/page.tsx', 'utf8');
  const metadata = source.slice(source.indexOf('export const metadata'));
  assert.doesNotMatch(metadata, /19–24 Oct 2026|19-24 Oct 2026/);
  // Master mission 2026-12-23: the meta leads with most-buyable hero
  // prices, not outlier floors (ChatGPT PKR 112, Canva/CapCut PKR 14).
  assert.match(metadata, /heroSkus\.chatgpt\.price/);
  assert.doesNotMatch(metadata, /from PKR \$\{(?:chatgpt|canva|capcut|netflix)\?\.from\}/);
});
