import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Clock,
  Flame,
  Heart,
  Minus,
  Plus,
  Search,
  X,
} from 'lucide-react';
import config from '../config';
import { trackEvent } from '../utils/analytics';
import CategoryIcon from './CategoryIcon';

const RECENT_SEARCHES_KEY = 'greenveg_recent_searches_v1';
const TRENDING_TERMS = ['Tomato', 'Palak', 'Milk', 'Apple', 'Coriander', 'Onion'];

function loadRecentSearches() {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRecentSearches(list) {
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Full-screen Zepto/Blinkit-style Search experience with:
 * - Zero-state discovery (Recent Searches, Trending, Categories)
 * - Horizontal quick-commerce product result rows
 */
export default function SearchOverlay({
  products,
  categories,
  basket,
  wishlistIds = [],
  onAdd,
  onUpdateQty,
  onToggleWishlist,
  onSelectCategory,
  onClose,
  t,
}) {
  const [query, setQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState(() => loadRecentSearches());
  const inputRef = useRef(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(timer);
  }, []);

  const trimmed = query.trim();
  const lower = trimmed.toLowerCase();

  const matchingCategories = useMemo(() => {
    if (!lower) return [];
    return categories
      .filter((c) => c !== 'All' && c.toLowerCase().includes(lower))
      .slice(0, 4);
  }, [categories, lower]);

  const results = useMemo(() => {
    if (!lower) return [];
    return products.filter(
      (item) =>
        item.name.toLowerCase().includes(lower) ||
        (item.category || '').toLowerCase().includes(lower) ||
        (item.subcategory || '').toLowerCase().includes(lower)
    );
  }, [products, lower]);

  useEffect(() => {
    if (trimmed.length < 2) return undefined;
    const timer = window.setTimeout(() => {
      trackEvent('search', {
        search_term: lower,
        results_count: results.length,
      });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [trimmed, lower, results.length]);

  const recordSearchTerm = (term) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => {
      const next = [
        clean,
        ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase()),
      ].slice(0, 6);
      saveRecentSearches(next);
      return next;
    });
  };

  const handleClearRecent = () => {
    setRecentSearches([]);
    saveRecentSearches([]);
  };

  const getQty = (id) => basket.find((item) => item.id === id)?.quantity || 0;
  const browseCategories = categories.filter((c) => c !== 'All');

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col bg-[#FAFAF7]"
      role="dialog"
      aria-modal="true"
      aria-label="Search products"
    >
      {/* Focused Search Header */}
      <div className="border-b border-gray-200 bg-white px-3 pt-3 pb-3 shadow-xs">
        <div className="mx-auto flex max-w-4xl items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FAFAF7] text-[#143D22] active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="search"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  recordSearchTerm(query);
                  e.currentTarget.blur();
                }
              }}
              placeholder={t?.app?.searchPlaceholder || 'Search "tomatoes", "palak", "milk"...'}
              className="h-10 w-full rounded-xl border border-[#1B7F3B]/30 bg-[#FAFAF7] pr-9 pl-9 text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:border-[#1B7F3B] focus:bg-white focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-gray-200 text-gray-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-3.5 pt-4 pb-36">
        <div className="mx-auto max-w-4xl">
          {!trimmed ? (
            <div className="space-y-6">
              {/* Recent Searches */}
              {recentSearches.length > 0 && (
                <section aria-label="Recent Searches">
                  <div className="mb-2.5 flex items-center justify-between">
                    <h2 className="font-heading text-xs font-extrabold tracking-wide text-[#143D22] uppercase">
                      Recent Searches
                    </h2>
                    <button
                      type="button"
                      onClick={handleClearRecent}
                      className="text-xs font-bold text-gray-400 hover:text-red-600"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 active:scale-95"
                      >
                        <Clock className="h-3 w-3 text-gray-400" aria-hidden="true" />
                        <span>{term}</span>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Trending Today */}
              <section aria-label="Trending Today">
                <h2 className="mb-2.5 font-heading text-xs font-extrabold tracking-wide text-[#143D22] uppercase">
                  Trending Today
                </h2>
                <div className="flex flex-wrap gap-2">
                  {TRENDING_TERMS.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => {
                        setQuery(term);
                        recordSearchTerm(term);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#1B7F3B]/20 bg-[#E8F5EC]/70 px-3 py-1.5 text-xs font-bold text-[#1B7F3B] active:scale-95"
                    >
                      <Flame className="h-3 w-3" aria-hidden="true" />
                      <span>{term}</span>
                    </button>
                  ))}
                </div>
              </section>

              {/* Browse by Category */}
              <section aria-label="Browse by Category">
                <h2 className="mb-2.5 font-heading text-xs font-extrabold tracking-wide text-[#143D22] uppercase">
                  Browse by Category
                </h2>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {browseCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        onSelectCategory(cat);
                        onClose();
                      }}
                      className="flex items-center gap-2.5 rounded-2xl border border-gray-100 bg-white p-3 text-left shadow-xs transition active:scale-[0.98]"
                    >
                      <CategoryIcon category={cat} size="sm" />
                      <span className="line-clamp-2 text-xs font-bold text-[#143D22]">
                        {cat}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Matching Category Shortcuts */}
              {matchingCategories.length > 0 && (
                <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                  {matchingCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        onSelectCategory(cat);
                        onClose();
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#1B7F3B]/25 bg-[#E8F5EC] px-3 py-1.5 text-xs font-bold text-[#1B7F3B]"
                    >
                      <span>See all in {cat}</span>
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}

              <p className="text-xs font-semibold text-gray-500">
                <strong className="text-[#143D22]">{results.length}</strong> result
                {results.length === 1 ? '' : 's'} for &ldquo;{trimmed}&rdquo;
              </p>

              {results.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-6 text-center">
                  <p className="text-sm font-bold text-[#143D22]">
                    No items found for &ldquo;{trimmed}&rdquo;
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Try searching one of these popular items:
                  </p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    {TRENDING_TERMS.slice(0, 4).map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="rounded-full border border-[#1B7F3B]/25 bg-[#E8F5EC] px-3 py-1 text-xs font-bold text-[#1B7F3B]"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                /* Horizontal Quick-Commerce Result Rows */
                <div className="space-y-2.5">
                  {results.map((product) => {
                    const qty = getQty(product.id);
                    const outOfStock = !product.inStock;
                    const wishlisted = wishlistIds.includes(product.id);

                    return (
                      <article
                        key={product.id}
                        className={`flex items-center justify-between gap-3 rounded-2xl border bg-white p-2.5 shadow-[0_2px_10px_rgba(0,0,0,0.03)] ${
                          outOfStock ? 'border-gray-200 opacity-65' : 'border-gray-100'
                        }`}
                      >
                        {/* Left: Image + Info */}
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F6F8F6] ring-1 ring-black/[0.03]">
                            <img
                              src={product.image}
                              alt={product.name}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                            {product.badge && !outOfStock && (
                              <span className="absolute bottom-1 left-1 rounded bg-[#1B7F3B] px-1 py-0.2 text-[8px] font-extrabold text-white uppercase">
                                {product.badge}
                              </span>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <h3 className="line-clamp-2 font-heading text-xs leading-snug font-bold text-[#143D22] sm:text-sm">
                              {product.name}
                            </h3>
                            <div className="mt-1 flex items-center gap-2">
                              <span className="rounded-md bg-[#F4F6F4] px-1.5 py-0.5 text-[10px] font-semibold text-gray-600">
                                {product.unit}
                              </span>
                              <span className="font-heading text-sm font-extrabold text-[#143D22]">
                                {config.currencySymbol}
                                {product.price}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Right: Wishlist + ADD / Stepper */}
                        <div className="flex shrink-0 items-center gap-2">
                          {onToggleWishlist && (
                            <button
                              type="button"
                              onClick={() => onToggleWishlist(product.id)}
                              aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FAFAF7]"
                            >
                              <Heart
                                className={`h-4 w-4 ${
                                  wishlisted ? 'fill-rose-500 text-rose-500' : 'text-gray-400'
                                }`}
                                aria-hidden="true"
                              />
                            </button>
                          )}

                          {outOfStock ? (
                            <span className="rounded-lg bg-gray-100 px-2.5 py-1.5 text-[10px] font-bold text-gray-400">
                              {t?.app?.soldOut || 'Sold out'}
                            </span>
                          ) : qty === 0 ? (
                            <button
                              type="button"
                              onClick={() => {
                                recordSearchTerm(trimmed);
                                onAdd(product);
                              }}
                              className="inline-flex min-h-[34px] items-center justify-center rounded-xl border border-[#1B7F3B] bg-[#E8F5EC] px-4 py-1.5 text-xs font-extrabold text-[#1B7F3B] transition active:scale-95"
                            >
                              {t?.app?.addBtn || 'ADD'}
                            </button>
                          ) : (
                            <div className="inline-flex min-h-[34px] items-center rounded-xl bg-[#1B7F3B] text-white shadow-xs">
                              <button
                                type="button"
                                onClick={() => onUpdateQty(product.id, qty - 1)}
                                aria-label={`Decrease ${product.name}`}
                                className="flex h-8 w-7 items-center justify-center rounded-l-xl"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-[20px] text-center text-xs font-extrabold">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQty(product.id, qty + 1)}
                                aria-label={`Increase ${product.name}`}
                                className="flex h-8 w-7 items-center justify-center rounded-r-xl"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
