'use client';
import {
  useState,
  useEffect,
  useMemo,
  useSyncExternalStore,
  useRef,
  startTransition,
} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type Fuse from 'fuse.js';
import {
  Search,
  SlidersHorizontal,
  X,
  ArrowUpRight,
  ChevronDown,
  LayoutGrid,
  Info,
  ArrowDown,
} from 'lucide-react';
import type { Product } from '@/lib/types';
import { categories } from '@/lib/categories';
/* Only categories with rows render as filters; empty ones are dead ends. */
import { orderCatalog } from '@/lib/catalog-order';
import {
  cardPrice,
  collectionProducts,
  groupCollections,
  type PlanCollection,
} from '@/lib/collections';
import { ProductCard } from './product-card';
import { CollectionCard } from './collection-card';
import { CategoryIcon } from './icon';
import { emitCatalogEvent } from '@/lib/events';
import { PAGE_SIZE, pageCount, pagePath } from '@/lib/pagination';
import { logoThumbnail } from '@/lib/logo-thumbnail';
import { parseCatalogResponse } from '@/lib/catalog-response';
import { collectionHref } from '@/lib/product-link';

const catalogParameters = new Set([
  'q',
  'category',
  'brand',
  'duration',
  'warranty',
  'access',
  'stock',
  'approval',
  'min',
  'max',
  'sort',
  'focus',
]);

const subscribe = (cb: () => void) => {
  window.addEventListener('popstate', cb);
  window.addEventListener('catalog-query', cb);
  return () => {
    window.removeEventListener('popstate', cb);
    window.removeEventListener('catalog-query', cb);
  };
};
const getSnapshot = () => window.location.search;
const getHashSnapshot = () => window.location.hash;
const getServerSnapshot = () => '';
type SelectProps = {
  label: string;
  param: string;
  values: { value: string; label: string }[];
  params: URLSearchParams;
  update: (key: string, value: string) => void;
};
function Select({ label, param, values, params, update }: SelectProps) {
  return (
    <label className="filter-field">
      <span>{label}</span>
      <select
        aria-label={label}
        value={params.get(param) || ''}
        onChange={(e) => update(param, e.target.value)}
      >
        <option value="">All {label.toLowerCase()}</option>
        {values.map((v) => (
          <option value={v.value} key={v.value}>
            {v.label}
          </option>
        ))}
      </select>
    </label>
  );
}
type CatalogProps = {
  initial: Product[];
  initialCollections: PlanCollection[];
  singleCategoryCollections: Record<string, string>;
  collection?: string;
  category?: string;
  continuous?: boolean;
  options: {
    brands: string[];
    durations: string[];
    warranties: string[];
    accesses: string[];
  };
  total: number;
  initialPage: number;
};

