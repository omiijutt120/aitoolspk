import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { DurationSelector } from '@/components/duration-selector';
import { products, productBySlug } from '@/lib/catalog';
import { categoryName } from '@/lib/categories';
import {
  BrandLogo,
  StockBadge,
  BuyButton,
  InquiryLink,
  ProductCard,
} from '@/components/product-card';
import { metadata, JsonLd, origin } from '@/lib/seo';
import { author, authorPath } from '@/lib/author';
import { canBuy, money } from '@/lib/commerce.mjs';
import {
  instantDigitalShippingDetails,
  returnPolicyForProduct,
} from '@/lib/merchant-listing.mjs';
import { collectionSlug } from '@/lib/collections';
import inventory from '../../../../data/inventory.json';
import { productPublication } from '@/lib/seo-editorial';
import { productSearchCopy } from '@/lib/seo-publication.mjs';
import { productSpecificFaqs } from '@/lib/product-keywords-faq';
import { productLinkRel } from '@/lib/product-link';
import { isHeroProduct } from '@/lib/indexable-allowlist.mjs';
import { differentiationFor } from '@/lib/product-differentiation';
export const dynamicParams = false;
export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = productBySlug(slug);
  if (!p) return {};
  const copy = productSearchCopy(p, products);
  const publication = productPublication(p);
  return {
    ...metadata(
      copy.title,
      copy.description,
      `/tool/${slug}/`,
      `/og/collections/${collectionSlug(p)}.png`
    ),
    robots: publication.indexable
      ? { index: true, follow: true }
      : { index: false, follow: true },
  };
}
export default async function ProductDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = productBySlug(slug);
  if (!p) notFound();
  const publication = productPublication(p);
  // H1 carries the twin-differentiating fact (duration, else price) when
  // another listing shares this supplier name; otherwise the plain name.
  const copy = productSearchCopy(p, products);
  const stockCheck = (
    inventory as Record<string, { stock: string; checkedAt: string }>
  )[p.id];
  /*
   * Rotate sibling/related selection deterministically by slug hash
   * (master mission 2026-12-23). Taking the first rows in catalog order
   * concentrated hundreds of inbound links on the first-listed products
   * while the median indexable product had only two linking pages.
   * Indexable (approved) siblings are preferred so link equity goes to
   * pages that can rank; pending rows fill only when approved ones run out.
   */
  const rotate = <T,>(items: T[], seed: string, limit: number): T[] => {
    if (items.length <= limit) return items;
    let hash = 0;
    for (let i = 0; i < seed.length; i++)
      hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    const start = hash % items.length;
    return Array.from(
      { length: limit },
      (_, i) => items[(start + i) % items.length]
    );
  };
  /*
   * Indexable-set shrink (2026-12-27): recommendation blocks link only
   * hero variants — the pages Google is asked to index. Non-hero and
   * held variants stay reachable from collection plan tables (buyer
   * path), but related blocks no longer spend crawl equity on them.
   * Related also stays in a sane price band so a PKR 2,643 ChatGPT page
   * never recommends a PKR 96k Veo card.
   */
  const variants = rotate(
    products.filter(
      (v) => v.brandSlug === p.brandSlug && v.id !== p.id && isHeroProduct(v)
    ),
    p.slug,
    6
  );
  const related = rotate(
    products.filter(
      (v) =>
        v.category === p.category &&
        v.brandSlug !== p.brandSlug &&
        isHeroProduct(v) &&
        v.price >= p.price / 4 &&
        v.price <= p.price * 4
    ),
    `${p.slug}:related`,
    4
  );
  const durationVariants = p.variantGroup
    ? products
        .filter((v) => v.variantGroup === p.variantGroup)
        .sort((a, b) => (a.durationMonths || 0) - (b.durationMonths || 0))
    : [];
  // Per-product keyword + FAQ depth (2026-12-07). Data exists for every
  // product, but FAQs render ONLY for indexable products: pending/noindex
  // products keep no FAQ section and no FAQPage JSON-LD.
  // T-03 differentiation batch: same-name groups with an override render a
  // distinct intro, sibling comparison and pruned product-specific FAQs
  // instead of the 70-question template block. FAQPage JSON-LD below uses
  // visibleFaqs, so schema always matches what is visible on the page.
  const differentiation = publication.indexable
    ? differentiationFor(p.id)
    : null;
  const groupSiblings = differentiation
    ? products
        .filter((v) => differentiation.groupIds.includes(v.id))
        .sort((a, b) => a.price - b.price)
    : [];
  // SEO reset (2026-12-22): product-specific fact FAQs replace the
  // 70-question templated quota block on every indexable product.
  const faqs = differentiation
    ? differentiation.faqs
    : publication.indexable
      ? productSpecificFaqs(p)
      : [];
  const visibleFaqs = faqs;
  return (
    <>
      <div className="container">
        <div className="page-intro">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <Link href="/tools/">Tools</Link>
            <span>/</span>
            <Link href={`/category/${p.category}/`}>
              {categoryName(p.category)}
            </Link>
            <span>/</span>
            <Link href={`/plans/${collectionSlug(p)}/`} prefetch={false}>
              {collectionSlug(p) === 'api' ? 'API plans' : `${p.brand} plans`}
            </Link>
          </nav>
        </div>
        <div
          className={`detail-layout${p.sellerWarranty ? ' premium-detail-layout' : ''}`}
        >
          <div>
            <div className="detail-art">
              <BrandLogo product={p} large />
              <span>
                {p.brand} · {categoryName(p.category)}
              </span>
            </div>
            <div className="detail-info">
              <h2>About this offer</h2>
              <p>
                {differentiation
                  ? differentiation.intro
                  : `${p.name} in Pakistan is listed at ${money(p.price)} for ${p.duration} (${p.warranty}), seller quote dated ${p.date}. ${p.access} Confirm the exact plan on WhatsApp, then pay via Easypaisa or JazzCash — no international card needed.`}
              </p>
              {!differentiation && (
                  <p>
                    {p.description.replace('Access: Access is', 'Access is')}
                  </p>
                )}
              {differentiation && groupSiblings.length > 1 && (
                <>
                  <h2>Compare the {groupSiblings.length} listings in this group</h2>
                  <p>
                    Every listing below is the same 1-month ChatGPT Pro $500
                    offer name; what differs is the warranty length and the
                    price. Where two listings share a warranty tier at
                    different prices, the catalog states no access difference
                    — ask the seller on WhatsApp what the premium buys before
                    paying.
                  </p>
                  <ul>
                    {groupSiblings.map((v) => (
                      <li key={v.id}>
                        {v.id === p.id ? (
                          <strong>
                            This listing — {v.warranty}, {money(v.price)}
                          </strong>
                        ) : (
                          <Link className="underline" href={`/tool/${v.slug}/`}>
                            {v.warranty} — {money(v.price)}
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {!!p.features?.length && (
                <>
                  <h2>Included features</h2>
                  <ul>
                    {p.features.map((feature) => (
                      <li key={feature}>{feature}</li>
                    ))}
                  </ul>
                </>
              )}
              {!!p.exclusions?.length && (
                <>
                  <h2>Package exclusions</h2>
                  <ul>
                    {p.exclusions.map((exclusion) => (
                      <li key={exclusion}>{exclusion}</li>
                    ))}
                  </ul>
                </>
              )}
              {p.fairUsage && (
                <>
                  <h2>Fair usage & package limits</h2>
                  <p>{p.fairUsage}</p>
                  <p>
                    <Link className="underline" href="/terms/#fair-usage">
                      Read the fair usage policy
                    </Link>
                    .
                  </p>
                </>
              )}
              {p.notes?.map((note) => (
                <p key={note}>{note}</p>
              ))}
              <h2>Before you decide</h2>
              <ul>
                <li>
                  AiToolsPk is independent. No official vendor partnership is
                  claimed.
                </li>
                <li>
                  {p.sellerWarranty
                    ? 'Seller-listed price confirmed '
                    : 'Price snapshot dated '}
                  {p.date}.{' '}
Confirm the current price and availability on WhatsApp before
                  payment.
                </li>
                <li>
                  {stockCheck
                    ? `Stock last confirmed ${stockCheck.checkedAt}. `
                    : 'Current stock needs confirmation. '}
                  Availability is separate from commercial eligibility and must
                  be reconfirmed before payment.
                </li>
                <li>
                  {p.sellerWarranty && p.approval !== 'approved'
                    ? 'This package and seller warranty were supplied by the seller. Resale eligibility and the delivery method require confirmation before an order can be accepted.'
                    : p.approval === 'approved'
                      ? 'The listed terms apply to this exact offer. Confirm the delivery method in writing.'
                      : 'Resale eligibility, features, delivery method and source warranty claims have not been verified. This entry cannot currently be ordered.'}
                </li>
                <li>
                  Never provide passwords, recovery keys, cookies or two-factor
                  authentication codes. Use an approved license or invitation
                  method.
                </li>
                <li>{p.renewal}</li>
              </ul>
              <h2>Warranty & refunds</h2>
              {p.sellerWarranty ? (
                <>
                  <p>
                    Your subscription includes Ai Tools PK&apos;s
                    seller-provided warranty covering the purchased subscription
                    duration, subject to the published warranty terms and fair
                    usage policy. Within that warranty period, a refund also
                    applies if the agreed access stops working and cannot be
                    restored.
                  </p>
                  <p>
                    This warranty is provided by AiToolsPk, independently of
                    the original software company. Read the{' '}
                    <Link className="underline" href="/terms/#seller-warranty">
                      seller warranty terms
                    </Link>
                    ,{' '}
                    <Link className="underline" href="/terms/#fair-usage">
                      fair usage policy
                    </Link>{' '}
                    and{' '}
                    <Link className="underline" href="/refund-policy/">
                      refund policy
                    </Link>{' '}
                    before payment. Confirm the agreed dates and package in
                    WhatsApp.
                  </p>
                </>
              ) : (
                <p>
                  {p.warranty}.{' '}
                  {/no warranty/i.test(p.warranty)
                    ? 'This variant carries neither warranty nor refund cover.'
                    : /confirm/i.test(p.warranty)
                      ? 'The warranty period is confirmed in writing on WhatsApp before you pay; warranty and refund then both apply within that confirmed period.'
                      : 'Within this given warranty period, both warranty support and a refund apply if the agreed access stops working and cannot be restored.'}{' '}
                  Read the{' '}
                  <Link className="underline" href="/refund-policy/">
                    refund policy
                  </Link>
                  .
                </p>
              )}
              <h2>How to pay</h2>
              <p>
                For accepted orders, payment in Pakistan is via Easypaisa or
                JazzCash — no international card needed. International
                clients can pay via Binance. Confirm the exact plan, price
                and availability on WhatsApp before paying, then share the
                payment proof in the chat.
              </p>
              <h2>How delivery works</h2>
              <p>
                {p.stock === 'out-of-stock'
                  ? 'This plan is currently out of stock, so it cannot be ordered right now and carries no instant-delivery claim. Use the Restock enquiry on WhatsApp and we will tell you when it is back.'
                  : p.stock === 'unconfirmed'
                    ? 'Buy Now opens WhatsApp with the exact product and terms. Stock is confirmed first; once stock and your payment are both confirmed, delivery is instant in the same conversation.'
                    : 'Instant Delivery: this plan is in stock. Buy Now opens WhatsApp with the exact product and terms, and once your payment is confirmed, access is delivered right away in the same conversation.'}
              </p>
              <h2>Compare before enquiring</h2>
              <p>
                <Link
                  className="underline"
                  href="/guides/choosing-ai-subscriptions-pakistan/"
                  prefetch={false}
                >
                  Choose a subscription for your workload
                </Link>{' '}
                or read how{' '}
                <Link
                  className="underline"
                  href="/guides/understanding-credits-and-plan-duration/"
                  prefetch={false}
                >
                  credits, usage limits and duration differ
                </Link>
                . Keep this product ID with your enquiry so the seller can
                confirm the exact variant.
              </p>
            </div>
          </div>
          <div className="detail-purchase-column">
            <div className="detail-summary">
              <p className="eyebrow">
                {p.brand} / {categoryName(p.category)}
              </p>
              <h1>{copy.h1}</h1>
              <p className="guide-byline">
                By{' '}
                <Link href={authorPath} prefetch={false}>
                  {author.name}
                </Link>
                , {author.role.toLowerCase()}.
              </p>
              <StockBadge product={p} />
              {p.sellerWarranty && (
                <span className="seller-warranty-badge detail-warranty-badge">
                  <ShieldCheck size={14} aria-hidden="true" /> Full Duration
                  Warranty
                </span>
              )}
              {p.summary && (
                <p className="detail-product-summary">{p.summary}</p>
              )}
              {durationVariants.length > 1 && (
                <DurationSelector product={p} variants={durationVariants} />
              )}
              <p className="detail-price">{money(p.price)}</p>
              <p className="detail-price-note">
                Indicative retail price · Confirm before payment
              </p>
              {p.referencePrice && (
                <div className="official-price-reference">
                  <a
                    href={p.referencePrice.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Official monthly list price: {p.referencePrice.currency}{' '}
                    {p.referencePrice.amount}/month
                  </a>
                  <p>
                    Vendor-direct reference, checked{' '}
                    {p.referencePrice.checkedAt}. Our supplied package has its
                    own features and terms; packages differ.
                  </p>
                </div>
              )}
              <dl className="detail-specs">
                <div>
                  <dt>Plan duration</dt>
                  <dd>{p.duration}</dd>
                </div>
                <div>
                  <dt>Access type</dt>
                  <dd>{p.access}</dd>
                </div>
                <div>
                  <dt>Warranty</dt>
                  <dd>{p.warranty}</dd>
                </div>
                {p.credits && (
                  <div>
                    <dt>Listed credits / tokens</dt>
                    <dd>
                      {p.credits} {p.approval !== 'approved' && '(unverified)'}
                    </dd>
                  </div>
                )}
                <div>
                  <dt>Review status</dt>
                  <dd>
                    {p.sellerWarranty
                      ? p.approval === 'approved'
                        ? 'Seller-listed package; terms reviewed'
                        : 'Commercial verification pending'
                      : p.approval === 'approved'
                        ? 'Listed — confirm on WhatsApp'
                        : 'Pending verification'}
                  </dd>
                </div>
              </dl>
              <div className="detail-action">
                <BuyButton product={p} />
                <InquiryLink product={p} />
              </div>
              {!canBuy(p) && (
                <p className="catalog-notice mt-4">
                  {p.stock === 'out-of-stock'
                    ? 'This offer is out of stock. Ask about restock; no order can be placed.'
                    : p.approval !== 'approved'
                      ? 'This offer requires resale and fulfilment review. An enquiry does not reserve or purchase this product.'
                      : 'Confirm current price and availability on WhatsApp before ordering.'}
                </p>
              )}
            </div>
            {(
              <div className="detail-info">
                {variants.length > 0 && (
                  <>
                    <h2>Other {p.brand} offers</h2>
                    <p>Each offer has its own ID, duration, price and terms.</p>
                  </>
                )}
                <div className="variant-links">
                  {variants.map((v) => (
                    <Link
                      href={`/tool/${v.slug}/`}
                      prefetch={false}
                      rel={productLinkRel(v)}
                      key={v.id}
                    >
                      <span>{v.name}</span>
                      <strong className="whitespace-nowrap">
                        {money(v.price)}
                      </strong>
                    </Link>
                  ))}
                </div>
                <Link
                  href={`/plans/${collectionSlug(p)}/`}
                  className="text-link"
                >
                  See all {collectionSlug(p) === 'api' ? 'API' : p.brand} plans
                  →
                </Link>
              </div>
            )}
          </div>
        </div>
        {faqs.length > 0 && (
          <section
            className="section border-t border-line"
            aria-label="Frequently asked questions"
          >
            <div className="section-heading">
<h2>Frequently asked questions</h2>
            </div>
            {faqs.map((faq, i) => (
              <details key={faq.q} open={i < 10}>
                <summary>{faq.q}</summary>
                <p>{faq.a}</p>
              </details>
            ))}
          </section>
        )}
        {related.length > 0 && (
          <section className="section border-t border-line">
            <div className="section-heading">
              <h2>Also in {categoryName(p.category)}</h2>
              <Link className="text-link" href={`/category/${p.category}/`}>
                Explore category →
              </Link>
            </div>
            <div className="product-grid">
              {related.map((v) => (
                <ProductCard product={v} key={v.id} />
              ))}
            </div>
          </section>
        )}
      </div>
      <div className="mobile-purchase">
        <span>{money(p.price)}</span>
        <BuyButton product={p} />
      </div>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: origin },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Tools',
              item: `${origin}/tools/`,
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: categoryName(p.category),
              item: `${origin}/category/${p.category}/`,
            },
            {
              '@type': 'ListItem',
              position: 4,
              name:
                collectionSlug(p) === 'api'
                  ? 'API plans'
                  : `${p.brand} plans`,
              item: `${origin}/plans/${collectionSlug(p)}/`,
            },
            {
              '@type': 'ListItem',
              position: 5,
              name: p.name,
              item: `${origin}/tool/${p.slug}/`,
            },
          ],
        }}
      />
      {publication.productSchemaEligible && (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: p.name,
            description: p.description,
            sku: p.id,
            brand: { '@type': 'Brand', name: p.brand },
            additionalProperty: [
              {
                '@type': 'PropertyValue',
                name: 'Subscription duration',
                value: p.duration,
              },
              {
                '@type': 'PropertyValue',
                name: 'Delivery',
                value:
                  p.stock === 'out-of-stock'
                    ? 'Out of stock — not currently orderable'
                    : p.stock === 'unconfirmed'
                      ? 'Stock confirmed on WhatsApp first, then Instant Delivery after payment confirmation'
                      : 'Instant Delivery after payment confirmation on WhatsApp',
              },
              {
                '@type': 'PropertyValue',
                name: 'Warranty and refund',
                value: p.sellerWarranty
                  ? 'Ai Tools PK seller warranty for the purchased subscription duration; refund applies within the same warranty period if access cannot be restored'
                  : /no warranty/i.test(p.warranty)
                    ? 'No warranty — this variant carries neither warranty nor refund cover'
                    : /confirm/i.test(p.warranty)
                      ? 'Warranty period confirmed on WhatsApp before payment; warranty and refund apply within that period'
                      : `${p.warranty} — warranty and refund apply within this given warranty period`,
              },
            ],
            image: p.logo
              ? `${origin}${p.logo}`
              : `${origin}/og/collections/${p.brandSlug}.png`,
            ...(publication.offerSchemaEligible
              ? {
                  offers: {
                    '@type': 'Offer',
                    url: `${origin}/tool/${p.slug}/`,
                    priceCurrency: 'PKR',
                    price: p.price,
                    priceValidUntil: new Date(Date.parse(p.date) + 7 * 86400000)
                      .toISOString()
                      .slice(0, 10),
                    availability: 'https://schema.org/InStock',
                    itemCondition: 'https://schema.org/NewCondition',
                    shippingDetails: instantDigitalShippingDetails,
                    ...(returnPolicyForProduct(
                      p,
                      `${origin}/refund-policy/`
                    )
                      ? {
                          hasMerchantReturnPolicy: returnPolicyForProduct(
                            p,
                            `${origin}/refund-policy/`
                          ),
                        }
                      : {}),
                    seller: {
                      '@type': 'Organization',
                      name: 'Ai Tools PK',
                      url: origin,
                    },
                  },
                }
              : {}),
          }}
        />
      )}
      {publication.indexable && visibleFaqs.length > 0 && (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: visibleFaqs.map((faq) => ({
              '@type': 'Question',
              name: faq.q,
              acceptedAnswer: { '@type': 'Answer', text: faq.a },
            })),
          }}
        />
      )}
    </>
  );
}
