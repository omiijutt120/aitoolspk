import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

/*
 * Homepage/collection cards paired the cheapest monthly listing with the
 * cheapest yearly listing even when they were different products:
 * ElevenLabs Creator 1 month PKR 1,661 next to ElevenReader 1 year PKR 758,
 * Adobe Full App monthly next to Express yearly PKR 282, Cursor Ultra
 * monthly next to Pro yearly. The pair reads as one plan whose year costs
 * less than its month. bandsComparable now gates the pair on both floors
 * sharing a product family; otherwise the card shows typical + range.
 * groupCollections is not node-importable, so this guards the source rule
 * plus the built HTML, mirroring price-basis.test.mjs.
 */

test('card and snippet pair term floors only when bands are comparable', () => {
  const collections = readFileSync('src/lib/collections.ts', 'utf8');
  assert.match(collections, /bandsComparable/);
  assert.match(collections, /sameFamily\(floors\.month, floors\.year\)/);
  const card = readFileSync('src/components/collection-card.tsx', 'utf8');
  assert.match(card, /c\.bands\.month && c\.bands\.year && c\.bandsComparable/);
  const plans = readFileSync('src/app/plans/[slug]/page.tsx', 'utf8');
  assert.match(plans, /const paired = collection\.bandsComparable/);
});

test('built cards show no inverted unlike-product term pair', (t) => {
  if (!existsSync('out/tools/index.html')) {
    t.skip('export not built');
    return;
  }
  const text = (path) =>
    readFileSync(path, 'utf8').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  for (const page of ['out/index.html', 'out/tools/index.html']) {
    if (!existsSync(page)) continue;
    const html = text(page);
    assert.doesNotMatch(html, /1 month from PKR 1,661 1 year from PKR 758/, page);
    assert.doesNotMatch(html, /1 month from PKR 1,361 1 year from PKR 282/, page);
    assert.doesNotMatch(html, /1 month from PKR 35,739 1 year from PKR 41,635/, page);
  }
  // The collection snippets must not pair the unlike floors either.
  const elevenlabs = readFileSync('out/plans/elevenlabs/index.html', 'utf8');
  assert.doesNotMatch(elevenlabs, /1 month from PKR 1,661[^"]*1 year from PKR 758/);
  const adobe = readFileSync('out/plans/adobe/index.html', 'utf8');
  assert.doesNotMatch(adobe, /1 month from PKR 1,361[^"]*1 year from PKR 282/);
});
