import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Plus, Minus, Sparkles, AlertCircle } from 'lucide-react';
import config from '../config';
import productsData from '../data/products.json';
import { fetchSanityCategories, fetchSanityProducts } from '../utils/sanity';
import { trackEvent } from '../utils/analytics';

const INITIAL_VISIBLE_COUNT = 8;

const DEFAULT_CATEGORIES = [
  'All',
  'Fruits',
  'Vegetables',
  'Leafy Greens',
  'Dairy and Staples',
  'Home Essentials',
];

export default function ProductsSection({ basket, onAdd, onUpdateQty, t }) {
  const [products, setProducts] = useState(productsData);
  const [sanityCategories, setSanityCategories] = useState(null);
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeSubcategory, setActiveSubcategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const searchWrapperRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetchSanityProducts().catch(() => null),
      fetchSanityCategories().catch(() => null),
    ]).then(([sanityItems, sanityCats]) => {
      if (cancelled) return;
      if (sanityItems) setProducts(sanityItems);
      if (sanityCats) setSanityCategories(sanityCats);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(() => {
    const base = sanityCategories
      ? ['All', ...sanityCategories.map((c) => c.title).filter(Boolean)]
      : DEFAULT_CATEGORIES;
    const extra = products
      .map((item) => item.category)
      .filter((cat) => cat && !base.includes(cat));
    return [...base, ...Array.from(new Set(extra))];
  }, [products, sanityCategories]);

  const subcategories = useMemo(() => {
    if (activeCategory === 'All') return [];
    const fromCategoryDoc =
      sanityCategories?.find((c) => c.title === activeCategory)?.subcategories || [];
    const fromProducts = products
      .filter((item) => item.category === activeCategory && item.subcategory)
      .map((item) => item.subcategory);
    const merged = Array.from(new Set([...fromCategoryDoc, ...fromProducts].filter(Boolean)));
    return merged;
  }, [activeCategory, products, sanityCategories]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const matchesCategory =
        activeCategory === 'All' || item.category === activeCategory;
      const matchesSubcategory =
        activeSubcategory === 'All' || item.subcategory === activeSubcategory;
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        (item.category || '').toLowerCase().includes(query) ||
        (item.subcategory || '').toLowerCase().includes(query);
      return matchesCategory && matchesSubcategory && matchesSearch;
    });
  }, [products, activeCategory, activeSubcategory, searchQuery]);

  const isSearching = searchQuery.trim().length > 0;

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) return undefined;

    const timer = setTimeout(() => {
      trackEvent('search', {
        search_term: trimmed.toLowerCase(),
        results_count: filteredProducts.length,
      });
    }, 900);

    return () => clearTimeout(timer);
  }, [searchQuery, filteredProducts.length]);
  const visibleProducts =
    showAll || isSearching
      ? filteredProducts
      : filteredProducts.slice(0, INITIAL_VISIBLE_COUNT);
  const hasMoreToShow = !isSearching && filteredProducts.length > INITIAL_VISIBLE_COUNT;

  const getQty = (id) => {
    const found = basket.find((item) => item.id === id);
    return found ? found.quantity : 0;
  };

  return (
    <section
      id="products"
      className={`bg-white sm:py-16 ${isSearching ? 'pt-3 pb-12' : 'py-12'}`}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Heading */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className={isSearching ? 'hidden sm:block' : ''}>
            <h2 className="font-heading text-2xl font-bold text-[#143D22] sm:text-3xl">
              {t.products.title}
            </h2>
            <p className="mt-1.5 text-sm text-[#4B5563] sm:text-base">{t.products.subtitle}</p>
          </div>

          {/* Search Bar */}
          <div ref={searchWrapperRef} className="relative w-full scroll-mt-3 sm:w-80">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-400"
              aria-hidden="true"
            />
            <input
              type="search"
              enterKeyHint="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => {
                if (typeof window !== 'undefined' && window.innerWidth < 768) {
                  setTimeout(() => {
                    searchWrapperRef.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'start',
                    });
                  }, 300);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur();
                }
              }}
              placeholder={t.products.searchPlaceholder}
              aria-label="Search products"
              className="min-h-[44px] w-full rounded-xl border border-gray-200 bg-[#FAFAF7] py-2.5 pr-4 pl-10 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#1B7F3B] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Today's Availability Note (hidden while searching so results appear right below search bar) */}
        {!isSearching && (
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#F59E0B]/30 bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E] sm:items-center sm:text-sm">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706] sm:mt-0" aria-hidden="true" />
            <span>{config.todaysAvailabilityNote}</span>
          </div>
        )}

        {/* Active Search Summary */}
        {isSearching && (
          <div className="mt-3 flex items-center justify-between text-xs text-[#4B5563]">
            <span>
              Showing <strong>{filteredProducts.length}</strong> result
              {filteredProducts.length === 1 ? '' : 's'} for &ldquo;{searchQuery.trim()}&rdquo;
            </span>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="font-semibold text-[#1B7F3B] hover:underline"
            >
              Clear search
            </button>
          </div>
        )}

        {/* Category Tabs (hidden while searching so results stay visible above mobile keypad) */}
        {!isSearching && (
          <div
            className="mt-6 flex gap-2 overflow-x-auto pb-2"
            role="tablist"
            aria-label="Product categories"
          >
            {categories.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setActiveCategory(category);
                    setActiveSubcategory('All');
                    setShowAll(false);
                  }}
                  className={`min-h-[40px] shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-[#1B7F3B] text-white shadow-xs'
                      : 'border border-gray-200 bg-[#FAFAF7] text-gray-700 hover:border-[#1B7F3B]/40 hover:text-[#1B7F3B]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        )}

        {/* Subcategory Pills (shown only when browsing a category with subcategories) */}
        {!isSearching && subcategories.length > 0 && (
          <div
            className="mt-2.5 flex flex-wrap gap-2"
            role="group"
            aria-label="Subcategories"
          >
            {['All', ...subcategories].map((sub) => {
              const isSelected = activeSubcategory === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => {
                    setActiveSubcategory(sub);
                    setShowAll(false);
                  }}
                  className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                    isSelected
                      ? 'bg-[#143D22] text-white'
                      : 'border border-[#1B7F3B]/20 bg-[#E8F5EC]/60 text-[#143D22] hover:border-[#1B7F3B]'
                  }`}
                >
                  {sub === 'All' ? `All ${activeCategory}` : sub}
                </button>
              );
            })}
          </div>
        )}

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-gray-300 bg-[#FAFAF7] p-8 text-center text-sm text-gray-500">
            {t.products.noResults}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            {visibleProducts.map((product) => {
              const qty = getQty(product.id);
              const outOfStock = !product.inStock;

              return (
                <article
                  key={product.id}
                  className={`flex flex-col justify-between overflow-hidden rounded-2xl border bg-white p-3 transition ${
                    outOfStock
                      ? 'border-gray-200 opacity-75'
                      : 'border-[#1B7F3B]/15 shadow-xs hover:-translate-y-0.5 hover:shadow-md'
                  }`}
                >
                  <div>
                    {/* Image */}
                    <div className="relative overflow-hidden rounded-xl bg-[#FAFAF7]">
                      <img
                        src={product.image}
                        alt={`${product.name} (${product.unit})`}
                        loading="lazy"
                        className="aspect-[16/11] w-full object-cover"
                      />
                      {product.badge && !outOfStock && (
                        <span className="absolute top-2 left-2 rounded-full bg-[#1B7F3B] px-2.5 py-0.5 text-[10px] font-bold text-white uppercase">
                          {product.badge}
                        </span>
                      )}
                      {outOfStock && (
                        <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-gray-800/90 px-2.5 py-0.5 text-[10px] font-bold text-white uppercase">
                          <AlertCircle className="h-3 w-3" aria-hidden="true" />
                          {t.products.outOfStock}
                        </span>
                      )}
                    </div>

                    {/* Info */}
                    <div className="mt-3">
                      <p className="text-[11px] font-medium text-[#1B7F3B]">{product.category}</p>
                      <h3 className="mt-0.5 font-heading text-sm font-bold text-[#143D22] sm:text-base">
                        {product.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-gray-500">{product.unit}</p>
                    </div>
                  </div>

                  {/* Price + Add Control */}
                  <div className="mt-3 flex items-center justify-between gap-2 pt-2">
                    <span className="font-heading text-base font-extrabold text-[#143D22] sm:text-lg">
                      {config.currencySymbol}
                      {product.price}
                    </span>

                    {outOfStock ? (
                      <button
                        type="button"
                        disabled
                        className="min-h-[38px] cursor-not-allowed rounded-xl bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-400"
                      >
                        Unavailable
                      </button>
                    ) : qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => onAdd(product)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-[#1B7F3B] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#14632D] sm:px-3.5 sm:text-sm"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.products.addToOrder}</span>
                      </button>
                    ) : (
                      <div className="inline-flex items-center rounded-xl border border-[#1B7F3B] bg-[#E8F5EC]">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, qty - 1)}
                          aria-label={`Decrease ${product.name} quantity`}
                          className="flex h-9 w-8 items-center justify-center text-[#1B7F3B] hover:bg-[#1B7F3B]/15"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[24px] text-center text-xs font-bold text-[#143D22]">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, qty + 1)}
                          aria-label={`Increase ${product.name} quantity`}
                          className="flex h-9 w-8 items-center justify-center text-[#1B7F3B] hover:bg-[#1B7F3B]/15"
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

        {hasMoreToShow && (
          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="inline-flex min-h-[46px] items-center justify-center rounded-2xl border-2 border-[#1B7F3B]/30 bg-[#E8F5EC]/60 px-6 py-2.5 text-sm font-bold text-[#1B7F3B] transition hover:border-[#1B7F3B] hover:bg-[#E8F5EC]"
            >
              {showAll
                ? 'Show Fewer Products'
                : `Show All Products (${filteredProducts.length})`}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
