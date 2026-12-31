import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ABSURD_DURATION_LABEL,
  honestDurationLabel,
  isAbsurdDuration,
  parseAccessDuration,
  repairCatalogRow,
} from '../src/lib/catalog-units.mjs';
import { GENERIC_WHATSAPP_URL } from '../src/lib/commerce.mjs';
import { collectionSlug } from '../src/lib/catalog-identity.mjs';

const posts = JSON.parse(readFileSync('data/blog/posts.json', 'utf8'));
const catalog = JSON.parse(readFileSync('data/catalog.json', 'utf8'));
const postText = (slug) => {
  const post = posts.find((p) => p.slug === slug);
  assert.ok(post, slug);
  return JSON.stringify(post);
};
const source = (path) => readFileSync(path, 'utf8');

test('QA1: student deadline copy is expiry-safe on blog and Gemini plans', () => {
  const blog = postText('student-ai-plan-eligibility-pakistan');
  assert.doesNotMatch(blog, /URGENT \(30 December 2026\)/);
  assert.doesNotMatch(blog, /must be redeemed by 31 December 2026/);
  assert.match(blog, /required redemption by 31 December 2026/);
  assert.match(
    blog,
    /After 31 December 2026, check one\.google\.com\/ai-student for any current student offer/
  );
  assert.match(blog, /do not pay anyone to claim it for you/);

  const plans = source('src/app/plans/[slug]/page.tsx');
  assert.doesNotMatch(plans, /claim by 31 December 2026/);
  assert.doesNotMatch(plans, /must be redeemed by 31 December 2026/);
  assert.match(plans, /redemption deadline was 31 December 2026/);
  assert.match(
    plans,
    /After that date, check one\.google\.com\/ai-student for any current student offer/
  );
  assert.match(plans, /do not pay anyone to claim it for you/);
});

test('QA2: BreadcrumbList template on /blog/, /tools/ and /guides/', () => {
  const blog = source('src/app/blog/page.tsx');
  assert.match(blog, /<Breadcrumbs/);
  assert.match(blog, /\{ name: 'Blog', href: '\/blog\/' \}/);

  const tools = source('src/app/tools/page.tsx');
  assert.match(tools, /<Breadcrumbs/);
  assert.match(tools, /\{ name: 'Tools', href: '\/tools\/' \}/);

  // Guides passes its path to Document, which renders Breadcrumbs
  // (visible nav + BreadcrumbList JSON-LD).
  const guides = source('src/app/guides/page.tsx');
  assert.match(guides, /<Document\s+path="\/guides\/"/);
  const document = source('src/components/document.tsx');
  assert.match(document, /<Breadcrumbs/);
  const breadcrumbs = source('src/components/breadcrumbs.tsx');
  assert.match(breadcrumbs, /'@type': 'BreadcrumbList'/);
});

test('QA3: blog counts label wider-catalog scope vs collection counts', () => {
  // Live catalog/collection numbers behind the prose.
  const wider = (brand) =>
    catalog.filter((p) => p.brandSlug === brand && p.approval !== 'excluded')
      .length;
  const inCollection = (brand) =>
    catalog.filter(
      (p) => p.approval !== 'excluded' && collectionSlug(p) === brand
    ).length;
  assert.deepEqual(
    ['chatgpt', 'gemini', 'claude', 'cursor'].map((b) => [
      wider(b),
      inCollection(b),
    ]),
    [
      [62, 52],
      [112, 70],
      [94, 14],
      [18, 7],
    ]
  );

  const expectations = [
    ['chatgpt-freelancer-project-workflow', /52 sit in the ChatGPT collection/],
    ['gemini-deep-research-source-checking', /70 sit in the Gemini collection/],
    ['claude-artifacts-prototype-review', /14 sit in the Claude collection/],
    ['cursor-ai-code-review-workflow', /7 sit in the Cursor collection/],
    ['chatgpt-vs-claude-plans-pakistan', /52 in the ChatGPT collection/],
    ['chatgpt-vs-claude-plans-pakistan', /14 in the Claude collection/],
    ['gemini-vs-chatgpt-research-pakistan', /70 in the Gemini collection/],
    ['chatgpt-plus-kitne-ka-hai-pakistan', /52 ChatGPT collection mein/],
    ['sasti-ai-subscription-pakistan', /52 ChatGPT collection mein/],
  ];
  for (const [slug, pattern] of expectations)
    assert.match(postText(slug), pattern, slug);
});

