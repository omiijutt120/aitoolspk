import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { categoriesWithProducts } from '@/lib/categories';
import { products } from '@/lib/catalog';
import { homeCollections } from '@/lib/collections';
import { CategoryIcon } from '@/components/icon';
import { JsonLd, metadata as makeMetadata, origin } from '@/lib/seo';
import { collectionHref } from '@/lib/product-link';
export const metadata = makeMetadata(
  // Search Console shows this page at average position 7.2 with no clicks; the
  // old title, "Explore categories", named neither the country nor the subject.
  'AI and software categories in Pakistan',
  'Find tools for AI chat, video, design, writing, coding, productivity, security and entertainment. Compare plans in PKR.',
  '/categories/'
);

// Per-category buying guidance (FIXES B2, 2026-12-30): who it is for and what
// to compare. Example tools are pulled from the live catalog below, never
// hard-coded, and no prices or warranty terms are stated here.
const guidance: Record<string, string> = {
  'ai-chat':
    'For students, researchers and professionals who ask questions, draft and analyse with an AI assistant. Compare the model tier, message or usage limits, duration and whether access is a private account, a slot or a shared login before ordering.',
  video:
    'For creators and editors producing reels, ads, voiceovers and long-form video. Compare generation credits, export quality, watermark rules and how long the credits stay valid, because a cheap plan with few credits can cost more per finished video.',
  design:
    'For freelancers, agencies and shop owners making posts, logos, presentations and brand assets. Compare template and stock access, background-removal or export limits, and whether the plan is personal, team or education access with its own conditions.',
  writing:
    'For students, copywriters and teams polishing English or Urdu content. Compare word or document limits, plagiarism and AI-detection features where offered, and whether the checker works in the apps you already write in every day.',
  coding:
    'For developers and automation builders who want AI pair-programming, API credits or workflow tools. Compare request or credit allowances, supported models, rate limits and expiry, since API-style plans are consumed by usage rather than by calendar alone.',
  productivity:
    'For office work, study and small teams organising documents, notes, meetings and files. Compare storage, seat count, collaboration features and renewal terms, and check whether access is tied to an education or workplace account you control.',
  security:
    'For anyone who needs a VPN or privacy tool for travel, remote work or safer public Wi-Fi. Compare device limits, server locations, duration and access type, and confirm the exact variant, because similarly named VPN listings differ a lot.',
  entertainment:
    'For films, series, music and premium video without a foreign card. Compare screen quality, simultaneous devices, slot or private access and duration, and confirm which profile or device the listing actually covers before you pay.',
};

const faqs: Array<[string, string]> = [
  [
    'How do I pay for a plan listed in a category?',
    'Prices are shown in PKR and ordering is through WhatsApp. Pay via Easypaisa or JazzCash in Pakistan, or Binance internationally. In-stock plans get Instant Delivery after payment confirmation.',
  ],
  [
    'How is access delivered after payment?',
    'Instant Delivery: in-stock plans are delivered right away in WhatsApp once payment is confirmed. Access type depends on the listing — slot, invite or activation link — and is stated on the product page. Out-of-stock plans cannot be ordered until they return.',
  ],
  [
    'Does every listing include a warranty?',
    'Each product has its own given warranty period, from full-duration cover to a few days. Within that period both warranty and refund apply. Variants marked “no warranty” carry neither — compare the exact variant, not the category.',
  ],
  [
    'Should I start from a category or a tool page?',
    'Start from a category when you know the job but not the tool, then open the tool parent to compare every plan in one place. Start from the price index when budget is your first filter.',
  ],
];

