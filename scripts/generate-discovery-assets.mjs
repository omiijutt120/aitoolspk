import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import {
  brandDisplayName,
  collectionSlug,
} from '../src/lib/catalog-identity.mjs';
import { isIndexableCollection } from '../src/lib/indexable-allowlist.mjs';
import { NON_AI_PARENT_SLUGS } from '../src/lib/claims-registry.mjs';

// Derived from the public catalogue only. No supplier or operational data is read.
const catalog = JSON.parse(await readFile('data/catalog.json', 'utf8'));
const groups = new Map();
for (const product of catalog.filter((p) => p.approval !== 'excluded')) {
  const slug = collectionSlug(product);
  if (!groups.has(slug)) groups.set(slug, []);
  groups.get(slug).push(product);
}
await mkdir('public/og/collections', { recursive: true });
await mkdir('reports/seo', { recursive: true });
const cachePath = 'reports/seo/discovery-assets-cache.json';
const cache = JSON.parse(await readFile(cachePath, 'utf8').catch(() => '{}'));
const nextCache = {};
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&apos;',
      })[c]
  );
const money = (amount) =>
  `PKR ${new Intl.NumberFormat('en-PK').format(amount)}`;
let written = 0;
for (const [slug, plans] of groups) {
  const brand =
    slug === 'api' ? 'APIs & developer tools' : brandDisplayName(plans[0]);
  /* Approved rows set the advertised figures when any exist, matching the
   * cards: a pending row must not become the share-card floor. */
  const approved = plans.filter((p) => p.approval === 'approved');
  const basis = approved.length ? approved : plans;
  const sortedPrices = basis.map((p) => p.price).sort((a, b) => a - b);
  const middle = Math.floor((sortedPrices.length - 1) / 2);
  const typicalPrice =
    sortedPrices.length % 2 === 0
      ? Math.round((sortedPrices[middle] + sortedPrices[middle + 1]) / 2)
      : sortedPrices[middle];
  const lowPrice = sortedPrices[0];
  const highPrice = sortedPrices.at(-1);
  const logoPath = slug === 'api' ? null : plans.find((p) => p.logo)?.logo;
  const logo = logoPath
    ? await readFile(`public${logoPath}`).catch(() => null)
    : null;
  const logoData = logo
    ? (
        await sharp(logo)
          .resize(100, 100, { fit: 'contain', background: '#ffffff' })
          .png()
          .toBuffer()
      ).toString('base64')
    : null;
  const chunks = brand.match(/.{1,30}(?:\s|$)|\S{1,30}/g) || [brand];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="#f5f5f3"/><rect x="32" y="32" width="1136" height="566" rx="30" fill="#fff" stroke="#dededb"/>
    <text x="82" y="107" font-family="Arial,sans-serif" font-size="34" font-weight="700" fill="#18191b">Ai Tools PK</text>
    <text x="1118" y="105" text-anchor="end" font-family="Arial,sans-serif" font-size="22" fill="#666">aitoolspk.tech</text>
    ${logoData ? `<image href="data:image/png;base64,${logoData}" x="82" y="154" width="100" height="100"/>` : ''}
    ${chunks
      .slice(0, 2)
      .map(
        (line, i) =>
          `<text x="82" y="${322 + i * 65}" font-family="Arial,sans-serif" font-size="57" font-weight="700" fill="#18191b">${escape(line.trim())}</text>`
      )
      .join('')}
    <text x="82" y="453" font-family="Arial,sans-serif" font-size="27" fill="#555">${plans.length} listed ${plans.length === 1 ? 'plan' : 'plans'} · Typical ${escape(money(typicalPrice))}${highPrice > lowPrice ? ` · ${escape(money(lowPrice))} to ${escape(money(highPrice))}` : ''}</text>
    <line x1="82" y1="489" x2="1118" y2="489" stroke="#e4e4e0"/>
    <text x="82" y="542" font-family="Arial,sans-serif" font-size="25" fill="#333">Compare duration, access &amp; seller warranty</text>
    <text x="1118" y="542" text-anchor="end" font-family="Arial,sans-serif" font-size="21" fill="#666">Confirm current quote</text>
  </svg>`;
  const hash = createHash('sha256').update(svg).digest('hex');
  const output = `public/og/collections/${slug}.png`;
  nextCache[slug] = hash;
  if (cache[slug] === hash && (await stat(output).catch(() => null))) continue;
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(output);
  written++;
}
await writeFile(cachePath, `${JSON.stringify(nextCache, null, 2)}\n`);

// One share card per category, so category links do not all fall back to the
// default social image. Category names come from the same source the pages
// render (src/lib/categories.ts); figures follow the approved-row basis.
await mkdir('public/og/categories', { recursive: true });
const categorySource = await readFile('src/lib/categories.ts', 'utf8');
const categoryDefs = [
  ...categorySource.matchAll(/slug: '([^']+)',\s*\n\s*name: '([^']+)'/g),
].map((match) => ({ slug: match[1], name: match[2] }));
for (const category of categoryDefs) {
  const plans = catalog.filter(
    (p) => p.approval !== 'excluded' && p.category === category.slug
  );
  const approved = plans.filter((p) => p.approval === 'approved');
  const basis = approved.length ? approved : plans;
  const sortedPrices = basis.map((p) => p.price).sort((a, b) => a - b);
  const middle = Math.floor((sortedPrices.length - 1) / 2);
  const typicalPrice = sortedPrices.length
    ? sortedPrices.length % 2 === 0
      ? Math.round((sortedPrices[middle] + sortedPrices[middle + 1]) / 2)
      : sortedPrices[middle]
    : null;
  const chunks =
    category.name.match(/.{1,30}(?:\s|$)|\S{1,30}/g) || [category.name];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="#f5f5f3"/><rect x="32" y="32" width="1136" height="566" rx="30" fill="#fff" stroke="#dededb"/>
    <text x="82" y="107" font-family="Arial,sans-serif" font-size="34" font-weight="700" fill="#18191b">Ai Tools PK</text>
    <text x="1118" y="105" text-anchor="end" font-family="Arial,sans-serif" font-size="22" fill="#666">aitoolspk.tech</text>
    ${chunks
      .slice(0, 2)
      .map(
        (line, i) =>
          `<text x="82" y="${322 + i * 65}" font-family="Arial,sans-serif" font-size="57" font-weight="700" fill="#18191b">${escape(line.trim())}</text>`
      )
      .join('')}
    <text x="82" y="453" font-family="Arial,sans-serif" font-size="27" fill="#555">${plans.length} listed ${plans.length === 1 ? 'plan' : 'plans'}${typicalPrice ? ` · Typical ${escape(money(typicalPrice))}` : ''}</text>
    <line x1="82" y1="489" x2="1118" y2="489" stroke="#e4e4e0"/>
    <text x="82" y="542" font-family="Arial,sans-serif" font-size="25" fill="#333">Compare duration, access &amp; seller warranty</text>
    <text x="1118" y="542" text-anchor="end" font-family="Arial,sans-serif" font-size="21" fill="#666">Confirm current quote</text>
  </svg>`;
  const hash = createHash('sha256').update(svg).digest('hex');
  const output = `public/og/categories/${category.slug}.png`;
  const cacheKey = `category:${category.slug}`;
  nextCache[cacheKey] = hash;
  if (cache[cacheKey] === hash && (await stat(output).catch(() => null)))
    continue;
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(output);
  written++;
}
await writeFile(cachePath, `${JSON.stringify(nextCache, null, 2)}\n`);

