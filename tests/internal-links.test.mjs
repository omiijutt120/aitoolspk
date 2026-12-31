import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  productHref,
  collectionHref,
  collectionWhatsAppUrl,
  variantAnchorId,
} from '../src/lib/product-link.ts';
import {
  INDEXABLE_COLLECTIONS,
  HERO_PRODUCT_IDS,
} from '../src/lib/indexable-allowlist.mjs';

const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));
const heroIds = new Set(HERO_PRODUCT_IDS);

test('internal links: hero variants link to their tool page, others anchor to the collection card', () => {
  for (const product of catalog) {
    const href = productHref(product);
    if (heroIds.has(product.id)) {
      assert.equal(href, `/tool/${product.slug}/`, product.id);
    } else {
      assert.match(
        href,
        /^\/plans\/[a-z0-9-]+\/#variant-pk-[a-z0-9]+$/,
        `${product.id} -> ${href}`
      );
      assert.ok(
        href.endsWith(`#${variantAnchorId(product)}`),
        `${product.id} anchor`
      );
    }
  }
});

test('internal links: only curated collections get an internal href', () => {
  for (const slug of INDEXABLE_COLLECTIONS) {
    assert.equal(collectionHref({ slug }), `/plans/${slug}/`);
  }
  for (const slug of ['tiktok', 'n8n', 'akool', 'apple', 'tv360', 'google']) {
    assert.equal(collectionHref({ slug }), null, slug);
  }
  // API-bucket parents keep their precomputed indexable override.
  assert.equal(
    collectionHref({ slug: 'deepseek', href: '/plans/api/?brand=DeepSeek' }),
    '/plans/api/?brand=DeepSeek'
  );
  const wa = collectionWhatsAppUrl({
    brand: 'TikTok',
    count: 24,
    medianPrice: 1340,
  });
  assert.match(wa, /^https:\/\/wa\.me\/923714549245\?text=/);
  assert.match(decodeURIComponent(wa), /TikTok/);
});

test('internal links: no generic anchors remain in templates', () => {
  const generic =
    />\s*(View Details|View details|Read article|View exact details|Read the guide|Read the article|View prices|View plans &amp; details)\b/;
  const walk = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory()
        ? walk(join(dir, entry.name))
        : entry.name.endsWith('.tsx')
          ? [join(dir, entry.name)]
          : []
    );
  for (const file of walk('src')) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), generic, file);
  }
});

test('internal links: footer sitewide money set is the top five heroes', () => {
  const footer = readFileSync('src/components/footer.tsx', 'utf8');
  for (const slug of ['chatgpt', 'canva', 'capcut', 'gemini', 'claude']) {
    assert.match(footer, new RegExp(`href="/plans/${slug}/"`), slug);
  }
  assert.doesNotMatch(footer, /href="\/plans\/netflix\/"/);
});

/*
 * Build-output crawl gate. CI runs unit tests before the build, so this
 * skips when out/ is absent; the Playwright spec
 * (tests/browser/internal-links.spec.ts) runs the same assertions against
 * the served export in CI, and locally this runs after `npm run build`.
 */
test('internal links: sitemap pages link only to indexable targets', (t) => {
  if (!existsSync('out/sitemap.xml')) {
    t.skip('out/ not built yet');
    return;
  }
  const origin = 'https://aitoolspk.tech';
  const sitemap = [
    ...readFileSync('out/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g),
  ].map((m) => m[1]);
  const fileFor = (path) =>
    path === '/' ? 'out/index.html' : join('out', path, 'index.html');
  const headOf = (path) => {
    const file = fileFor(path);
    return existsSync(file)
      ? readFileSync(file, 'utf8').split('</head>')[0]
      : null;
  };
  const genericAnchors = new Set([
    'view details',
    'read article',
    'view exact details',
    'read the guide',
    'read the guide →',
    'read the article →',
    'view prices',
    'view plans & details',
    'click here',
    'learn more',
  ]);
  const inlinks = new Map(sitemap.map((url) => [url, new Set()]));
  const adjacency = new Map(sitemap.map((url) => [url, new Set()]));
  let total = 0;
  let generic = 0;
  for (const url of sitemap) {
    const html = readFileSync(fileFor(url.replace(origin, '')), 'utf8');
    for (const match of html.matchAll(
      /<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi
    )) {
      let href = match[1];
      if (href.startsWith(origin)) href = href.slice(origin.length);
      if (!href.startsWith('/')) continue;
      const path = href.split('#')[0].split('?')[0] || '/';
      if (/\.[a-z0-9]+$/i.test(path)) continue;
      const target = origin + (path.endsWith('/') ? path : `${path}/`);
      total++;
      const anchor = match[2]
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
      if (genericAnchors.has(anchor)) generic++;
      const head = headOf(path.endsWith('/') ? path : `${path}/`);
      assert.ok(head, `${url} -> ${target} broken`);
      assert.doesNotMatch(head, /noindex/, `${url} links to noindex ${target}`);
      if (inlinks.has(target)) {
        inlinks.get(target).add(url);
        adjacency.get(url).add(target);
      }
    }
  }
  assert.ok(total > 0);
  assert.ok(
    generic / total < 0.01,
    `generic anchors ${generic}/${total} must stay under 1%`
  );
  for (const url of sitemap) {
    assert.ok(inlinks.get(url).size >= 2, `${url} near-orphan`);
  }
  const money = sitemap.filter((url) => url.includes('/plans/'));
  for (const url of money) {
    assert.ok(inlinks.get(url).size >= 8, `${url} money inlinks`);
  }
  // Click depth from the homepage stays within 3.
  const depth = new Map([[`${origin}/`, 0]]);
  const queue = [`${origin}/`];
  while (queue.length) {
    const current = queue.shift();
    for (const next of adjacency.get(current) || []) {
      if (!depth.has(next)) {
        depth.set(next, depth.get(current) + 1);
        queue.push(next);
      }
    }
  }
  assert.equal(depth.size, sitemap.length, 'every sitemap page reachable');
  assert.ok(Math.max(...depth.values()) <= 3, 'depth <= 3');
});
