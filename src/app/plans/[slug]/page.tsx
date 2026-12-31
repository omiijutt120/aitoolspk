import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Braces } from 'lucide-react';
import { Catalog } from '@/components/catalog';
import { products } from '@/lib/catalog';
import { categoryName } from '@/lib/categories';
import {
  apiBrandSummaries,
  collectionProducts,
  groupCollections,
  relatedCollections,
  type BandSummary,
} from '@/lib/collections';
import { ApiBrandSummaryBanner } from '@/components/api-brand-summary';
import { bandSpread } from '@/lib/duration-band';
import {
  pageCount,
  pageDescription,
  pageNumber,
  pagePath,
  pageRobots,
} from '@/lib/pagination';
import { JsonLd, metadata, origin } from '@/lib/seo';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { PlanComparison } from '@/components/plan-comparison';
import { money } from '@/lib/commerce.mjs';
import { CollectionGuide } from '@/components/collection-guide';
import { RelatedCollections } from '@/components/related-collections';
import { CollectionSchema } from '@/components/collection-schema';
import { CollectionCostAnswer } from '@/components/collection-cost-answer';
import { PriceSource } from '@/components/price-source';
import { PAGE_SIZE } from '@/lib/pagination';
import { logoThumbnail } from '@/lib/logo-thumbnail';
import { blogPostsForCollection } from '@/lib/blog';
import { heroPrice } from '@/lib/hero-skus';
import {
  HEROES_BY_COLLECTION,
  isIndexableCollection,
} from '@/lib/indexable-allowlist.mjs';
import { productHref, productLinkRel } from '@/lib/product-link';

/*
 * Official-price anchors for the top money collections (2026-12-30 audit).
 * Each figure was checked on 30 December 2026 against the vendor's own
 * pricing/student page as reported for Pakistan (see source link per
 * section); vendor prices change, so every section tells the buyer to
 * recheck. Store figures elsewhere on the page are dated seller quotes,
 * not vendor prices. No warranty, delivery or refund term is stated here
 * beyond what the listing itself says — confirm on WhatsApp.
 */
const OFFICIAL_ANCHORS: Record<
  string,
  {
    heading: string;
    paragraphs: string[];
    sourceLabel: string;
    sourceHref: string;
  }
