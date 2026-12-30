'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { PlanCollection } from '@/lib/collections';
import { categories, categoryName } from '@/lib/categories';
import { CollectionCard } from './collection-card';

/**
 * All canonical parents on the homepage (parent fix, 2026-12-30): one
 * card per tool, priority tools first, with a lightweight client-side
 * search + category filter. Every card is server-rendered (the initial
 * state shows all parents, on mobile too — nothing is display:none'd);
 * filtering only hides non-matches in the browser. No catalog fetch:
 * the parent list is passed in from the server component.
 */
export function HomeParentGrid({
  collections,
}: {
  collections: PlanCollection[];
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const presentCategories = useMemo(() => {
    const present = new Set(collections.flatMap((c) => c.categories));
    return categories.filter((c) => present.has(c.slug));
  }, [collections]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return collections.filter((c) => {
      if (category && !c.categories.includes(category)) return false;
      if (!q) return true;
      return (
        c.brand.toLowerCase().includes(q) ||
        c.slug.replaceAll('-', ' ').includes(q) ||
        c.categories.some((slug) =>
          categoryName(slug).toLowerCase().includes(q)
        )
      );
    });
  }, [collections, query, category]);

  return (
    <>
      <div className="home-parent-filter">
        <label className="home-parent-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={`Search ${collections.length} tools — ChatGPT, Higgsfield, NordVPN…`}
            aria-label="Search tools"
          />
        </label>
        <div
          className="home-parent-categories"
          role="group"
          aria-label="Filter by category"
        >
          <button
            type="button"
            className={!category ? 'selected' : ''}
            aria-pressed={!category}
            onClick={() => setCategory('')}
          >
            All tools
          </button>
          {presentCategories.map((c) => (
            <button
              key={c.slug}
              type="button"
              className={category === c.slug ? 'selected' : ''}
              aria-pressed={category === c.slug}
              onClick={() => setCategory(category === c.slug ? '' : c.slug)}
            >
              {c.name}
            </button>
          ))}
        </div>
        <p className="home-parent-count" role="status">
          {visible.length === collections.length
            ? `${collections.length} tools`
            : `${visible.length} of ${collections.length} tools`}
        </p>
      </div>
      {visible.length ? (
        <div className="collection-grid home-collection-grid">
          {visible.map((collection) => (
            <CollectionCard key={collection.slug} collection={collection} />
          ))}
        </div>
      ) : (
        <p className="home-parent-empty">
          No tool matches “{query}”
          {category ? ` in ${categoryName(category)}` : ''}. Try another name,
          or browse the full catalogue.
        </p>
      )}
    </>
  );
}
