export function hasNoindexDirective(content) {
  return (content || '').toLowerCase().split(/[\s,]+/).includes('noindex');
}

// The smoke guard aborts every non-origin request, so the GA4 tag
// (www.googletagmanager.com/gtag/js, loaded on every page since 2026-12-30)
// always fails in CI with net::ERR_FAILED and Chromium logs a console error
// per page. That failure is caused by the guard itself, not by the site, so
// the smoke ignores exactly that one known external failure. Any other
// console error — first-party or third-party — still fails the smoke.
export function isGuardBlockedAnalyticsError(message, locationUrl) {
  if (!/^Failed to load resource: net::ERR_FAILED$/.test(message || '')) return false;
  try {
    const url = new URL(locationUrl);
    return url.protocol === 'https:' &&
      url.hostname === 'www.googletagmanager.com' &&
      url.pathname === '/gtag/js';
  } catch { return false; }
}

export function productionRequestAllowed(value, method) {
  try {
    const url = new URL(value);
    return url.origin === 'https://aitoolspk.tech' &&
      ['GET', 'HEAD'].includes(method) && !url.username && !url.password;
  } catch { return false; }
}

export async function guardProductionRoute(route) {
  const request = route.request();
  if (!productionRequestAllowed(request.url(), request.method())) return route.abort();
  let response;
  try {
    // Routing is not repeated for redirect hops: never expose a redirect to Chromium.
    response = await route.fetch({ maxRedirects: 0, maxRetries: 0, timeout: 15000 });
    if (response.status() >= 300 && response.status() < 400) return await route.abort();
    await route.fulfill({ response });
  } catch {
    await route.abort();
  } finally {
    if (response) await response.dispose();
  }
}

export async function fetchProductionSitemap(url) {
  if (!productionRequestAllowed(url, 'GET')) throw new Error('Disallowed production sitemap URL');
  const response = await fetch(url, { method: 'GET', redirect: 'manual', signal: AbortSignal.timeout(15000) });
  if (response.status >= 300 && response.status < 400) {
    await response.body?.cancel();
    throw new Error('Production sitemap redirect rejected');
  }
  if (!productionRequestAllowed(response.url, 'GET')) {
    await response.body?.cancel();
    throw new Error('Disallowed production sitemap response URL');
  }
  return response;
}