export function CatalogBrowser({
  initial,
  initialCollections,
  singleCategoryCollections,
  collection,
  category,
  continuous = false,
  options,
  total,
  initialPage,
}: CatalogProps) {
  const router = useRouter();
  const navigationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const basePath = collection
    ? `/plans/${collection}/`
    : category
      ? `/category/${category}/`
      : '/tools/';
  useEffect(
    () => () => {
      if (navigationTimer.current) clearTimeout(navigationTimer.current);
    },
    []
  );
  const queryString = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );
  const hash = useSyncExternalStore(
    subscribe,
    getHashSnapshot,
    getServerSnapshot
  );
  const variantDeepLink = initialPage === 1 && hash.startsWith('#variant-');
  const params = useMemo(
    () =>
      new URLSearchParams(
        [...new URLSearchParams(queryString)].filter(
          ([key, value]) => catalogParameters.has(key) && value !== ''
        )
      ),
    [queryString]
  );
  const q = params.get('q') || '';
  const [debounced, setDebounced] = useState(q);
  const [all, setAll] = useState<Product[] | null>(null);
  // Load-more instead of pagination links on page 1 (2026-12-31): page/2/
  // URLs are noindex, so an indexable page must not link to them. Variants
  // beyond the first slice load in place from the same catalog JSON the
  // filters already use; direct /page/N/ URLs keep native pagination.
  const [loadRequested, setLoadRequested] = useState(false);
  // Native static pages already contain their complete visible inventory.
  // Download and re-index the full catalog only for enhanced filtering/search.
  const enhancedRequested =
    continuous ||
    loadRequested ||
    variantDeepLink ||
    [...params.keys()].some((key) => key !== 'focus');
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [loaded, setLoaded] = useState({
    key: '',
    count: continuous ? 32 : PAGE_SIZE,
  });
  const dialog = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const searchFocused = useRef(false);
  const filterTrigger = useRef<HTMLButtonElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(q);
      if (q.trim()) emitCatalogEvent('search');
    }, 180);
    return () => clearTimeout(timer);
  }, [q]);
  useEffect(() => {
    if (!enhancedRequested || all) return;
    const controller = new AbortController();
    let cancelled = false;
    const timeout = setTimeout(() => controller.abort(), 15000);
    fetch('/catalog/index.json', { signal: controller.signal, priority: 'low' })
      .then((r) => {
        if (!r.ok) throw new Error('Catalog unavailable');
        return r.json();
      })
      .then(parseCatalogResponse)
      .then((data) => {
        if (!cancelled)
          startTransition(() => {
            setAll(data);
            setError(false);
          });
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      cancelled = true;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [enhancedRequested, all, attempt]);
  useEffect(() => {
    if (mobileOpen) {
      dialog.current?.showModal();
      document.body.style.overflow = 'hidden';
    } else {
      dialog.current?.close();
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);
  function update(key: string, value: string) {
    if (!['q', 'page'].includes(key)) emitCatalogEvent('filter_apply');
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    if (initialPage > 1) {
      if (navigationTimer.current) clearTimeout(navigationTimer.current);
      if (key === 'q') next.set('focus', 'search');
      navigationTimer.current = setTimeout(
        () => {
          router.replace(
            `${basePath}${next.size ? '?' + next.toString() : ''}`,
            { scroll: false }
          );
        },
        key === 'q' ? 250 : 0
      );
    }
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${next.size ? '?' + next.toString() : ''}${continuous ? '#all-tools' : ''}`
    );
    window.dispatchEvent(new Event('catalog-query'));
  }
  function clear() {
    setError(false);
    if (navigationTimer.current) clearTimeout(navigationTimer.current);
    if (initialPage > 1) {
      router.replace(basePath, { scroll: false });
      return;
    }
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${continuous ? '#all-tools' : ''}`
    );
    window.dispatchEvent(new Event('catalog-query'));
    setSuggestOpen(false);
  }
  const source = useMemo(
    () =>
      all
        ? orderCatalog(
            (collection ? collectionProducts(all, collection) : all).filter(
              (p) =>
                p.approval !== 'excluded' &&
                (!category || p.category === category)
            )
          )
        : initial,
    [all, category, collection, initial]
  );
  const searchRequested = Boolean(debounced.trim());
  /*
   * Fuse.js loads on the first non-empty query instead of shipping in the
   * initial bundle of every catalog route (master mission 2026-12-23).
   * Until it arrives, filtering falls back to the unfiltered source, which
   * the existing waiting state already covers.
   */
  const [FuseClass, setFuseClass] = useState<typeof Fuse | null>(null);
  useEffect(() => {
    if (!searchRequested || FuseClass) return;
    let cancelled = false;
    import('fuse.js').then((module) => {
      if (!cancelled) setFuseClass(() => module.default);
    });
    return () => {
      cancelled = true;
    };
  }, [searchRequested, FuseClass]);
  const fuse = useMemo(
    () =>
      searchRequested && FuseClass
        ? new FuseClass(source, {
            keys: [
              { name: 'name', weight: 3 },
              { name: 'brand', weight: 2 },
              'category',
              'description',
            ],
            threshold: 0.34,
            ignoreDiacritics: true,
            ignoreLocation: true,
          })
        : null,
    [source, searchRequested, FuseClass]
  );
  const filtered = useMemo(() => {
    const found =
      debounced.trim() && fuse
        ? fuse.search(debounced.trim()).map((r) => r.item)
        : source;
    const result = found.filter(
      (p) =>
        (!params.get('category') || p.category === params.get('category')) &&
        (!params.get('brand') || p.brand === params.get('brand')) &&
        (!params.get('duration') || p.duration === params.get('duration')) &&
        (!params.get('warranty') || p.warranty === params.get('warranty')) &&
        (!params.get('access') || p.access === params.get('access')) &&
        (!params.get('stock') || p.stock === params.get('stock')) &&
        (!params.get('approval') || p.approval === params.get('approval')) &&
        (!params.get('min') || p.price >= Number(params.get('min'))) &&
        (!params.get('max') || p.price <= Number(params.get('max')))
    );
    if (params.get('sort') === 'price-asc')
      result.sort((a, b) => a.price - b.price);
    else if (params.get('sort') === 'price-desc')
      result.sort((a, b) => b.price - a.price);
    else if (params.get('sort') === 'name')
      result.sort((a, b) => a.name.localeCompare(b.name));
    return result;
  }, [source, fuse, debounced, params]);
  const grouped = !collection;
  const presentCategories = categories.filter((c) =>
    initialCollections.some((g) => g.categories.includes(c.slug))
  );
  const collections = useMemo(() => {
    const result = all
      ? groupCollections(filtered, {
          preserveOrder: Boolean(debounced.trim()),
        })
      : [...initialCollections];
    if (params.get('sort') === 'price-asc')
      result.sort((a, b) => cardPrice(a) - cardPrice(b));
    else if (params.get('sort') === 'price-desc')
      result.sort((a, b) => cardPrice(b) - cardPrice(a));
    else if (params.get('sort') === 'name')
      result.sort((a, b) => a.title.localeCompare(b.title));
    return result;
  }, [all, filtered, initialCollections, params, debounced]);
  const itemCount = grouped
    ? collections.length
    : all
      ? filtered.length
      : total;
  const collectionQuery = new URLSearchParams(params);
  collectionQuery.delete('page');
  collectionQuery.delete('focus');
  if (category) collectionQuery.set('category', category);
  const queryForCollection = (slug: string) => {
    const query = new URLSearchParams(collectionQuery);
    // Use full-catalog membership, not the already-filtered card's categories.
    // A category that includes every plan adds no useful state to the link.
    if (query.get('category') === singleCategoryCollections[slug])
      query.delete('category');
    return query.toString();
  };
  const pageSize = PAGE_SIZE;
  const waitingForCatalog = enhancedRequested && !all;
  const waitingForResults = waitingForCatalog || q !== debounced;
  const pages = pageCount(itemCount);
  const page = Math.min(pages, initialPage);
  const paginationHref = (number: number) => {
    const query = new URLSearchParams(params);
    query.delete('page');
    query.delete('focus');
    return (
      pagePath(basePath, number) + (query.size ? '?' + query.toString() : '')
    );
  };
  useEffect(() => {
    if (params.get('focus') === 'search' && !searchFocused.current) {
      searchRef.current?.focus();
      searchFocused.current = true;
    }
  }, [all, params]);
  const loadKey = queryString + '|' + debounced;
  const visible = variantDeepLink
    ? Number.MAX_SAFE_INTEGER
    : loaded.key === loadKey
      ? loaded.count
      : continuous
        ? 32
        : PAGE_SIZE;
  const shown = continuous
    ? filtered.slice(0, visible)
    : !all
      ? initial
      : initialPage > 1
        ? filtered.slice((page - 1) * pageSize, page * pageSize)
        : filtered.slice(0, visible);
  const shownCollections = continuous
    ? collections.slice(0, visible)
    : initialPage > 1
      ? collections.slice((page - 1) * pageSize, page * pageSize)
      : collections.slice(0, visible);
  const shownCount = grouped ? shownCollections.length : shown.length;
  // Deep links from blog/guides land on #variant-<id>; the full list
  // loads (variantDeepLink above) and this scrolls to the exact card.
  useEffect(() => {
    if (!all || !variantDeepLink) return;
    document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'center' });
  }, [all, hash, variantDeepLink]);
  useEffect(() => {
    const element = sentinel.current;
    if (!continuous || !element || !all || visible >= itemCount) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting))
          setLoaded({
            key: loadKey,
            count: Math.min(visible + 32, itemCount),
          });
      },
      { rootMargin: '700px' }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [continuous, all, visible, itemCount, loadKey]);
  const active = Array.from(params.entries()).filter(
    ([key]) => !['focus', 'page', 'sort'].includes(key)
  );
  const suggestions =
    q.trim().length > 1 && q === debounced && fuse
      ? groupCollections(
          fuse.search(q).map((r) => r.item),
          {
            preserveOrder: true,
          }
        ).slice(0, 4)
      : [];
  const shortcuts = [
    'chatgpt',
    'claude',
    'canva',
    'capcut',
    'gemini',
    'notion',
    'cursor',
    'perplexity',
  ].flatMap((slug) => source.find((p) => p.brandSlug === slug) || []);
  const close = () => {
    setMobileOpen(false);
    filterTrigger.current?.focus();
  };
  const filters = (
    <div className="filter-panel">
      <div className="filter-heading">
        <h2>
          <SlidersHorizontal size={16} />
          {collection
            ? `Filter ${collection} plans`
            : category
              ? `Filter ${category} plans`
              : 'Filter plans by duration and warranty'}
        </h2>
        <button className="filter-clear" onClick={clear}>
          Reset all
        </button>
      </div>
      {!category && (
        <div className="sidebar-categories">
          <p className="filter-label">CATEGORIES</p>
          <button
            className={!params.get('category') ? 'selected' : ''}
            onClick={() => update('category', '')}
            aria-pressed={!params.get('category')}
          >
            <LayoutGrid size={16} />
            <span>All tools</span>
            <small>{total}</small>
          </button>
          {presentCategories.map((c) => (
            <button
              key={c.slug}
              className={params.get('category') === c.slug ? 'selected' : ''}
              aria-pressed={params.get('category') === c.slug}
              onClick={() => update('category', c.slug)}
            >
              <CategoryIcon name={c.icon} size={16} />
              <span>{c.name}</span>
            </button>
          ))}
        </div>
      )}
      <div className="filter-field">
        <span>Price range · PKR</span>
        <div className="price-inputs">
          <input
            aria-label="Minimum price in PKR"
            type="number"
            min="0"
            placeholder="From"
            value={params.get('min') || ''}
            onChange={(e) => update('min', e.target.value)}
          />
          <input
            aria-label="Maximum price in PKR"
            type="number"
            min="0"
            placeholder="To"
            value={params.get('max') || ''}
            onChange={(e) => update('max', e.target.value)}
          />
        </div>
      </div>
      <Select
        params={params}
        update={update}
        label="Brands"
        param="brand"
        values={options.brands.map((v) => ({ value: v, label: v }))}
      />
      <Select
        params={params}
        update={update}
        label="Durations"
        param="duration"
        values={options.durations.map((v) => ({ value: v, label: v }))}
      />
      <Select
        params={params}
        update={update}
        label="Availability"
        param="stock"
        values={[
          { value: 'in-stock', label: 'Listed as in stock' },
          { value: 'out-of-stock', label: 'Out of stock' },
          { value: 'unconfirmed', label: 'Stock unconfirmed' },
        ]}
      />
      <details className="advanced-filters">
        <summary>
          More filters <ChevronDown size={15} />
        </summary>
        <Select
          params={params}
          update={update}
          label="Warranty terms"
          param="warranty"
          values={options.warranties.map((v) => ({ value: v, label: v }))}
        />
        <Select
          params={params}
          update={update}
          label="Access types"
          param="access"
          values={options.accesses.map((v) => ({ value: v, label: v }))}
        />
        <Select
          params={params}
          update={update}
          label="Review status"
          param="approval"
          values={[
            { value: 'approved', label: 'Approved for sale' },
            { value: 'pending', label: 'Pending verification' },
          ]}
        />
      </details>
      <div className="sidebar-help">
        <p>Not sure which plan?</p>
        <span>We can help with the details.</span>
        <Link href="/contact/">
          Contact support <ArrowUpRight size={14} />
        </Link>
      </div>
    </div>
  );
  return (
    <div
      className={`catalog-experience ${continuous ? 'continuous-catalog' : ''}`}
    >
      {continuous && (
        <div className="store-catalog-title">
          <div>
            <h2 id="catalog-heading">
              Explore all tools<span>{total}</span>
            </h2>
          </div>
          <p>Every plan, in one place.</p>
        </div>
      )}
      <div className="catalog-search-row">
        <div className="search-wrap">
          <div className="search-form catalog-search">
            <Search size={21} aria-hidden="true" />
            <label htmlFor="catalog-search" className="sr-only">
              Search tools, brands or tasks
            </label>
            <input
              ref={searchRef}
              id="catalog-search"
              autoComplete="off"
              placeholder="Search by tool, brand or what you want to do…"
              value={q}
              onChange={(e) => {
                update('q', e.target.value);
                setSuggestOpen(true);
              }}
              onFocus={() => setSuggestOpen(true)}
              onBlur={(e) => {
                if (
                  !e.currentTarget.parentElement?.parentElement?.contains(
                    e.relatedTarget
                  )
                )
                  setSuggestOpen(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape' || e.key === 'Enter')
                  setSuggestOpen(false);
              }}
            />
            {q ? (
              <button
                aria-label="Clear search"
                onClick={() => {
                  update('q', '');
                  searchRef.current?.focus();
                }}
              >
                <X size={17} />
              </button>
            ) : (
              <span className="search-key">⌕</span>
            )}
          </div>
          {suggestOpen && suggestions.length > 0 && (
            <div className="suggestions" aria-label="Suggested tools">
              {suggestions
                .filter((p) => collectionHref(p))
                .map((p) => (
                  <Link
                    href={`/plans/${p.slug}/?q=${encodeURIComponent(q)}`}
                    key={p.slug}
                    prefetch={false}
                  >
                    {p.logo && (
                      <Image
                        src={logoThumbnail(p.logo)}
                        width={24}
                        height={24}
                        sizes="24px"
                        alt={`${p.title} logo`}
                      />
                    )}
                    <span>
                      {p.title} · {p.count}{' '}
                      {p.count === 1 ? 'match' : 'matches'}
                    </span>
                    <ArrowUpRight size={14} />
                  </Link>
                ))}
            </div>
          )}
        </div>
        <div className="catalog-sort">
          <label htmlFor="sort">Sort by</label>
          <select
            id="sort"
            aria-label="Sort by"
            value={params.get('sort') || 'relevance'}
            onChange={(e) => update('sort', e.target.value)}
          >
            <option value="relevance">Default order</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="name">Name: A–Z</option>
          </select>
        </div>
      </div>
      {!category && (
        <nav className="catalog-category-tabs" aria-label="Filter by category">
          <button
            className={!params.get('category') ? 'active' : ''}
            aria-pressed={!params.get('category')}
            onClick={() => update('category', '')}
          >
            <LayoutGrid size={15} />
            All tools
          </button>
          {presentCategories.map((c) => (
            <button
              key={c.slug}
              className={params.get('category') === c.slug ? 'active' : ''}
              aria-pressed={params.get('category') === c.slug}
              onClick={() => update('category', c.slug)}
            >
              <CategoryIcon name={c.icon} size={15} />
              {c.name}
            </button>
          ))}
        </nav>
      )}
      <div className="catalog-layout">
        <aside className="desktop-filters" aria-label="Catalog filters">
          {filters}
        </aside>
        <div className="catalog-results">
          <div className="catalog-toolbar">
            <p className="result-count" role="status" aria-live="polite">
              {waitingForResults ? (
                <span>
                  {error
                    ? 'Search and filters are unavailable. Showing the unfiltered catalog.'
                    : 'Loading matching plans…'}
                </span>
              ) : (
                <>
                  <strong>{all ? filtered.length : total}</strong>{' '}
                  {all && filtered.length === 1 ? 'plan' : 'plans'}{' '}
                  {active.length ? 'matching your filters' : 'to explore'}
                  {grouped && <> · {collections.length} collections</>}
                </>
              )}
            </p>
            <button
              ref={filterTrigger}
              className="button outline mobile-filter-button"
              onClick={() => setMobileOpen(true)}
            >
              <SlidersHorizontal size={15} />
              Filters {active.length > 0 && <span>{active.length}</span>}
            </button>
            <span className="catalog-currency">All prices in PKR</span>
          </div>
          <div className="brand-shortcuts">
            <span>QUICK PICK</span>
            {collection !== 'api' && (
              <Link
                href="/plans/api/"
                className="api-shortcut"
                prefetch={false}
              >
                API plans <ArrowUpRight size={13} />
              </Link>
            )}
            {shortcuts.map((p) => (
              <button
                key={p.brandSlug}
                aria-label={`Filter ${p.brand}`}
                aria-pressed={params.get('brand') === p.brand}
                className={params.get('brand') === p.brand ? 'selected' : ''}
                onClick={() =>
                  update(
                    'brand',
                    params.get('brand') === p.brand ? '' : p.brand
                  )
                }
              >
                {p.logo && (
                  <Image
                    src={logoThumbnail(p.logo)}
                    width={18}
                    height={18}
                    sizes="18px"
                    alt={`${p.brand} logo`}
                  />
                )}
                {p.brand}
              </button>
            ))}
          </div>
          {active.length > 0 && (
            <div className="active-filters">
              {active.map(([key, value]) => (
                <button
                  key={key}
                  onClick={() => update(key, '')}
                  aria-label={`Remove ${key} filter`}
                >
                  {key === 'category'
                    ? categories.find((c) => c.slug === value)?.name || value
                    : value}
                  <X size={12} />
                </button>
              ))}
              <button className="clear-active" onClick={clear}>
                Clear all
              </button>
            </div>
          )}
          <div className="catalog-notice">
            <Info size={15} />
            <p>
              Stock labels reflect the last recorded supplier update, not live
              inventory. Pending offers still require commercial and delivery
              verification. Confirm current stock, price and terms on WhatsApp
              before payment.
            </p>
          </div>
          {error && waitingForCatalog && (
            <p role="alert" className="catalog-notice">
              The catalog could not load.{' '}
              <button
                className="filter-clear"
                onClick={() => {
                  setError(false);
                  setAttempt((value) => value + 1);
                }}
              >
                Try again
              </button>
            </p>
          )}
          <h2 className="sr-only">
            {grouped ? 'Tool collections' : 'Listed plans'}
          </h2>
          {grouped && shownCollections.length ? (
            <div className="collection-grid">
              {shownCollections.map((c) => (
                <CollectionCard
                  key={c.slug}
                  collection={c}
                  query={queryForCollection(c.slug)}
                />
              ))}
            </div>
          ) : !grouped && shown.length ? (
            <div className="product-grid">
              {shown.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Search size={30} />
              <h2>No tools found.</h2>
              <p>Try another spelling, a different brand or fewer filters.</p>
              <button className="button outline" onClick={clear}>
                Clear all filters
              </button>
            </div>
          )}
          {continuous && itemCount > 0 && (
            <div ref={sentinel} className="catalog-loader">
              {visible < itemCount ? (
                <>
                  <span className="loader-dots" aria-hidden="true">
                    •••
                  </span>
                  <p>
                    Keep exploring · {Math.min(visible, itemCount)} of{' '}
                    {itemCount} {grouped ? 'collections' : 'plans'}
                  </p>
                  <ArrowDown size={15} />
                </>
              ) : (
                <p>
                  You’ve explored all {itemCount}{' '}
                  {grouped ? 'collections' : 'plans'}.
                </p>
              )}
            </div>
          )}
          {!continuous && initialPage === 1 && itemCount > shownCount && (
            <div className="catalog-loader">
              <button
                type="button"
                className="button outline"
                onClick={() => {
                  setLoadRequested(true);
                  setLoaded({
                    key: loadKey,
                    count: visible + PAGE_SIZE,
                  });
                }}
              >
                {waitingForCatalog
                  ? 'Loading more…'
                  : `Show more ${grouped ? 'tools' : 'plans'} (${shownCount} of ${itemCount})`}
              </button>
            </div>
          )}
          {!continuous && initialPage > 1 && pages > 1 && (
            <nav aria-label="Catalog pages" className="pagination">
              {page > 1 ? (
                <a href={paginationHref(page - 1)} aria-label="Previous page">
                  ←
                </a>
              ) : (
                <span
                  className="pagination-disabled"
                  aria-disabled="true"
                  aria-label="Previous page"
                >
                  ←
                </span>
              )}
              {Array.from(
                new Set([
                  1,
                  ...Array.from({ length: 5 }, (_, i) => page - 2 + i).filter(
                    (n) => n > 1 && n < pages
                  ),
                  pages,
                ])
              )
                .sort((a, b) => a - b)
                .map((n, i, arr) => (
                  <span key={n}>
                    {i > 0 && n - arr[i - 1] > 1 && (
                      <span className="px-2">…</span>
                    )}
                    <a
                      aria-label={`Page ${n}`}
                      aria-current={n === page ? 'page' : undefined}
                      href={paginationHref(n)}
                    >
                      {n}
                    </a>
                  </span>
                ))}
              {page < pages ? (
                <a href={paginationHref(page + 1)} aria-label="Next page">
                  →
                </a>
              ) : (
                <span
                  className="pagination-disabled"
                  aria-disabled="true"
                  aria-label="Next page"
                >
                  →
                </span>
              )}
            </nav>
          )}
        </div>
      </div>
      <dialog
        ref={dialog}
        className="filter-dialog"
        aria-label="Filter tools"
        onCancel={close}
      >
        <div className="filter-dialog-heading">
          <span className="store-eyebrow">FIND YOUR FIT</span>
          <button
            className="icon-button"
            onClick={close}
            aria-label="Close filters"
          >
            <X />
          </button>
        </div>
        {filters}
        <button className="button w-full" onClick={close}>
          {waitingForCatalog
            ? 'View unfiltered catalog'
            : `Show ${all ? filtered.length : total} offers`}
        </button>
      </dialog>
    </div>
  );
}
