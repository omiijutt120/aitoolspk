import type { MetadataRoute } from 'next';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { origin } from '@/lib/seo';
import { categories } from '@/lib/categories';
import { products } from '@/lib/catalog';
import { groupCollections } from '@/lib/collections';
import { guides } from '@/lib/guides';
import { productPublication } from '@/lib/seo-editorial';
import { collectionGuides } from '@/lib/collection-guides';
import collectionModified from '../../data/seo/collection-modified.json';
import { blogDirectoryPaths, blogPosts, blogReviewed } from '@/lib/blog';
import { freeTools } from '@/lib/free-tools';
import { latest, modified } from '@/lib/content-freshness';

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
  // A product page renders its catalog row, its own FAQ/keywords shard, the
  // editorial decision that makes it indexable, and the shared product
  // template — so its lastmod is the newest commit across exactly those
  // sources. Previously every product claimed the catalog date (2026-12-04)
  // even after the Dec 9 FAQ deploy changed all 717 pages, giving Google no
  // recrawl signal. The shard lookup reads the shard files themselves (not
  // the manifests' id ranges), so a future re-shard cannot silently
  // misattribute a product.
  const faqShard = shardFileByProduct('data/seo/product-faqs');
  const keywordShard = shardFileByProduct('data/seo/product-keywords');
  const productSources = (p: (typeof products)[number]): string[] =>
    [
      'data/catalog.json',
      'data/seo/editorial.json',
      faqShard.get(p.id),
      keywordShard.get(p.id),
      'src/app/tool/[slug]/page.tsx',
      'src/lib/seo-publication.mjs',
      'src/lib/product-keywords-faq.ts',
      'src/lib/author.ts',
    ].filter((source): source is string => Boolean(source));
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
    ...categories.map((c) => ({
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
    // Collections with no approved product are noindex (see plans page),
    // so they stay out of the sitemap until a product clears review.
    ...groupCollections(products)
      .filter((c) => c.approvedCount > 0)
      .map((c) => {
      // A band renders the per-duration answer table and rewrites the
      // description, so only those collections can claim the template's commit
      // date. Collections without a band render the same HTML as before and
      // must not look freshly edited.
      const bandTemplate =
        c.bands.month || c.bands.year
          ? modified(
              'src/app/plans/[slug]/page.tsx',
              'src/components/collection-cost-answer.tsx',
              'src/lib/collections.ts',
              'src/lib/duration-band.ts'
            )
          : undefined;
      return {
        url: `${origin}/plans/${c.slug}/`,
        lastModified: latest(
          '2026-10-24',
          collectionGuides[c.slug]?.checked,
          (collectionModified as Record<string, string>)[c.slug],
          bandTemplate
        ),
      };
    }),
    ...products
      .filter((p) => productPublication(p).sitemapEligible)
      .map((p) => ({
        url: `${origin}/tool/${p.slug}/`,
        lastModified: modified(...productSources(p)),
      })),
  ];
}

/** Which shard file holds a product's keywords/FAQs, keyed by product id. */
function shardFileByProduct(dir: string): Map<string, string> {
  const byProduct = new Map<string, string>();
  for (const file of readdirSync(join(process.cwd(), dir))) {
    if (!file.startsWith('part-') || !file.endsWith('.json')) continue;
    const data = JSON.parse(readFileSync(join(process.cwd(), dir, file), 'utf8')) as {
      products?: Record<string, unknown>;
    };
    for (const id of Object.keys(data.products ?? {}))
      byProduct.set(id, `${dir}/${file}`);
  }
  return byProduct;
}
