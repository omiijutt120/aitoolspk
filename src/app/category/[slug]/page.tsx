import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { CategoryGuidance } from '@/components/category-guidance';
import { categories, categoriesWithProducts } from '@/lib/categories';
import { Catalog } from '@/components/catalog';
import { metadata } from '@/lib/seo';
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
import { collectionHref } from '@/lib/product-link';
import { HEROES_BY_COLLECTION } from '@/lib/indexable-allowlist.mjs';
import { money } from '@/lib/commerce.mjs';
export const dynamicParams = false;
export function generateStaticParams() {
  return categoriesWithProducts(products).map((c) => ({ slug: c.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; page?: string }>;
}) {
  const { slug, page: value } = await params;
  const page = pageNumber(value);
  const c = categories.find((c) => c.slug === slug);
  return c
    ? {
        ...metadata(
          // Page 1 carries the descriptive hub title; later pages use the short
          // form so " - Page 2" cannot push the title past the SERP cut.
          page > 1 ? `${c.name} in Pakistan - Page ${page}` : c.title,
          pageDescription(
            c.description + ' Compare exact plans and PKR prices.',
            page
          ),
          pagePath(`/category/${slug}/`, page),
          `/og/categories/${slug}.png`
        ),
        robots: pageRobots(page),
      }
    : {};
}
export default async function Category({
  params,
}: {
  params: Promise<{ slug: string; page?: string }>;
}) {
  const { slug, page: value } = await params;
  const page = pageNumber(value);
  const c = categories.find((c) => c.slug === slug);
  if (!c) notFound();
  if (
    !Number.isSafeInteger(page) ||
    page >
      pageCount(
        groupCollections(products.filter((p) => p.category === slug)).length
      )
  )
    notFound();
  /*
   * Hub-and-spoke (2026-12-31): the category hub links its indexable
   * collections with descriptive anchors and each collection's indexable
   * hero variant page — the hero /tool/ pages for Autodesk, Grammarly,
   * NordVPN and CapCut sat at one inlink in the before-audit. Collections
   * link back here from their related-categories nav.
   */
  const hubCollections = groupCollections(
    products.filter((p) => p.category === slug)
  )
    .filter((collection) => collectionHref(collection))
    .slice(0, 8);
  return (
    <div className="container">
      <div className="page-intro">
        <Breadcrumbs
          items={[
            { name: 'Home', href: '/' },
            { name: 'Categories', href: '/categories/' },
            { name: c.name, href: `/category/${slug}/` },
            ...(page > 1
              ? [
                  {
                    name: `Page ${page}`,
                    href: pagePath(`/category/${slug}/`, page),
                  },
                ]
              : []),
          ]}
        />
        <p className="eyebrow">FIND YOUR FIT</p>
        <h1>
          {c.h1}
          {page > 1 ? ` Page ${page}.` : ''}
        </h1>
        <p>
          {c.description} Read each offer’s access method, duration and warranty
          before choosing a plan.
        </p>
      </div>
      <Catalog category={slug} initialPage={page} />
      {page === 1 && hubCollections.length > 0 && (
        <section
          className="page-intro"
          aria-labelledby={`${slug}-popular-plans`}
        >
          <h2 id={`${slug}-popular-plans`}>
            Popular {c.name} plans in Pakistan
          </h2>
          <ul>
            {hubCollections.map((collection) => {
              const heroId = HEROES_BY_COLLECTION[collection.slug]?.[0];
              const hero = heroId
                ? products.find((product) => product.id === heroId)
                : undefined;
              return (
                <li key={collection.slug}>
                  <Link href={collectionHref(collection)!} prefetch={false}>
                    {collection.brand} plans in Pakistan
                  </Link>
                  {hero && (
                    <>
                      {' — most buyable: '}
                      <Link href={`/tool/${hero.slug}/`} prefetch={false}>
                        {hero.name} at {money(hero.price)}
                      </Link>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {page === 1 && <CategoryGuidance slug={slug} />}
      <CollectionSchema
        name={`${c.name}${page > 1 ? ` — Page ${page}` : ''}`}
        description={c.description}
        path={pagePath(`/category/${slug}/`, page)}
        items={groupCollections(products.filter((p) => p.category === slug))
          .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
          .filter((item) => collectionHref(item))
          .map((item) => ({ name: item.title, path: collectionHref(item)! }))}
      />
    </div>
  );
}