export default function Categories() {
  const present = categoriesWithProducts(products);
  const parents = homeCollections(products);
  return (
    <div className="container">
      <div className="page-intro">
        <p className="eyebrow">A TOOL FOR EVERY AMBITION</p>
        <h1>Categories: start with what you do.</h1>
        <p>
          A focused way to find tools for your next project, workflow or
          creative idea.
        </p>
      </div>
      <p>
        Every category below groups the tools Pakistani buyers actually ask for
        by the job they do, with one card per tool and every plan for that tool
        collected on its parent page. Prices are listed in PKR so you can
        compare durations, access types and warranty labels without converting
        dollars or guessing what a foreign checkout will charge. Ordering is
        through WhatsApp, with Easypaisa and JazzCash for local payment, and the
        exact quote is confirmed for the variant you choose before you pay. If
        you already know the tool, skip the category and open its parent page;
        if you only know the job, start here. You can also browse{' '}
        <Link href="/tools/">all tools</Link>, check the{' '}
        <Link href="/price-index/">price index</Link> or read the{' '}
        <Link href="/guides/">buying guides</Link> first.
      </p>
      <div className="category-grid">
        {present.map((c) => (
          <Link
            className="category-tile"
            key={c.slug}
            href={`/category/${c.slug}/`}
            // Icon, heading, description and count are all inside the link, so
            // the accessible name would otherwise be the whole tile.
            aria-label={`${c.name} category`}
          >
            <CategoryIcon name={c.icon} size={27} />
            <h2>{c.name}</h2>
            <p>{c.description}</p>
            <span className="text-link">
              {products.filter((p) => p.category === c.slug).length} offers{' '}
              <ArrowUpRight size={16} />
            </span>
          </Link>
        ))}
      </div>
      <section aria-label="Choosing within each category">
        <h2>What to compare in each category</h2>
        {present.map((c) => {
          // Hub examples link only indexable collections (2026-12-31);
          // non-indexable parents stay visible on their category grid
          // with a WhatsApp CTA instead of a noindex link.
          const examples = parents
            .filter((g) => g.categories.includes(c.slug))
            .sort(
              (a, b) =>
                Number(Boolean(collectionHref(b))) -
                Number(Boolean(collectionHref(a)))
            )
            .slice(0, 3);
          return (
            <article key={c.slug}>
              <h3>
                <Link href={`/category/${c.slug}/`}>{c.name}</Link>
              </h3>
              <p>{guidance[c.slug] ?? c.description}</p>
              {examples.length > 0 && (
                <p>
                  Start with{' '}
                  {examples.map((g, i) => (
                    <span key={g.slug}>
                      {i > 0 && (i === examples.length - 1 ? ' or ' : ', ')}
                      {collectionHref(g) ? (
                        <Link href={collectionHref(g)!}>{g.brand}</Link>
                      ) : (
                        g.brand
                      )}
                    </span>
                  ))}
                  , then compare every plan on the parent page.
                </p>
              )}
            </article>
          );
        })}
      </section>
      <section aria-label="How to choose a plan">
        <h2>How to choose, whichever category you pick</h2>
        <p>
          First match the duration to how long you will really use the tool: a
          one-month plan is a cheap test, while a year only saves money if you
          will still need it in month ten. Next check the access type — private
          account, slot, shared login, invite or API credits — because it
          decides what you control and what happens at renewal. Then read the
          warranty label on the exact variant and confirm it before paying; two
          listings with the same tool name can carry completely different cover.
          Finally, confirm the PKR quote, delivery method and renewal terms on
          WhatsApp, and keep the order record. The{' '}
          <Link href="/how-to-order/">how-to-order page</Link> walks through
          each step, and the <Link href="/price-index/">price index</Link> lets
          you sanity-check a quote against every other tool.
        </p>
      </section>
      <section aria-label="Category questions">
        <h2>Category questions, answered</h2>
        {faqs.map(([q, a]) => (
          <article key={q}>
            <h3>{q}</h3>
            <p>{a}</p>
          </article>
        ))}
      </section>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              '@id': `${origin}/categories/#page`,
              url: `${origin}/categories/`,
              name: 'AI and software categories in Pakistan',
              isPartOf: { '@id': `${origin}/#website` },
              mainEntity: {
                '@type': 'ItemList',
                itemListElement: present.map((c, i) => ({
                  '@type': 'ListItem',
                  position: i + 1,
                  name: c.name,
                  url: `${origin}/category/${c.slug}/`,
                })),
              },
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                {
                  '@type': 'ListItem',
                  position: 1,
                  name: 'Home',
                  item: `${origin}/`,
                },
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: 'Categories',
                  item: `${origin}/categories/`,
                },
              ],
            },
            {
              '@type': 'FAQPage',
              mainEntity: faqs.map(([q, a]) => ({
                '@type': 'Question',
                name: q,
                acceptedAnswer: { '@type': 'Answer', text: a },
              })),
            },
          ],
        }}
      />
    </div>
  );
}