// One share card per article. Reusing the collection image on every post made
// a shared link look identical whether it opened the ChatGPT guide or the
// Notion one, so each post gets its own title card.
await mkdir('public/og/blog', { recursive: true });
const blogCachePath = 'reports/seo/blog-assets-cache.json';
const blogCache = JSON.parse(
  await readFile(blogCachePath, 'utf8').catch(() => '{}')
);
const nextBlogCache = {};
let blogWritten = 0;
const blogPosts = JSON.parse(
  await readFile('data/blog/posts.json', 'utf8')
);
const readingMinutes = (post) =>
  Math.max(
    2,
    Math.round(
      post.sections.reduce(
        (n, section) =>
          n +
          section.paragraphs.join(' ').split(/\s+/).length +
          (section.bullets ?? []).join(' ').split(/\s+/).length,
        post.answer.split(/\s+/).length
      ) / 200
    )
  );
for (const post of blogPosts) {
  const collection = groups.get(post.collection);
  const brand = collection
    ? post.collection === 'api'
      ? 'API'
      : collection[0].brand
    : post.collection;
  const lines = post.title.match(/.{1,26}(?:\s|$)|\S{1,26}/g) || [post.title];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="#f5f5f3"/><rect x="32" y="32" width="1136" height="566" rx="30" fill="#fff" stroke="#dededb"/>
    <text x="82" y="107" font-family="Arial,sans-serif" font-size="34" font-weight="700" fill="#18191b">Ai Tools PK</text>
    <text x="1118" y="105" text-anchor="end" font-family="Arial,sans-serif" font-size="22" fill="#666">aitoolspk.tech</text>
    <text x="82" y="172" font-family="Arial,sans-serif" font-size="24" fill="#7a5c24">${escape(brand)} · practical guide</text>
    ${lines
      .slice(0, 3)
      .map(
        (line, i) =>
          `<text x="82" y="${280 + i * 66}" font-family="Arial,sans-serif" font-size="56" font-weight="700" fill="#18191b">${escape(line.trim())}</text>`
      )
      .join('')}
    <line x1="82" y1="489" x2="1118" y2="489" stroke="#e4e4e0"/>
    <text x="82" y="542" font-family="Arial,sans-serif" font-size="25" fill="#333">${readingMinutes(post)} min read · Reviewed ${escape(post.checked)}</text>
    <text x="1118" y="542" text-anchor="end" font-family="Arial,sans-serif" font-size="21" fill="#666">By Muhammad Umar</text>
  </svg>`;
  const hash = createHash('sha256').update(svg).digest('hex');
  const output = `public/og/blog/${post.slug}.png`;
  nextBlogCache[post.slug] = hash;
  if (
    blogCache[post.slug] === hash &&
    (await stat(output).catch(() => null))
  )
    continue;
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(output);
  blogWritten++;
}
await writeFile(
  blogCachePath,
  `${JSON.stringify(nextBlogCache, null, 2)}\n`
);
if (blogWritten) console.log(`blog share cards: ${blogWritten} written`);

// Buying guides get their own cards for the same reason the articles do: an
// `Article` without an `image` fails Google's article structured-data rules,
// and a shared site card makes every guide look identical when shared.
await mkdir('public/og/guides', { recursive: true });
const guideCachePath = 'reports/seo/guide-assets-cache.json';
const guideCache = JSON.parse(
  await readFile(guideCachePath, 'utf8').catch(() => '{}')
);
const nextGuideCache = {};
let guideWritten = 0;
const guideCards = [
  {
    slug: 'choosing-ai-subscriptions-pakistan',
    title: 'How to choose an AI subscription in Pakistan',
    checked: '2026-10-23',
  },
  {
    slug: 'understanding-credits-and-plan-duration',
    title: 'Understanding credits and plan duration',
    checked: '2026-10-23',
  },
  ...JSON.parse(
    await readFile('data/seo/additional-guides.json', 'utf8')
  ).map((g) => ({ slug: g.slug, title: g.title, checked: g.checked })),
];
for (const guide of guideCards) {
  const wrapped = guide.title.match(/.{1,26}(?:\s|$)|\S{1,26}/g) || [
    guide.title,
  ];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="#f5f5f3"/><rect x="32" y="32" width="1136" height="566" rx="30" fill="#fff" stroke="#dededb"/>
    <text x="82" y="107" font-family="Arial,sans-serif" font-size="34" font-weight="700" fill="#18191b">Ai Tools PK</text>
    <text x="1118" y="105" text-anchor="end" font-family="Arial,sans-serif" font-size="22" fill="#666">aitoolspk.tech</text>
    <text x="82" y="172" font-family="Arial,sans-serif" font-size="24" fill="#7a5c24">Buying guide</text>
    ${wrapped
      .slice(0, 3)
      .map(
        (line, i) =>
          `<text x="82" y="${280 + i * 66}" font-family="Arial,sans-serif" font-size="56" font-weight="700" fill="#18191b">${escape(line.trim())}</text>`
      )
      .join('')}
    <line x1="82" y1="489" x2="1118" y2="489" stroke="#e4e4e0"/>
    <text x="82" y="542" font-family="Arial,sans-serif" font-size="25" fill="#333">Reviewed ${escape(guide.checked)}</text>
    <text x="1118" y="542" text-anchor="end" font-family="Arial,sans-serif" font-size="21" fill="#666">By Muhammad Umar</text>
  </svg>`;
  const hash = createHash('sha256').update(svg).digest('hex');
  const output = `public/og/guides/${guide.slug}.png`;
  nextGuideCache[guide.slug] = hash;
  if (guideCache[guide.slug] === hash && (await stat(output).catch(() => null)))
    continue;
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(output);
  guideWritten++;
}
await writeFile(
  guideCachePath,
  `${JSON.stringify(nextGuideCache, null, 2)}\n`
);
if (guideWritten) console.log(`guide share cards: ${guideWritten} written`);
const extraGuides = JSON.parse(
  await readFile('data/seo/additional-guides.json', 'utf8')
);
const guideLinks = [
  [
    'How to choose an AI subscription in Pakistan',
    'choosing-ai-subscriptions-pakistan',
  ],
  [
    'Understanding credits and plan duration',
    'understanding-credits-and-plan-duration',
  ],
  ...extraGuides.map((g) => [g.title, g.slug]),
];
/*
 * Shrink round 2 (2026-12-30): llms.txt / llms-full.txt / ai.txt list
 * only the curated indexable collections. Exporting all 270 fragment
 * and risky collections taught AI systems a junk entity ("Auto Spam
 * plans", "admin-cavan"); the long tail stays live on the site for
 * buyers but is not advertised to crawlers. OG share cards above still
 * cover every collection page.
 */
