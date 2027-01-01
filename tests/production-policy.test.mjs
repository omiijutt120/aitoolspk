import test from 'node:test';
import assert from 'node:assert/strict';
import { productionRequestAllowed, hasNoindexDirective, isGuardBlockedAnalyticsError } from '../scripts/production-policy.mjs';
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
test('smoke ignores only the guard-blocked GA4 tag failure', async () => {
  const { readFileSync } = await import('node:fs');
  const msg = 'Failed to load resource: net::ERR_FAILED';
  // The guard aborts this exact external script on every page (run #118:
  // 12 console errors = 6 routes x desktop/mobile, all this one resource).
  assert.equal(isGuardBlockedAnalyticsError(msg, 'https://www.googletagmanager.com/gtag/js?id=G-48EKXHMTTM'), true);
  // First-party failures, other third parties, other paths/hosts and other
  // messages must still fail the smoke.
  for (const [message, url] of [
    [msg, 'https://aitoolspk.tech/_next/static/chunk.js'],
    [msg, 'https://www.googletagmanager.com/gtm.js?id=GTM-XXXX'],
    [msg, 'https://www.googletagmanager.com.evil.test/gtag/js'],
    [msg, 'https://www.google-analytics.com/g/collect'],
    ['Failed to load resource: the server responded with a status of 404 ()', 'https://www.googletagmanager.com/gtag/js?id=G-48EKXHMTTM'],
    ['Uncaught TypeError: boom', 'https://www.googletagmanager.com/gtag/js?id=G-48EKXHMTTM'],
    [msg, undefined],
    [msg, 'not a url'],
  ]) assert.equal(isGuardBlockedAnalyticsError(message, url), false);
  const smoke = readFileSync(new URL('../scripts/production-smoke.mjs', import.meta.url), 'utf8');
  assert.match(smoke, /isGuardBlockedAnalyticsError\(message\.text\(\), message\.location\(\)\?\.url\)/);
});
