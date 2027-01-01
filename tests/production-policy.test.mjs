import test from 'node:test';
import assert from 'node:assert/strict';
import { productionRequestAllowed, hasNoindexDirective } from '../scripts/production-policy.mjs';
test('missing robots is indexable by default and noindex must be an exact token', () => {
  assert.equal(hasNoindexDirective(null),false);
  assert.equal(hasNoindexDirective('noindex-preview'),false);
  assert.equal(hasNoindexDirective('NOINDEX, FOLLOW'),true);
});
test('production smoke permits only HTTPS GET/HEAD on exact host', () => {
  assert.equal(productionRequestAllowed('https://aitoolspk.tech/tools/', 'GET'), true);
  for (const [url,method] of [
    ['http://aitoolspk.tech/','GET'], ['https://evil.test/','GET'],
    ['https://aitoolspk.tech.evil.test/','GET'], ['https://aitoolspk.tech/','POST'],
    ['https://wa.me/123','GET'], ['https://aitoolspk.tech:8443/','GET'],
  ]) assert.equal(productionRequestAllowed(url,method),false);
});
test('production smoke noindex representative exists in current catalog', async () => {
  const { readFileSync } = await import('node:fs');
  const { isHeroProduct } = await import('../src/lib/indexable-allowlist.mjs');
  const catalog = JSON.parse(readFileSync(new URL('../data/catalog.json', import.meta.url), 'utf8'));
  // Catalog migration made every row approved; the smoke representative is an
  // approved non-hero variant (always noindex), never a 'pending' row.
  const representative = catalog.find((p) => p.approval === 'approved' && !isHeroProduct(p));
  assert.ok(representative, 'approved non-hero noindex representative required');
  const smoke = readFileSync(new URL('../scripts/production-smoke.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(smoke, /approval === 'pending'/);
});