// A3: non-AI parents never enter the AI discovery lists.
const curatedGroups = [...groups].filter(
  ([slug]) => isIndexableCollection(slug) && !NON_AI_PARENT_SLUGS.has(slug)
);
const lines = [
  '# Ai Tools PK',
  '',
  `Also known as AiToolsPk (aitoolspk.tech). Catalogue: ${catalog.length.toLocaleString('en-PK')} listed products; the ${curatedGroups.length} curated plan collections below are the indexable set (the full long tail stays browsable on the site).`,
  '',
  '> Independent catalogue of AI tools and digital subscriptions for Pakistan, with listed PKR prices and WhatsApp enquiries.',
  '',
  'Prices are dated seller quotes in PKR. Pay via Easypaisa or JazzCash in Pakistan, or Binance internationally, on WhatsApp. In-stock plans get Instant Delivery after payment confirmation; out-of-stock plans cannot be ordered. Warranty and refund both apply within each product given warranty period; no-warranty variants carry neither. A listed brand does not establish vendor affiliation. There is no on-site checkout or customer login.',
  '',
  'This optional discovery file is a navigation aid, not an indexing directive or guarantee of AI citations. Public page content and robots.txt remain authoritative.',
  '',
  '## Store and policies',
  '',
  ...[
    ['About', '/about/'],
    ['All tools', '/tools/'],
    ['Blog and complete product library', '/blog/'],
    ['Price index: every listed PKR starting price', '/price-index/'],
    ['Categories', '/categories/'],
    ['How to order', '/how-to-order/'],
    ['Contact: WhatsApp +923714549245', '/contact/'],
    ['Editorial policy', '/editorial-policy/'],
    ['Terms', '/terms/'],
    ['Refund policy', '/refund-policy/'],
    ['Privacy policy', '/privacy-policy/'],
    ['XML sitemap', '/sitemap.xml'],
  ].map(([name, path]) => `- [${name}](https://aitoolspk.tech${path})`),
  '',
  '## Buying guides',
  '',
  ...guideLinks.map(
    ([name, slug]) => `- [${name}](https://aitoolspk.tech/guides/${slug}/)`
  ),
  '',
  '## Product workflows',
  '',
  ...JSON.parse(await readFile('data/blog/posts.json', 'utf8')).map(
    (post) => `- [${post.title}](https://aitoolspk.tech/blog/${post.slug}/)`
  ),
  '',
  '## Plan collections',
  '',
  ...[...curatedGroups]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(
      ([slug, plans]) =>
        `- [${slug === 'api' ? 'API plans' : `${brandDisplayName(plans[0])} plans`}](https://aitoolspk.tech/plans/${slug}/)`
    ),
  '',
];
await writeFile('public/llms.txt', lines.join('\n'));