> = {
  chatgpt: {
    heading: 'ChatGPT Go vs Plus: what OpenAI itself charges in Pakistan',
    paragraphs: [
      'OpenAI now sells a cheaper entry tier in Pakistan: ChatGPT Go at Rs 1,400/month in the app, against Plus at Rs 4,900/month in the app (web list price $20/month, reported around Rs 5,700 before bank charges). Go raises the free limits — more messages, uploads and image generation — but with lower allowances than Plus, and OpenAI notes Go may include ads. Plus is the tier with the higher model limits, advanced reasoning, Deep Research and no ads.',
      'The listings below are seller quotes, not Go or Plus bought from OpenAI: the headline Plus quote on this page sits between the official Go and Plus prices because access type, duration and warranty differ from an official subscription. If Go covers your workload and you can pay in the app, buying Go officially is the simplest route. The store route exists for buyers who need Plus-level access paid in PKR via Easypaisa or JazzCash without an international card — confirm the exact edition, access method and warranty for your product ID before paying.',
    ],
    sourceLabel: 'ChatGPT pricing (OpenAI)',
    sourceHref: 'https://chatgpt.com/pricing/',
  },
  gemini: {
    heading:
      'Google AI Plus, Pro and the student free year (redemption deadline was 31 December 2026)',
    paragraphs: [
      'Google sells Gemini in Pakistan through Google AI plans: AI Plus at about Rs 1,400/month and AI Pro at about Rs 5,600/month. Separately, Google’s student offer let eligible higher-education students in Pakistan claim 12 months of Google AI Plus free — Plus, not Pro (the Pro free year is US-only) — but that offer required redemption by 31 December 2026. After that date, check one.google.com/ai-student for any current student offer before assuming the free year is still available, and do not pay anyone to claim it for you. While it ran, the free year ran 12 months from the day of claiming, not to the deadline date.',
      'Eligibility was strict: 18 or older, enrolled at a recognised university or degree college in Pakistan (school, matric and intermediate students do not qualify), verified through SheerID, on a personal Google account rather than a school-managed one, with a payment method added at sign-up because the plan auto-renews at the normal price after the free year unless cancelled. Any current offer will state its own terms at one.google.com/ai-student — claim only there, yourself: Ai Tools PK cannot claim it for you, and you should never share your password, OTP or recovery codes with anyone offering to. The Gemini listings below are dated seller quotes for app, package and video-credit variants; they are not the student offer, so compare the exact service, credits and duration before paying via Easypaisa, JazzCash or Binance.',
    ],
    sourceLabel: 'Google AI student offer (Google One)',
    sourceHref: 'https://one.google.com/ai-student',
  },
  canva: {
    heading:
      'What Canva itself charges — and why “lifetime” and “edu” need care',
    paragraphs: [
      'On Canva’s own Pakistan pricing page, Pro for one person is Rs 1,150/month or Rs 9,200/year, paid by card or PayPal. Canva has never sold a lifetime Pro plan, so any “lifetime” listing anywhere is a seller’s arrangement — typically a seat on a team or education workspace the seller administers — not a Canva product. That seat can be removed by the workspace admin, and designs stored in a workspace you do not own are at risk if access ends.',
      'Canva for Education is free only for K-12 (school) teachers and the students they invite; university and college students are not eligible under Canva’s guidelines, so an “edu” seat sold to a university student or freelancer is not an official entitlement. The Canva listings below are dated seller quotes (the headline slot quote is far below the official yearly price for exactly these access reasons): confirm whether you are buying an invite, an education-labelled seat or an individually managed subscription, what role and permissions you get, and what happens to your designs when the term ends — then pay in PKR via Easypaisa or JazzCash, or Binance internationally.',
    ],
    sourceLabel: 'Canva pricing',
    sourceHref: 'https://www.canva.com/pricing/',
  },
  capcut: {
    heading: 'CapCut Standard vs Pro: the official tiers behind the quotes',
    paragraphs: [
      'CapCut restructured its plans in 2026. The old $9.99 tier is now Standard — sold only inside the mobile apps, capped at 1080p export — while Pro is $19.99/month or $179.99/year with 4K export, the full AI toolkit and a monthly AI-credit allowance that varies by region and platform. Prices also vary by country, device and promotion, so the checkout figure in your own app is the one that counts.',
      'That split is why CapCut quotes in Pakistan differ so widely: a cheap monthly quote may be Standard, a mobile-only seat, a short term or a credit-limited package rather than full Pro on PC and mobile. The listings below are dated seller quotes — before paying via Easypaisa, JazzCash or Binance, confirm the tier (Standard or Pro), the devices covered (phone, desktop, web), the AI credits included and the warranty on your exact product ID.',
    ],
    sourceLabel: 'CapCut pricing',
    sourceHref: 'https://www.capcut.com/pricing',
  },
  cursor: {
    heading:
      'Cursor pricing changed: legacy Pro, new tiers, and what is sold here',
    paragraphs: [
      'Cursor’s old Pro plan at $20/month is now a legacy plan kept only for existing subscribers; new buyers are sold the renamed Grok Build tiers (Plus at $8/month without third-party models, Premium at $30/month as the first tier that includes them, with model usage billed on top). Anyone advertising a brand-new official “Cursor Pro $20” seat today is describing a plan Cursor no longer sells to new customers.',
      'The headline listing on this page is labelled honestly for that reason: it is API-credit access (400 credits/day), not an official Cursor Pro seat, and the other rows mix redeem, Ultra and credit packages. Compare the credit allowance, model access and duration you actually need, confirm the exact access method and warranty on WhatsApp, and only then pay in PKR via Easypaisa or JazzCash (Binance for international clients).',
    ],
    sourceLabel: 'Cursor pricing',
    sourceHref: 'https://cursor.com/pricing',
  },
  claude: {
    heading:
      'Claude Pro vs Max: official prices, and what the headline quote is',
    paragraphs: [
      'Anthropic lists Claude Pro at $20/month (or $17/month billed annually), Max at $100/month for roughly five times the Pro usage, and Ultra at $200/month. Usage is limited in rolling windows on every tier — a longer subscription is not unlimited messages, and API usage is billed separately from the chat subscription unless a plan expressly includes credits.',
      'Read the headline quote on this page with that in mind: it is an X5-class listing, not Claude Pro, so its price cannot be compared with the $20 Pro tier or with “Claude Pro” quotes elsewhere. Rows below include different tiers, API-credit packages and durations at very different prices. Confirm the exact tier, usage allowance, access method and warranty for your product ID before paying via Easypaisa, JazzCash or Binance.',
    ],
    sourceLabel: 'Claude pricing (Anthropic)',
    sourceHref: 'https://claude.com/pricing',
  },
  spotify: {
    heading: 'What Spotify itself charges in Pakistan',
    paragraphs: [
      'Spotify’s own Pakistan prices are already low: Premium Individual Rs 379/month, Student Rs 199/month for verified students, Duo Rs 519 and Family Rs 679 for up to six people at the same address. If you have a payment method Spotify accepts, buying officially is cheaper than the seller quotes below — this page will not pretend otherwise.',
      'The listings here exist for buyers whose blocker is the payment route, not the price: confirm the exact plan, whether it is an individual account, a Family slot or an activation arrangement, the duration and warranty, and then pay in PKR via Easypaisa or JazzCash (Binance internationally). Student and Family eligibility is Spotify’s to verify; a seller cannot make an ineligible account eligible.',
    ],
    sourceLabel: 'Spotify Premium Pakistan',
    sourceHref: 'https://www.spotify.com/pk-en/premium/',
  },
  youtube: {
    heading: 'What YouTube Premium itself charges in Pakistan',
    paragraphs: [
      'YouTube’s own Pakistan prices are Premium Individual Rs 479/month, Student Rs 329/month with yearly enrolment verification, Family Rs 899/month for up to six people in the same household, and Premium Lite Rs 299/month, which removes ads from most videos but does not include YouTube Music Premium. Full Premium includes ad-free video, background play, downloads and YouTube Music.',
      'The listings below are dated seller quotes for slots and packages, which is why a headline quote can sit below the official Individual price: a slot on someone else’s Family plan is not your own membership, and household and student rules still apply. Confirm the exact arrangement, duration and warranty on WhatsApp before paying via Easypaisa, JazzCash or Binance — and if you qualify for the official Student price and can pay YouTube directly, that route is hard to beat.',
    ],
    sourceLabel: 'YouTube Premium',
    sourceHref: 'https://www.youtube.com/premium',
  },
  grammarly: {
    heading: 'What Grammarly itself charges for Pro',
    paragraphs: [
      'Grammarly sells Pro in US dollars: $30/month billed monthly, $60 per quarter, or $144/year — the $12/month figure in its advertising is the yearly rate, not a monthly price. There is no rupee checkout for Pakistan, so the official route needs a card that works for international payments, with bank conversion and card tax on top.',
      'The listings below are dated seller quotes in PKR for Grammarly access of different durations and account types, which is why they sit far below the official monthly rate. Confirm whether the offer is a seat, a shared arrangement or an individually managed account, which features and AI-prompt allowance are included, and the warranty — then pay via Easypaisa or JazzCash, or Binance internationally.',
    ],
    sourceLabel: 'Grammarly plans',
    sourceHref: 'https://www.grammarly.com/plans',
  },
};

