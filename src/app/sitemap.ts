import type { MetadataRoute } from 'next';
import { origin } from '@/lib/seo';
import { categoriesWithProducts } from '@/lib/categories';
import { products } from '@/lib/catalog';
import { collectionSlug, groupCollections } from '@/lib/collections';
import { guides } from '@/lib/guides';
import { productPublication } from '@/lib/seo-editorial';
import { collectionGuides } from '@/lib/collection-guides';
import collectionModified from '../../data/seo/collection-modified.json';
import { blogDirectoryPaths, blogPosts, blogReviewed } from '@/lib/blog';
import { freeTools } from '@/lib/free-tools';
import { latest, modified } from '@/lib/content-freshness';
import { isIndexableCollection } from '@/lib/indexable-allowlist.mjs';
import editorial from '../../data/seo/editorial.json';

export const dynamic = 'force-static';

/**
 * Each static route names the files that render it, so `lastmod` follows the
 * real edit history. Previously these routes either carried a hand-written
 * date or none at all, which let the sitemap claim freshness that the page did
 * not have — and left eight URLs without a `lastmod` entirely.
 */
const staticRoutes: { path: string; sources: string[] }[] = [
  { path: '', sources: ['src/app/page.tsx'] },
  { path: '/tools', sources: ['src/app/tools/page.tsx', 'data/catalog.json'] },
  {
    path: '/categories',
    sources: [
      'src/app/categories/page.tsx',
      'src/lib/categories.ts',
      'data/catalog.json',
    ],
  },
  { path: '/how-to-order', sources: ['src/app/how-to-order/page.tsx'] },
  { path: '/faq', sources: ['src/app/faq/page.tsx'] },
  { path: '/contact', sources: ['src/app/contact/page.tsx'] },
  { path: '/terms', sources: ['src/app/terms/page.tsx'] },
  { path: '/refund-policy', sources: ['src/app/refund-policy/page.tsx'] },
  { path: '/privacy-policy', sources: ['src/app/privacy-policy/page.tsx'] },
  { path: '/guides', sources: ['src/app/guides/page.tsx', 'src/lib/guides.ts'] },
  {
    path: '/price-index',
    sources: [
      'src/app/price-index/page.tsx',
      'src/lib/price-index.ts',
      'data/catalog.json',
    ],
  },
  { path: '/about', sources: ['src/app/about/page.tsx'] },
  {
    path: '/editorial-policy',
    sources: ['src/app/editorial-policy/page.tsx'],
  },
  {
    path: '/author/muhammad-umar',
    sources: ['src/app/author/[slug]/page.tsx', 'src/lib/author.ts'],
  },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    // Later listing pages are noindex, follow (see pageRobots), so they do
    // not belong in the sitemap either — only /blog/ itself is listed here.
    ...blogDirectoryPaths()
      .filter((path) => !/\/page\/\d+\/$/.test(path))
      .map((path) => ({
        url: `${origin}${path}`,
        lastModified: latest(
          blogReviewed,
          modified('data/blog/posts.json', 'src/lib/blog.ts')
        ),
      })),
    ...blogPosts.map((post) => ({
      url: `${origin}/blog/${post.slug}/`,
      lastModified: latest(post.checked, modified('data/blog/posts.json')),
    })),
    // Restored free tools at their original /tools/<slug>/ URLs. lastmod is
    // the restoration date or the tool source's commit date, whichever is
    // later — honest, not backdated to when the old pages first ranked.
    ...freeTools.map((tool) => ({
      url: `${origin}/tools/${tool.slug}/`,
      lastModified: latest(
        tool.restored,
        modified(
          'src/lib/free-tools.ts',
          'src/app/tools/[slug]/page.tsx',
          'src/components/free-tool.tsx',
          'src/components/free-tool-image.tsx'
        )
      ),
    })),
    ...staticRoutes.map(({ path, sources }) => ({
      url: `${origin}${path}/`,
      lastModified: modified(...sources),
    })),
    ...categoriesWithProducts(products).map((c) => ({
      url: `${origin}/category/${c.slug}/`,
      lastModified: latest(
        '2026-10-24',
        modified('src/lib/categories.ts', 'data/catalog.json')
      ),
    })),
    ...guides.map((g) => ({
      url: `${origin}/guides/${g.slug}/`,
      lastModified: latest(g.checked, modified('src/lib/guides.ts')),
    })),
    // Shrink round 2 (2026-12-30): only curated INDEXABLE_COLLECTIONS
    // are in the sitemap; other collections are noindex (see plans
    // page) and stay out until curated in. Collections with no
    // approved product stay out until a product clears review.
    ...groupCollections(products)
      .filter((c) => c.approvedCount > 0 && isIndexableCollection(c.slug))
      .map((c) => {
      return {
        url: `${origin}/plans/${c.slug}/`,
        lastModified: latest(
          '2026-10-24',
          collectionGuides[c.slug]?.checked,
          (collectionModified as Record<string, string>)[c.slug],
          // Newest seller quote in the collection: the page's prices are
          // its content, so its lastmod follows the quote, not a bulk
          // catalog commit that touched every collection at once.
          products
            .filter((p) => collectionSlug(p) === c.slug)
            .reduce((newest, p) => (p.date > newest ? p.date : newest), '')
        ),
      };
    }),
    ...products
      .filter((p) => productPublication(p).sitemapEligible)
      .map((p) => ({
        url: `${origin}/tool/${p.slug}/`,
        // Honest per-page lastmod (2026-12-27 shrink): the quote date and
        // editorial review date are when this page's facts last changed.
        // The old source-commit date stamped 846/905 URLs with one bulk
        // date, which teaches Google to ignore lastmod entirely.
        lastModified: latest(
          p.date,
          (editorial as Record<string, { reviewedAt?: string }>)[p.id]
            ?.reviewedAt
        ),
      })),
  ];
}

