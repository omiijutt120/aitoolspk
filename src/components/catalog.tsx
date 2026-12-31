import { products } from '@/lib/catalog';
import { CatalogBrowser } from './catalog-browser';
import { orderCatalog } from '@/lib/catalog-order';
import { collectionProducts, groupCollections } from '@/lib/collections';
import { PAGE_SIZE } from '@/lib/pagination';
import {
  ABSURD_DURATION_LABEL,
  isAbsurdDuration,
} from '@/lib/catalog-units.mjs';
export function Catalog({
  category,
  continuous = false,
  collection,
  initialPage = 1,
}: {
  category?: string;
  continuous?: boolean;
  collection?: string;
  initialPage?: number;
}) {
  const eligible = collection
    ? collectionProducts(products, collection)
    : products;
  const subset = orderCatalog(
    eligible.filter((p) => !category || p.category === category)
  );
  const unique = (key: 'brand' | 'duration' | 'warranty' | 'access') =>
    [...new Set(subset.map((p) => p[key]))].sort();
  return (
    <CatalogBrowser
      initial={
        continuous
          ? subset.slice(0, 32)
          : subset.slice((initialPage - 1) * PAGE_SIZE, initialPage * PAGE_SIZE)
      }
      initialPage={initialPage}
      initialCollections={groupCollections(subset)}
      singleCategoryCollections={Object.fromEntries(
        groupCollections(eligible)
          .filter((group) => group.categories.length === 1)
          .map((group) => [group.slug, group.categories[0]])
      )}
      collection={collection}
      continuous={continuous}
      category={category}
      total={subset.length}
      options={{
        brands: unique('brand'),
        // Absurd supplier terms (>10 years) and their honest label are
        // not filter facets.
        durations: unique('duration').filter(
          (d) => !isAbsurdDuration(d) && d !== ABSURD_DURATION_LABEL
        ),
        warranties: unique('warranty'),
        accesses: unique('access'),
      }}
    />
  );
}