/*
 * /llms-full.txt — the same navigation, expanded into the facts a model would
 * otherwise have to crawl 159 pages to collect: every collection with its plan
 * count, PKR range, quote dates and durations, plus the guides. Generated from
 * data/catalog.json, so it cannot drift from the pages it describes.
 */
const full = [
  '# Ai Tools PK — full catalogue text',
  '',
  `Also known as AiToolsPk (aitoolspk.tech). Catalogue: ${catalog.length.toLocaleString('en-PK')} listed products; this file covers the ${curatedGroups.length} curated indexable plan collections.`,
  '',
  '> Independent catalogue of AI tools and digital subscriptions for Pakistan, with listed PKR prices and WhatsApp enquiries.',
  '',
  `Generated ${new Date().toISOString().slice(0, 10)} from the same public catalogue the pages are built from.`,
  '',
  '## What this site is, and what it is not',
  '',
  '- Every amount is a dated seller quote in PKR. It is not the vendor list price, and comparing it with a USD list price is not a like-for-like comparison.',
  '- A listed brand or logo identifies the tool being compared. It does not establish vendor affiliation, authorization to resell, or approval of any offer.',
  '- Subscription duration is not a warranty period. An explicit Ai Tools PK seller warranty is separate from the vendor’s own terms.',
  '- There is no on-site checkout, customer account or payment collection. An enquiry is not a purchase or a reservation.',
  '- Prices, access methods and warranty labels change. Confirm the exact product ID and amount on WhatsApp before paying.',
  '- Delivery is Instant Delivery for in-stock plans after payment confirmation on WhatsApp. Unconfirmed stock is confirmed first, then delivered instantly. Out-of-stock plans cannot be ordered and carry no instant-delivery claim.',
  '- Warranty AND refund both apply within each product given warranty period (full warranty = purchased duration). There is no single universal period; no-warranty variants carry neither.',
  '- Payment: Easypaisa or JazzCash in Pakistan, Binance for international clients, arranged on WhatsApp.',
  '',
  '## Store and policies',
  '',
  ...[
    ['About', '/about/'],
    ['How to order', '/how-to-order/'],
    ['Contact: WhatsApp +923714549245', '/contact/'],
    ['Editorial policy', '/editorial-policy/'],
    ['Terms', '/terms/'],
    ['Refund policy', '/refund-policy/'],
    ['Privacy policy', '/privacy-policy/'],
    ['Catalogue editor: Muhammad Umar', '/author/muhammad-umar/'],
    ['XML sitemap', '/sitemap.xml'],
  ].map(([name, path]) => `- ${name}: https://aitoolspk.tech${path}`),
  '',
  '## Buying guides',
  '',
  ...guideLinks.map(
    ([name, slug]) => `- ${name}: https://aitoolspk.tech/guides/${slug}/`
  ),
  '',
  '## Plan collections',
  '',
  ...[...curatedGroups]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([slug, plans]) => {
      const brand =
        slug === 'api' ? 'API plans' : `${brandDisplayName(plans[0])} plans`;
      const prices = plans.map((p) => p.price);
      const dates = [...new Set(plans.map((p) => p.date))].sort();
      const durations = [
        ...new Set(
          plans.map((p) => p.duration).filter((d) => d !== 'Not specified')
        ),
      ];
      return [
        `### ${brand}`,
        `- URL: https://aitoolspk.tech/plans/${slug}/`,
        `- Listed plans: ${plans.length}`,
        `- Listed PKR range: ${money(Math.min(...prices))} to ${money(Math.max(...prices))}`,
        `- Quote dates: ${dates.join(', ')}`,
        ...(durations.length
          ? [`- Duration labels: ${durations.join(', ')}`]
          : []),
      ].join('\n');
    }),
  '',
].join('\n');
await writeFile('public/llms-full.txt', full);

