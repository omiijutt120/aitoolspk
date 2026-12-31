import { Catalog } from '@/components/catalog';
import { metadata as makeMetadata } from '@/lib/seo';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { products } from '@/lib/catalog';
import { groupCollections } from '@/lib/collections';
import {
  pageCount,
  pageDescription,
  pageNumber,
  pagePath,
  pageRobots,
} from '@/lib/pagination';
import { PAGE_SIZE } from '@/lib/pagination';
import { CollectionSchema } from '@/components/collection-schema';
import { freeTools } from '@/lib/free-tools';
import { collectionHref } from '@/lib/product-link';
import { Breadcrumbs } from '@/components/breadcrumbs';
type Props = { params: Promise<{ page?: string }> };
export async function generateMetadata({ params }: Props) {
  const page = pageNumber((await params).page);
  return {
    ...makeMetadata(
      `AI Tools & Subscriptions in Pakistan${page > 1 ? ` — Page ${page}` : ''}`,
      pageDescription(
        'Search AI tools, compare exact subscriptions and retail PKR prices, and filter by brand, duration, warranty, access and availability.',
        page
      ),
      pagePath('/tools/', page)
    ),
    robots: pageRobots(page),
  };
}
export default async function Tools({ params }: Props) {
  const page = pageNumber((await params).page);
  if (
    !Number.isSafeInteger(page) ||
    page > pageCount(groupCollections(products).length)
  )
    notFound();
  return (
    <div className="container">
      <Breadcrumbs
        items={[
          { name: 'Home', href: '/' },
          { name: 'Tools', href: '/tools/' },
          ...(page > 1
            ? [{ name: `Page ${page}`, href: pagePath('/tools/', page) }]
            : []),
        ]}
      />
      <div className="page-intro">
        <p className="eyebrow">YOUR TOOLKIT, RECONSIDERED</p>
        <h1>One tool. All its plans.{page > 1 ? ` Page ${page}.` : ''}</h1>
        <p>
          Browse by tool, then compare its subscriptions, durations and warranty
          options. All API offers live in one collection. Prefer a price-first
          view? Open the{' '}
          <Link href="/price-index/" prefetch={false}>
            price index
          </Link>{' '}
          to see every tool&apos;s listed starting price on one page.
        </p>
      </div>
      <Catalog initialPage={page} />
      {page === 1 && (
        <section
          aria-labelledby="free-tools-heading"
          style={{ margin: '44px 0 10px' }}
        >
          <p className="eyebrow">
            <span className="eyebrow-line" /> FREE, NO SIGN-UP
          </p>
          <h2 id="free-tools-heading">Free browser tools</h2>
          <p>
            Quick utilities that run entirely on your device — compress or
            resize images, remove a solid background, count words, make a
            WhatsApp link or QR code. Nothing you use here is uploaded.
          </p>
          <div className="free-tool-grid">
            {freeTools.map((tool) => (
              <Link
                key={tool.slug}
                className="free-tool-card"
                href={`/tools/${tool.slug}/`}
              >
                <small>{tool.category}</small>
                <b>{tool.name}</b>
                <span>{tool.description}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      <CollectionSchema
        name={`All tool collections${page > 1 ? ` — Page ${page}` : ''}`}
        description="Compare AI tools and digital subscription collections in Pakistan."
        path={pagePath('/tools/', page)}
        items={groupCollections(products)
          .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
          .filter((item) => collectionHref(item))
          .map((item) => ({ name: item.title, path: collectionHref(item)! }))}
      />
    </div>
  );
}