test('QA4: Netflix blog headline matches live hero PKR 740, quote 29 Dec 2026', () => {
  const hero = catalog
    .filter(
      (p) =>
        p.brandSlug === 'netflix' &&
        p.stock === 'in-stock' &&
        p.warranty === 'full warranty' &&
        p.duration === '1 month'
    )
    .sort((a, b) => a.price - b.price)[0];
  assert.equal(hero.price, 740);
  assert.equal(hero.date, '2026-12-29');

  const blog = postText('netflix-prices-pakistan-2026');
  assert.doesNotMatch(blog, /PKR 758/);
  assert.match(blog, /what PKR 740 actually buys/);
  assert.match(
    blog,
    /PKR 740 for 1 month with full seller warranty \(seller quote dated 29 December 2026\)/
  );
  assert.match(blog, /store slot quotes from PKR 740\/month/);
});

test('QA5: absurd durations get the honest label and leave filter facets', () => {
  assert.equal(isAbsurdDuration('100 years'), true);
  assert.equal(isAbsurdDuration('11 years'), true);
  assert.equal(isAbsurdDuration('10 years'), false);
  assert.equal(isAbsurdDuration('1 year'), false);
  assert.equal(honestDurationLabel('100 years'), ABSURD_DURATION_LABEL);
  assert.equal(
    parseAccessDuration(
      'Proxyscrape Residential Non-Expiry 100Y full warranty'
    ),
    null
  );
  const repaired = repairCatalogRow({
    name: 'Proxyscrape Residential Non-Expiry 100Y full warranty',
    duration: '100 years',
    warranty: 'full warranty',
    credits: '',
  });
  assert.equal(repaired.duration, ABSURD_DURATION_LABEL);

  const proxy = catalog.filter((p) => p.brandSlug === 'proxyscrape');
  assert.equal(proxy.length, 1);
  assert.equal(proxy[0].duration, ABSURD_DURATION_LABEL);
  for (const p of catalog)
    assert.equal(isAbsurdDuration(p.duration), false, `${p.id} ${p.duration}`);

  const catalogComponent = source('src/components/catalog.tsx');
  assert.match(
    catalogComponent,
    /!isAbsurdDuration\(d\) && d !== ABSURD_DURATION_LABEL/
  );
  const priceIndex = source('src/lib/price-index.ts');
  assert.match(priceIndex, /honestDurationLabel\(p\.duration\.trim\(\)\)/);
});

test('QA6: /terms/ meta description is at most 160 characters', () => {
  const terms = source('src/app/terms/page.tsx');
  const match = terms.match(
    /makeMetadata\(\s*'[^']+',\s*'([^']+)',\s*'\/terms\/'/
  );
  assert.ok(match, 'terms metadata found');
  assert.ok(
    match[1].length <= 160,
    `terms meta is ${match[1].length} chars: ${match[1]}`
  );
  assert.match(match[1], /Instant Delivery/);
  assert.match(match[1], /warranty and refund/);
});

test('QA7: bare WhatsApp links carry generic brand-attributed prefill', () => {
  const url = new URL(GENERIC_WHATSAPP_URL);
  assert.equal(url.hostname, 'wa.me');
  assert.equal(
    url.searchParams.get('text'),
    'Hi Ai Tools PK (aitoolspk.tech), I want to ask about a plan.'
  );
  for (const path of [
    'src/components/header.tsx',
    'src/components/footer.tsx',
    'src/app/about/page.tsx',
  ]) {
    const text = source(path);
    assert.doesNotMatch(text, /href="https:\/\/wa\.me\/923714549245"/, path);
    assert.match(text, /GENERIC_WHATSAPP_URL/, path);
  }
  // Header renders the link twice (desktop + mobile dialog).
  assert.equal(
    source('src/components/header.tsx').match(/href=\{GENERIC_WHATSAPP_URL\}/g)
      .length,
    2
  );
});

test('QA8: 9 November 2026 vendor citations keep honest date + may-have-changed framing', () => {
  let framed = 0;
  for (const post of posts) {
    const text = JSON.stringify(post);
    const occurrences = text.match(/checked 9 November 2026/g) || [];
    const withFraming =
      text.match(
        /checked 9 November 2026; vendor prices may have changed since — check the official page for the current price/g
      ) || [];
    assert.equal(
      withFraming.length,
      occurrences.length,
      `${post.slug} has an unframed 9 November citation`
    );
    framed += occurrences.length;
  }
  assert.equal(framed, 9);
  assert.match(
    postText('chatgpt-plus-kitne-ka-hai-pakistan'),
    /checked 2026-11-09; vendor prices may have changed since/
  );
});