/*
 * Contextual free-tool links from money pages (2026-12-31): downloaders
 * pair with CapCut/YouTube, the colour palette with design tools, and
 * YouTube also links its SEO category hub. These rescue the near-orphan
 * free tools/category the before-audit found at one inlink each.
 */
const FREE_TOOL_PAIRINGS: Record<string, { label: string; href: string }[]> = {
  capcut: [
    {
      label: 'Free YouTube downloader guide',
      href: '/tools/youtube-downloader/',
    },
    {
      label: 'Free Facebook downloader guide',
      href: '/tools/facebook-downloader/',
    },
    {
      label: 'Free Instagram downloader guide',
      href: '/tools/instagram-downloader/',
    },
  ],
  youtube: [
    {
      label: 'Free YouTube downloader guide',
      href: '/tools/youtube-downloader/',
    },
    {
      label: 'YouTube SEO & creator tools in Pakistan',
      href: '/category/youtube-seo/',
    },
    { label: 'Free SEO analyzer', href: '/tools/seo-analyzer/' },
  ],
  canva: [
    {
      label: 'Free colour palette generator',
      href: '/tools/color-palette-generator/',
    },
    { label: 'Free background remover', href: '/tools/background-remover/' },
    { label: 'Free image compressor', href: '/tools/image-compressor/' },
  ],
  figma: [
    {
      label: 'Free colour palette generator',
      href: '/tools/color-palette-generator/',
    },
    { label: 'Free image resizer', href: '/tools/image-resizer/' },
  ],
  adobe: [
    {
      label: 'Free colour palette generator',
      href: '/tools/color-palette-generator/',
    },
    { label: 'Free image-to-PDF converter', href: '/tools/image-to-pdf/' },
  ],
  grammarly: [
    { label: 'Free word counter', href: '/tools/word-counter/' },
    { label: 'Free text case converter', href: '/tools/text-case-converter/' },
  ],
  chatgpt: [
    { label: 'Free word counter', href: '/tools/word-counter/' },
    {
      label: 'Free markdown-to-HTML converter',
      href: '/tools/markdown-to-html/',
    },
  ],
  nordvpn: [
    { label: 'Free password generator', href: '/tools/password-generator/' },
  ],
  cursor: [
    { label: 'Free JSON formatter', href: '/tools/json-formatter/' },
    { label: 'Free Base64 encoder', href: '/tools/base64-encoder/' },
  ],
};

