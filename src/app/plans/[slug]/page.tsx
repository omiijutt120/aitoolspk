import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Braces } from 'lucide-react';
import { Catalog } from '@/components/catalog';
import { products } from '@/lib/catalog';
import { categoryName } from '@/lib/categories';
import {
  collectionProducts,
  groupCollections,
  relatedCollections,
  type BandSummary,
} from '@/lib/collections';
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

const collections = groupCollections(products);
export const dynamicParams = false;
export function generateStaticParams() {
  return collections.map((c) => ({ slug: c.slug }));
}
// Per-collection snippet overrides (2026-11-30 SEO pack). Titles are base
// titles; the layout appends " | AiToolsPk". Figures use the approved-row
// basis the collection headline uses (pending rows excluded); the intro
// regression test keeps them in step with data/catalog.json.
const collectionSeoOverrides: Record<
  string,
  { title: string; description: string; intro: string }
> = {
  chatgpt: {
    title: 'ChatGPT Price in Pakistan: PKR 112–96,936',
    description:
      'ChatGPT price in Pakistan: PKR 112–96,936, typical PKR 4,396. Pay via Easypaisa/JazzCash, no card needed — confirm plan before paying.',
    intro:
      'Approved ChatGPT quotes in Pakistan start at PKR 112 across 50 approved plans — typically PKR 4,396 — and the dearest is PKR 96,936 for ChatGPT Pro $500 (1 month). Two further listed offers are still pending verification, including a PKR 29 Gmail-account listing with no stated term, so they are excluded from these figures. Every figure is a seller quote dated 19 October – 4 December 2026 — confirm duration, access and warranty on WhatsApp before paying.',
  },
  netflix: {
    title: 'Netflix Packages Price in Pakistan: From PKR 400',
    description:
      'Netflix price in Pakistan from PKR 400/month (typical PKR 895). Pay via Easypaisa/JazzCash, no card needed — confirm before paying.',
    intro:
      "Netflix's own Pakistan plans start at Rs 250/month (Rs 250–Rs 1,100). Approved reseller quotes listed here start at PKR 400 for 1 month — typically PKR 895, up to PKR 4,676 for 6 months — because most are shared slots, not your own membership. Every figure is a seller quote dated 4 December 2026 — confirm access, duration and warranty on WhatsApp before paying.",
  },
  canva: {
    title: 'Canva Pro Price in Pakistan: 1 Month from PKR 72',
    description:
      'Canva Pro price in Pakistan: 1 month from PKR 72, typical PKR 675. Pay via Easypaisa/JazzCash, no card needed — confirm before paying.',
    intro:
      'Approved Canva quotes in Pakistan start at PKR 14 across 13 approved plans — typically PKR 675 — but the PKR 14 listing is a 3-year edu slot; the cheapest real 1-month plan is PKR 72, and the dearest is PKR 20,928 for a 50-slot admin plan (12 months). Every figure is a seller quote dated 4 December 2026 — confirm duration, access and warranty on WhatsApp before paying.',
  },
  gemini: {
    title: 'Gemini Price in Pakistan: From PKR 419',
    description:
      'Gemini price in Pakistan: PKR 419–151,234, typical PKR 35,578. Pay via Easypaisa/JazzCash, no card needed — confirm before paying.',
    intro:
      'Approved Gemini quotes in Pakistan start at PKR 419 across 38 approved plans — typically PKR 35,578 — with the cheapest 1-month plan at PKR 419 and the dearest at PKR 151,234 for a 6-month Veo/Ultra bundle. The wide range is different products, not one plan at different prices. Two further listed offers are still pending verification, so they are excluded from these figures. Every figure is a seller quote dated 24 October – 4 December 2026 — confirm duration, access and warranty on WhatsApp before paying.',
  },
  tradingview: {
    title: 'TradingView Price in Pakistan: From PKR 690',
    description:
      'TradingView price in Pakistan from PKR 690. Pay via Easypaisa/JazzCash, no card needed — confirm plan before paying.',
    intro:
      'Approved TradingView quotes in Pakistan start at PKR 690 across 2 approved plans — a 14-day Ultimate listing at PKR 690 and a 30-day Premium listing at PKR 827. Every figure is a seller quote dated 4 December 2026 — confirm duration, access and warranty on WhatsApp before paying.',
  },
};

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
  const override = page === 1 ? collectionSeoOverrides[slug] : undefined;
  if (override) {
    return metadata(
      override.title,
      override.description,
      pagePath(`/plans/${slug}/`, page),
      `/og/collections/${slug}.png`
    );
  }
  const name = collection.isApi ? 'API' : collection.brand;
  // The entertainment collections carry the only query cluster with real
  // Pakistani demand in the export (Netflix: 378 impressions across 62
  // queries), and those queries are "netflix plans", "netflix packages" and
  // "netflix subscription" — not "netflix price". The title names plans as
  // well as prices for that category only; every other collection keeps the
  // price-led form that matches its queries.
  const entertainment = collection.categories.includes('entertainment');
  // Buy-intent phrasing that still fits beside the 13-character " | AiToolsPk"
  // suffix, so the rendered title stays inside the 65-character limit.
  const withCount = entertainment
    ? `${name} plans and prices in Pakistan 2026`
    : `${name} price in Pakistan 2026: ${collection.count} ${
        collection.count === 1 ? 'plan' : 'plans'
      }`;
  const base =
    page > 1
      ? `${name} prices in Pakistan — page ${page}`
      : withCount.length <= 52
        ? withCount
        : `${name} price in Pakistan 2026`.length <= 52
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
    monthBand && (paired || !yearBand) ? describeBand('1 month', monthBand) : null;
  const yearFull =
    yearBand && paired ? describeBand('1 year', yearBand) : null;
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
    robots: pageRobots(page),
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
            : (collectionSeoOverrides[slug]?.intro ??
              `All ${c.brand} subscriptions and variants, together. Compare the exact duration, access and warranty before choosing your plan.`)}
        </p>
        {page === 1 && (
          <CollectionCostAnswer
            collection={c}
            latestQuote={quoteDates.at(-1)!}
          />
        )}
        <p className="collection-price-context">
          Listed range:{' '}
          <strong>
            {money(c.minPrice)}–{money(c.maxPrice)}
          </strong>{' '}
          across different packages; these are seller quotes, not vendor list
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
        <section
          className="page-intro"
          aria-labelledby={`${slug}-how-to-pay`}
        >
          <h2 id={`${slug}-how-to-pay`}>
            How to pay for {c.brand} in Pakistan
          </h2>
          <p>
            {slug === 'chatgpt'
              ? 'Official ChatGPT billing needs a card or app-store payment. '
              : ''}
            Through AiToolsPk you confirm the exact plan on WhatsApp and pay
            in PKR via Easypaisa or JazzCash — no international card needed.
            International clients can pay via Binance. Prices above are dated
            seller quotes, not live stock — confirm duration, access and
            warranty for your product ID before paying.
          </p>
          <p>
            Payment Easypaisa/JazzCash se ho sakti hai — pehle WhatsApp par
            exact plan aur final price confirm karein, phir payment karein.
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
      <Catalog collection={slug} initialPage={page} />
      <PlanComparison plans={pagePlans} brand={c.brand} page={page} />
      {page === 1 && <CollectionGuide slug={slug} plans={plans} />}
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
            Read the article →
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
          path: `/tool/${p.slug}/`,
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