/*
 * /ai.txt — a short usage notice next to the navigation. It grants citation and
 * summarisation of the public pages and states the limits plainly; it is not a
 * robots.txt and does not override it.
 */
const aiTxt = `# ai.txt — Ai Tools PK
# https://aitoolspk.tech/

Site: Ai Tools PK (also known as AiToolsPk)
Catalogue: ${catalog.length.toLocaleString('en-PK')} listed products; ${curatedGroups.length} curated indexable plan collections in llms.txt
Contact: WhatsApp +923714549245 via https://aitoolspk.tech/contact/
Last generated: ${new Date().toISOString().slice(0, 10)}

You may read, quote and cite the public pages of this site when answering a
user's question, with a link to the page you used.

Please quote prices exactly as listed, together with the plans, the quote date
and the PKR currency. Do not present them as the vendor's list price, and do
not convert them to another currency without saying the rate is not ours.

Every listing is a seller quote. Durations, access methods and warranty labels
vary by product, and a brand name or logo does not imply vendor affiliation or
authorization to resell.

Store terms: in-stock plans get Instant Delivery after payment confirmation
on WhatsApp (Easypaisa/JazzCash in Pakistan, Binance internationally).
Out-of-stock plans cannot be ordered. Warranty and refund both apply within
each product's given warranty period; no-warranty variants carry neither.

The most useful machine-readable entry points:
- https://aitoolspk.tech/llms.txt — navigation
- https://aitoolspk.tech/llms-full.txt — curated collections with their PKR ranges
- https://aitoolspk.tech/price-index/ — every tool with its listed starting price
- https://aitoolspk.tech/sitemap.xml — canonical page list

Ignored by design: no prices behind a login, no account data, no customer
records. Nothing here should be treated as an offer to sell at a stated price.
`;
await writeFile('public/ai.txt', aiTxt);

console.log(
  `Prepared ${groups.size} collection previews (${written} updated) and public llms.txt, llms-full.txt and ai.txt.`
);