const collections = groupCollections(products);
export const dynamicParams = false;
export function generateStaticParams() {
  return collections.map((c) => ({ slug: c.slug }));
}
// Collection snippets lead with the hero price from src/lib/hero-skus.ts
// (SEO reset P0, 2026-12-22), derived at build time so a catalog migration
// can never leave a stale hardcoded figure in a title, snippet or intro
// (the pre-migration overrides advertised prices no longer in the catalog).
// Outlier ranges do not lead titles — they answer nothing and earn no
// clicks. Every figure is a dated seller quote; confirm on WhatsApp
// before paying.
// Every collection states the verified payment methods on-page
// (Easypaisa/JazzCash in Pakistan, Binance for international clients —
// owner-confirmed 2026-12-13). Payment, not price, is the buyer blocker in
// this market, so the answer belongs on every landing page, not only the
// 12 priority collections covered first (2026-12-17/20). TradingView
// (GSC position 19, 2026-12-20 export) was the verified gap that prompted
// extending this to all collections (2026-12-21). Facts only: no account
// titles, fees or delivery terms.

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; page?: string }>;
}) {
  const { slug, page: value } = await params;
  const page = pageNumber(value);
  const collection = collections.find((c) => c.slug === slug);
  if (!collection) return {};
  /*
   * Indexable-set shrink round 2 (2026-12-30): only the curated
   * INDEXABLE_COLLECTIONS stay indexable. Every other collection —
   * fragment clusters, typo slugs, 1-variant long tail, risky
   * leftovers — stays live and purchasable for buyers but is
   * noindex, follow and out of the sitemap/llms files, the same
   * treatment non-hero variants already get. A curated collection
   * with no approved product is also noindex until a row clears.
   */
  const collectionRobots =
    collection.approvedCount === 0 || !isIndexableCollection(slug)
      ? { index: false, follow: true }
      : pageRobots(page);
  const name = collection.isApi ? 'API' : collection.brand;
  // SEO reset (2026-12-22): every collection leads with its hero price.
  if (page === 1 && collection.hero && !collection.isApi) {
    const hero = collection.hero;
    // Observed demand phrasing: "netflix packages price in pakistan" and
    // "Canva Pro price in Pakistan" lead those two titles.
    const titleName =
      slug === 'netflix'
        ? 'Netflix Packages'
        : slug === 'canva'
          ? 'Canva Pro'
          : name;
    const title = `${titleName} Price in Pakistan: PKR ${hero.price.toLocaleString('en-PK')}/${hero.period}`;
    // Long warranty labels ("No warranty promised on this page...") used to
    // push the meta past 160 and abandon the hero title entirely; the short
    // form keeps the fact without losing the price-led snippet.
    const warranty =
      hero.warranty.length <= 28
        ? hero.warranty
        : /no warranty/i.test(hero.warranty)
          ? 'no warranty stated'
          : 'warranty as listed';
    const description = `${name} price in Pakistan: PKR ${hero.price.toLocaleString('en-PK')}/${hero.period} (${warranty}). Pay via Easypaisa/JazzCash, no card needed — confirm before paying.`;
    if (title.length <= 51 && description.length <= 160) {
      return {
        ...metadata(
          title,
          description,
          pagePath(`/plans/${slug}/`, page),
          `/og/collections/${slug}.png`
        ),
        robots: collectionRobots,
      };
    }
  }
  // The entertainment collections carry the only query cluster with real
  // Pakistani demand in the export (Netflix: 378 impressions across 62
  // queries), and those queries are "netflix plans", "netflix packages" and
  // "netflix subscription" — not "netflix price". The title names plans as
  // well as prices for that category only; every other collection keeps the
  // price-led form that matches its queries.
  const entertainment = collection.categories.includes('entertainment');
  // Buy-intent phrasing that still fits beside the 14-character
  // " | Ai Tools PK" suffix, so the rendered title stays inside 65.
  const withCount = entertainment
    ? `${name} plans and prices in Pakistan 2026`
    : `${name} price in Pakistan 2026: ${collection.count} ${
        collection.count === 1 ? 'plan' : 'plans'
      }`;
  const base =
    page > 1
      ? `${name} prices in Pakistan — page ${page}`
      : withCount.length <= 51
        ? withCount
        : `${name} price in Pakistan 2026`.length <= 51
          ? `${name} price in Pakistan 2026`
          : `${name} prices in Pakistan`;
  // Lead with the per-duration answer instead of the whole-collection range.
  // A description reading "PKR 14-PKR 20,928" tells a searcher nothing they
  // can act on, which is a query-satisfaction problem as well as a CTR one.
  // The month band carries its typical value too, because the cheapest month
  // is usually a shared slot and "from" alone would overstate it. Where the
  // band mixes shared slots with enterprise credit packs, the middle figure
  // would overstate it just as badly, so that band is described by count.
  const describeBand = (label: string, band: BandSummary) =>
    bandSpread(band) === 'narrow' && band.medianPrice > band.minPrice
      ? `${label} from ${money(band.minPrice)}, typically ${money(band.medianPrice)}`
      : `${label} from ${money(band.minPrice)} across ${band.count} ${
          band.count === 1 ? 'listing' : 'listings'
        }`;
  const head = entertainment
    ? `${name} plans in Pakistan: `
    : `${name} in Pakistan: `;
  // Every collection leads the snippet tail with the verified payment
  // answer (Easypaisa/JazzCash, no card — owner-confirmed 2026-12-13): it is
  // the documented buyer blocker, and the snippet is what earns the click.
  const tail = `${collection.count} dated seller ${
    collection.count === 1 ? 'quote' : 'quotes'
  }. Pay via Easypaisa/JazzCash, no card needed.`;
  const monthBand = collection.bands.month;
  const yearBand = collection.bands.year;
  // Pair the term floors only when both come from the same product family;
  // unlike floors (Creator monthly vs ElevenReader yearly) read in a snippet
  // as one plan whose year costs less than its month.
  const paired = collection.bandsComparable;
  const monthText =
    monthBand && (paired || !yearBand)
      ? describeBand('1 month', monthBand)
      : null;
  const yearFull = yearBand && paired ? describeBand('1 year', yearBand) : null;
  const yearShort =
    yearBand && paired ? `1 year from ${money(yearBand.minPrice)}` : null;
  // Longest answer first. The 160-character budget stops a snippet being cut
  // mid-figure, so qualifiers are dropped before the band itself is. Paginated
  // pages carry an extra "Page N: " prefix, so it counts against the budget.
  const prefix = page > 1 ? `Page ${page}: ` : '';
  const answered = [
    [monthText, yearFull],
    [monthText, yearShort],
    [monthText],
    [yearShort],
  ]
    .map((parts) => parts.filter(Boolean).join('; '))
    .find((text) => text && (prefix + head + text + '. ' + tail).length <= 160);
  // A collection with one listing has a price, not a range, so it says so.
  const single = collection.minPrice === collection.maxPrice;
  return {
    ...metadata(
      base,
      pageDescription(
        answered
          ? `${head}${answered}. ${tail}`
          : single
            ? `${head}listed at ${money(collection.minPrice)}. ${tail}`
            : `Typical listed ${name} quote ${money(collection.medianPrice)}, range ${money(collection.minPrice)}–${money(collection.maxPrice)} across ${collection.count} plans. ${tail}`,
        page
      ),
      pagePath(`/plans/${slug}/`, page),
      `/og/collections/${slug}.png`
    ),
    robots: collectionRobots,
  };
}
export default async function PlansPage({
  params,
}: {
  params: Promise<{ slug: string; page?: string }>;
}) {
  const { slug, page: value } = await params;
  const page = pageNumber(value);
  const c = collections.find((collection) => collection.slug === slug);
  if (!c) notFound();
  if (
    !Number.isSafeInteger(page) ||
    page > pageCount(collectionProducts(products, slug).length)
  )
    notFound();
  const plans = collectionProducts(products, slug);
  const pagePlans = plans.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const quoteDates = [...new Set(plans.map((p) => p.date))].sort();
  const collectionArticles = blogPostsForCollection(slug);
  const [article, ...otherArticles] = collectionArticles;
  return (
    <div className="container">
      <div className="page-intro collection-intro">
        <Breadcrumbs
          items={[
            { name: 'Home', href: '/' },
            { name: 'Tools', href: '/tools/' },
            { name: c.title, href: `/plans/${slug}/` },
            ...(page > 1
              ? [
                  {
                    name: `Page ${page}`,
                    href: pagePath(`/plans/${slug}/`, page),
                  },
                ]
              : []),
          ]}
        />
        <div className="collection-intro-heading">
          <div className="collection-logo">
            {c.isApi ? (
              <Braces size={30} />
            ) : c.logo ? (
              <Image
                src={logoThumbnail(c.logo)}
                width={40}
                height={40}
                sizes="40px"
                alt={`${c.brand} logo`}
              />
            ) : (
              <span className="brand-wordmark">{c.brand}</span>
            )}
          </div>
          <div>
            <p className="store-eyebrow">
              {c.count} {c.count === 1 ? 'PLAN' : 'PLANS'} · ONE COLLECTION
            </p>
            <h1>
              {slug === 'canva'
                ? 'Canva Pro prices & plan options in Pakistan'
                : `${c.title} & prices in Pakistan`}
              {page > 1 ? ` — Page ${page}` : ''}
            </h1>
          </div>
        </div>
        <p>
          {c.isApi
            ? 'Every API offer, together. Search providers and compare credits, durations and access before choosing a plan.'
            : c.hero
              ? `${c.hero.label} in Pakistan is listed at ${heroPrice(c.hero)} (${c.hero.duration}, ${c.hero.warranty}), seller quote dated ${c.hero.quoteDate}. Access: ${c.hero.access}. Confirm the exact plan on WhatsApp, then pay via Easypaisa or JazzCash — no international card needed. Other ${c.brand} variants are compared below.`
              : `All ${c.brand} subscriptions and variants, together. Compare the exact duration, access and warranty before choosing your plan.`}
        </p>
        {page === 1 && c.hero && !c.isApi && (
          <div className="collection-cost-answer">
            <h2>
              {c.brand} price in Pakistan: {heroPrice(c.hero)}
            </h2>
            <table>
              <tbody>
                <tr>
                  <th scope="row">Most buyable plan</th>
                  <td>
                    {c.hero!.label} — {heroPrice(c.hero)} ({c.hero!.duration})
                  </td>
                </tr>
                <tr>
                  <th scope="row">Access</th>
                  <td>{c.hero!.access}</td>
                </tr>
                <tr>
                  <th scope="row">Warranty</th>
                  <td>{c.hero!.warranty}</td>
                </tr>
                <tr>
                  <th scope="row">How to order</th>
                  <td>
                    Confirm the exact plan on WhatsApp (+92 371 4549245), then
                    pay in PKR via Easypaisa or JazzCash — no international card
                    needed. International clients can pay via Binance.
                  </td>
                </tr>
              </tbody>
            </table>
            <p>
              Seller quote dated{' '}
              <time dateTime={c.hero!.quoteDate}>{c.hero!.quoteDate}</time>;
              confirm the current price, access and warranty on WhatsApp before
              paying.
            </p>
          </div>
        )}
        {page === 1 && !c.isApi && (
          <CollectionCostAnswer
            collection={c}
            latestQuote={quoteDates.at(-1)!}
          />
        )}
        {page === 1 && c.isApi && (
          <>
            <ApiBrandSummaryBanner summaries={apiBrandSummaries(products)} />
            <div className="collection-cost-answer">
              <h2>API providers compared in Pakistan</h2>
              <table>
                <thead>
                  <tr>
                    <th scope="col">Provider</th>
                    <th scope="col">Plans</th>
                    <th scope="col">Cheapest quote</th>
                    <th scope="col">Duration</th>
                    <th scope="col">Warranty</th>
                  </tr>
                </thead>
                <tbody>
                  {apiBrandSummaries(products).map((summary) => (
                    <tr key={summary.brand}>
                      <th scope="row">
                        <Link
                          href={`/plans/api/?brand=${encodeURIComponent(summary.brand)}`}
                          prefetch={false}
                        >
                          {summary.brand} API
                        </Link>
                      </th>
                      <td>{summary.count}</td>
                      <td>{money(summary.fromPrice)}</td>
                      <td>{summary.fromDuration}</td>
                      <td>{summary.fromWarranty}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>
                Each row is that provider&rsquo;s own cheapest listed quote —
                credit allowances and durations differ, so a cheaper row is not
                the same balance for less. Pick a provider to filter the plans
                below to it, then confirm the exact allowance, duration and
                warranty on WhatsApp before paying.
              </p>
            </div>
          </>
        )}
        <p className="collection-price-context">
          {c.hero ? (
            <>
              Other {c.brand} variants are listed below at different prices for
              different durations, access types and warranties; these are seller
              quotes, not vendor list
            </>
          ) : (
            <>
              Listed range:{' '}
              <strong>
                {money(c.minPrice)}–{money(c.maxPrice)}
              </strong>{' '}
              across different packages; these are seller quotes, not vendor
              list
            </>
          )}
          prices. <PriceSource brand={c.brand} brandSlug={c.slug} /> Quote
          dates: <time dateTime={quoteDates[0]}>{quoteDates[0]}</time>
          {quoteDates.length > 1 && (
            <>
              –<time dateTime={quoteDates.at(-1)}>{quoteDates.at(-1)}</time>
            </>
          )}
          . A shorter duration or different allowance can explain a lower price;
          confirm the selected plan before payment.
        </p>
        <nav aria-label="Related categories" className="mt-6">
          <p>Explore related categories</p>
          <ul className="flex flex-wrap gap-x-6">
            {c.categories.map((category) => (
              <li key={category}>
                <Link
                  href={`/category/${category}/`}
                  className="text-link"
                  prefetch={false}
                >
                  {categoryName(category)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      {slug === 'chatgpt' && page === 1 && (
        <section className="page-intro" aria-labelledby="chatgpt-buyer-clarity">
          <h2 id="chatgpt-buyer-clarity">Before comparing ChatGPT plans</h2>
          <p>
            Compare the exact edition, duration, access method and warranty
            separately. Subscription duration is not the warranty period. If
            access or warranty details are unspecified or unverified, ask for
            written clarification before paying.
          </p>
          <p>
            Stock availability does not confirm access approval or resale
            eligibility. Check the individual offer&apos;s review status.
            Pending offers require availability and eligibility confirmation
            first; an enquiry is not a purchase or reservation.
          </p>
          <p>
            For the quoted range itself - what a ChatGPT Plus month typically
            costs in Pakistan, and why two quotes for the same duration can
            still differ - read{' '}
            <Link href="/blog/chatgpt-plus-kitne-ka-hai-pakistan/">
              the Roman-Urdu guide to reading those quotes
            </Link>
            .
          </p>
          <p>
            Use the product ID to confirm the final PKR price, safe delivery
            method, renewal terms and written warranty coverage. Never share
            passwords, cookies, recovery keys or security codes. Read the{' '}
            <Link href="/how-to-order/">ordering checklist</Link> and{' '}
            <Link href="/refund-policy/">refund policy</Link> before deciding.
          </p>
        </section>
      )}
      {page === 1 && (
        <section className="page-intro" aria-labelledby={`${slug}-how-to-pay`}>
          <h2 id={`${slug}-how-to-pay`}>
            How to pay for {c.brand} in Pakistan
          </h2>
          <p>
            {slug === 'chatgpt'
              ? 'Official ChatGPT billing needs a card or app-store payment. '
              : ''}
            Through Ai Tools PK you confirm the exact plan on WhatsApp and pay
            in PKR via Easypaisa or JazzCash — no international card needed.
            International clients can pay via Binance. In-stock {c.brand} plans
            get Instant Delivery as soon as payment is confirmed; out-of-stock
            plans cannot be ordered until they return. Warranty and refund both
            apply within each plan&apos;s given warranty period (“no warranty”
            variants carry neither).
          </p>
          <p>
            Payment Easypaisa/JazzCash se ho sakti hai — WhatsApp par exact plan
            confirm karein, payment karein, aur in-stock plan ki Instant
            Delivery payment confirmation ke foran baad mil jati hai.
          </p>
        </section>
      )}
      {page === 1 && (
        <section className="page-intro" aria-labelledby={`${slug}-buyer-faq`}>
          <h2 id={`${slug}-buyer-faq`}>{c.brand} buyer questions</h2>
          <details>
            <summary>{c.brand} Pakistan mein kitne ka hai?</summary>
            <p>
              {c.hero && !c.isApi
                ? `${c.hero.label} ${heroPrice(c.hero)} (${c.hero.duration}, ${c.hero.warranty}) mein listed hai, seller quote ${c.hero.quoteDate} ka hai.`
                : `${c.brand} plans ${money(c.minPrice)} se ${money(c.maxPrice)} tak listed hain; har plan ki duration, access aur warranty alag hai.`}{' '}
              Final price payment se pehle WhatsApp par confirm karein.
            </p>
          </details>
          <details>
            <summary>How do I pay without an international card?</summary>
            <p>
              Confirm the exact plan and product ID on WhatsApp, then pay in PKR
              via Easypaisa or JazzCash and share the proof — in-stock plans are
              delivered instantly once payment is confirmed. International
              clients can pay via Binance. Read the{' '}
              <Link href="/refund-policy/">refund policy</Link> before paying.
            </p>
          </details>
          <details>
            <summary>Which {c.brand} plan should I pick?</summary>
            <p>
              Compare duration, access type and warranty together — a lower
              price usually means a shorter duration, shared/slot access or a
              shorter warranty. Subscription duration is not the warranty
              period. Ask for the exact terms in writing on WhatsApp before
              paying.
            </p>
          </details>
          <p>
            <a
              className="text-link"
              href={`https://wa.me/923714549245?text=${encodeURIComponent(`Hi Ai Tools PK, I want to confirm a ${c.brand} plan price and availability.`)}`}
            >
              Confirm {c.brand} price on WhatsApp →
            </a>
          </p>
        </section>
      )}
      {page === 1 && OFFICIAL_ANCHORS[slug] && (
        <section
          className="page-intro"
          aria-labelledby={`${slug}-official-price`}
        >
          <h2 id={`${slug}-official-price`}>
            {OFFICIAL_ANCHORS[slug].heading}
          </h2>
          {OFFICIAL_ANCHORS[slug].paragraphs.map((paragraph) => (
            <p key={paragraph.slice(0, 40)}>{paragraph}</p>
          ))}
          <p>
            Official prices checked{' '}
            <time dateTime="2026-12-30">30 December 2026</time>:{' '}
            <a href={OFFICIAL_ANCHORS[slug].sourceHref}>
              {OFFICIAL_ANCHORS[slug].sourceLabel}
            </a>
            . Vendor prices and eligibility rules change; recheck before
            deciding. Store listings are dated seller quotes — confirm duration,
            access and warranty on WhatsApp before paying.
          </p>
        </section>
      )}
      {slug === 'elevenlabs' && page === 1 && (
        <section
          className="page-intro"
          aria-labelledby="elevenlabs-credit-checklist"
        >
          <h2 id="elevenlabs-credit-checklist">
            Compare ElevenLabs credits before choosing
          </h2>
          <p>
            Credits are not a fixed number of audio minutes. ElevenLabs says
            consumption varies by plan, model, product and whether you use its
            website or API. For a voiceover budget, note your intended model,
            script length and displayed credit estimate before comparing totals.
          </p>
          <ul>
            <li>
              Check the exact credit quantity and unit. A short label is not
              enough to establish the balance you will receive.
            </li>
            <li>
              Separate subscription quota from prepaid credits. ElevenLabs
              documents monthly resets for self-serve subscription credits;
              rollover has conditions, and cancellation or downgrade affects it.
              Ask which credit type and expiry apply to the selected offer.
            </li>
            <li>
              Match the plan and product to your task, not just the duration.
              Vendor documentation does not verify any listed offer. Confirm
              unresolved details using the{' '}
              <Link href="/how-to-order/">ordering checklist</Link>.
            </li>
          </ul>
          <p>
            Source checked <time dateTime="2026-10-27">27 October 2026</time>:{' '}
            <a href="https://elevenlabs.io/docs/overview/administration/billing">
              ElevenLabs billing documentation
            </a>
            . Vendor rules can change; recheck before deciding.
          </p>
        </section>
      )}
      {slug === 'netflix' && page === 1 && (
        <section className="page-intro" aria-labelledby="netflix-vendor-price">
          <h2 id="netflix-vendor-price">
            What Netflix itself charges in Pakistan
          </h2>
          <p>
            Netflix&apos;s own signup page for Pakistan states that plans range
            from <strong>Rs 250 to Rs 1,100 per month</strong>, and that
            membership starts at Rs 250. That is the vendor&apos;s price for its
            own plans, in Pakistani rupees, before any local reseller is
            involved.
          </p>
          <p>
            The listings below are not that price. Each one is a seller quote
            for access resold in Pakistan, and it can land above or below the
            vendor&apos;s own tiers for four reasons:
          </p>
          <ul>
            <li>
              <strong>Who owns the account.</strong> A private profile on a
              seller&apos;s membership is a different thing from your own
              Netflix membership. Ask which one you are buying before paying.
            </li>
            <li>
              <strong>The duration sold.</strong> Netflix sells monthly
              membership. A 3-month or 6-month listing is the seller&apos;s own
              package over that period, not a Netflix plan sold at that length.
            </li>
            <li>
              <strong>Quality and screens.</strong> HD and 4K, and the number of
              simultaneous screens, are set by the vendor tier. A &quot;4K
              Premium&quot; slot label is the seller&apos;s description; confirm
              what the tier actually allows.
            </li>
            <li>
              <strong>Seller warranty.</strong> A replacement promise is the
              seller&apos;s term, not Netflix&apos;s. Get the coverage period
              and what it covers in writing.
            </li>
          </ul>
          <p>
            If you want Netflix&apos;s own membership at the vendor price, buy
            it from Netflix. If you are comparing the listings here, confirm the
            four points above and read the{' '}
            <Link href="/how-to-order/">ordering checklist</Link> first.
          </p>
          <p>
            Source checked <time dateTime="2026-11-10">10 November 2026</time>:{' '}
            <a href="https://www.netflix.com/pk/">Netflix Pakistan</a>. Vendor
            prices and plan tiers change; recheck before deciding.
          </p>
        </section>
      )}
      {slug === 'api' && page === 1 && (
        <section className="page-intro" aria-labelledby="api-credit-guide">
          <h2 id="api-credit-guide">Compare API providers, units and expiry</h2>
          <p>
            An app subscription, a provider API balance and a gateway allowance
            are different things. Before comparing these listings, identify the
            provider or gateway, the billing account and the exact model
            endpoint. A familiar model name alone does not establish who
            supplies access.
          </p>
          <ul>
            <li>
              <strong>Check what the unit means.</strong> Labels such as
              &quot;10M Credit&quot; and &quot;15M Token&quot; are not directly
              comparable without a documented conversion and usage rules. Ask
              whether input, output and cached usage draw from the same balance,
              and which model and rate limits apply.
            </li>
            <li>
              <strong>Separate duration from balance expiry.</strong> A listed
              access period does not establish when credits reset or expire.
              Confirm the balance type, expiry, rollover and what happens when
              the allowance runs out before deciding.
            </li>
            <li>
              <strong>Check provider-specific exceptions.</strong> Claude
              documents API credits for eligible Max and Team plans after
              linking a Console organization; Pro is not eligible. Those
              included credits expire each billing cycle, or monthly for annual
              plans, without rollover. This does not establish eligibility for
              any local offer.
            </li>
            <li>
              <strong>Match credits to the correct service.</strong> Google
              documents separate Gemini API Prepay and Postpay billing. Its
              purchased Prepay credits expire after 12 months and apply to
              Gemini API usage, not other Google Cloud services. Do not treat
              that provider rule as the expiry of a listed gateway allowance.
            </li>
          </ul>
          <p>
            Vendor documentation does not verify any listed offer. Request the
            exact product ID, unit definition, provider or gateway and written
            limits using the{' '}
            <Link href="/how-to-order/">ordering checklist</Link>. Never send
            API keys or account credentials in an enquiry.
          </p>
          <p>
            Sources checked <time dateTime="2026-10-28">28 October 2026</time>:{' '}
            <a href="https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers">
              Claude API credit eligibility
            </a>{' '}
            and{' '}
            <a href="https://ai.google.dev/gemini-api/docs/billing">
              Gemini API billing documentation
            </a>
            . Provider rules can change; recheck before deciding.
          </p>
        </section>
      )}
      {page === 1 &&
        (() => {
          const heroIds = new Set(HEROES_BY_COLLECTION[slug] ?? []);
          const heroPlans = plans.filter((plan) => heroIds.has(plan.id));
          if (!heroPlans.length) return null;
          return (
            <section className="page-intro" aria-labelledby="hero-plans">
              <h2 id="hero-plans">Most buyable {c.brand} plans</h2>
              <p>
                The standard {c.brand} options most buyers compare first, with
                exact duration, warranty and dated seller quote. Every other
                variant stays in the full list below.
              </p>
              <ul>
                {heroPlans.map((plan) => (
                  <li key={plan.id}>
                    <Link
                      href={`/tool/${plan.slug}/`}
                      prefetch={false}
                      rel={productLinkRel(plan)}
                    >
                      {plan.name}
                    </Link>{' '}
                    — {money(plan.price)} · {plan.duration} · {plan.warranty} ·
                    quote dated {plan.date}
                  </li>
                ))}
              </ul>
            </section>
          );
        })()}
      <Catalog collection={slug} initialPage={page} />
      <PlanComparison plans={pagePlans} brand={c.brand} page={page} />
      {page === 1 && <CollectionGuide slug={slug} plans={plans} />}
      {page === 1 && FREE_TOOL_PAIRINGS[slug] && (
        <section className="page-intro" aria-labelledby={`${slug}-free-tools`}>
          <h2 id={`${slug}-free-tools`}>Free tools that pair with {c.brand}</h2>
          <p>
            Browser tools that run on your device, no sign-up — useful alongside
            a {c.brand} plan before you pay for anything.
          </p>
          <ul>
            {FREE_TOOL_PAIRINGS[slug].map((tool) => (
              <li key={tool.href}>
                <Link href={tool.href} prefetch={false}>
                  {tool.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {page === 1 && (
        <RelatedCollections
          slug={slug}
          brand={c.brand}
          items={relatedCollections(collections, slug)}
        />
      )}
      {page === 1 && article && (
        <aside className="blog-collection-link">
          <p className="store-eyebrow">A PRACTICAL PRODUCT GUIDE</p>
          <h2>
            <Link href={`/blog/${article.slug}/`} prefetch={false}>
              {article.title}
            </Link>
          </h2>
          <p>{article.description}</p>
          <Link
            className="text-link"
            href={`/blog/${article.slug}/`}
            prefetch={false}
          >
            Read: {article.title} →
          </Link>
          {otherArticles.length > 0 && (
            <div className="blog-collection-more">
              <p className="store-eyebrow">More on {c.brand}</p>
              <ul>
                {otherArticles.map((post) => (
                  <li key={post.slug}>
                    <Link href={`/blog/${post.slug}/`} prefetch={false}>
                      {post.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      )}
      <CollectionSchema
        name={`${c.title}${page > 1 ? ` — Page ${page}` : ''}`}
        description={`Compare exact ${c.brand} offer variants and terms.`}
        path={pagePath(`/plans/${slug}/`, page)}
        dateModified={quoteDates.at(-1)}
        items={pagePlans.map((p) => ({
          name: `${p.name} — ${p.duration}`,
          path: productHref(p),
        }))}
      />
      {/*
        A separate, flat SoftwareApplication node rather than one nested inside
        the CollectionPage. It states what the collection is about — the
        software the listed plans give access to — and carries nothing it cannot
        back up: no rating, no price, no vendor affiliation.
      */}
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          '@id': `${origin}${pagePath(`/plans/${slug}/`, page)}#software`,
          name: c.title,
          applicationCategory: c.isApi
            ? 'DeveloperApplication'
            : 'BusinessApplication',
          operatingSystem: 'Any (web browser)',
          url: `${origin}${pagePath(`/plans/${slug}/`, page)}`,
          isPartOf: { '@id': `${origin}/#website` },
        }}
      />
    </div>
  );
}
