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
      {page === 1 && <CategoryGuidance slug={slug} />}
      <CollectionSchema
        name={`${c.name}${page > 1 ? ` — Page ${page}` : ''}`}
        description={c.description}
        path={pagePath(`/category/${slug}/`, page)}
        items={groupCollections(products.filter((p) => p.category === slug))
          .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
          .map((item) => ({ name: item.title, path: `/plans/${item.slug}/` }))}
      />
    </div>
  );
}
