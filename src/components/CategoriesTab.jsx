import { useMemo, useState } from 'react';
import ProductCard from './ProductCard';

const CATEGORY_EMOJI = {
  All: '🛒',
  Fruits: '🍎',
  Vegetables: '🥕',
  'Leafy Greens': '🥬',
  'Dairy and Staples': '🥛',
  'Home Essentials': '🧺',
};

/**
 * Blinkit/Zepto-style split-pane category browser:
 * narrow vertical category rail on the left, product grid on the right.
 */
export default function CategoriesTab({
  products,
  categories,
  sanityCategories,
  activeCategory,
  setActiveCategory,
  searchQuery,
  basket,
  onAdd,
  onUpdateQty,
  t,
}) {
  const [activeSubcategory, setActiveSubcategory] = useState('All');

  const subcategories = useMemo(() => {
    if (activeCategory === 'All') return [];
    const fromCategoryDoc =
      sanityCategories?.find((c) => c.title === activeCategory)?.subcategories || [];
    const fromProducts = products
      .filter((item) => item.category === activeCategory && item.subcategory)
      .map((item) => item.subcategory);
    return Array.from(new Set([...fromCategoryDoc, ...fromProducts].filter(Boolean)));
  }, [activeCategory, products, sanityCategories]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const matchesCategory =
        activeCategory === 'All' || item.category === activeCategory;
      const matchesSub =
        activeSubcategory === 'All' || item.subcategory === activeSubcategory;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q) ||
        (item.subcategory || '').toLowerCase().includes(q);
      return matchesCategory && matchesSub && matchesSearch;
    });
  }, [products, activeCategory, activeSubcategory, searchQuery]);

  const getQty = (id) => basket.find((item) => item.id === id)?.quantity || 0;

  return (
    <div className="mx-auto flex max-w-4xl min-h-[calc(100vh-170px)]">
      {/* Left Vertical Category Rail */}
      <aside
        aria-label="Categories"
        className="w-[84px] shrink-0 border-r border-gray-200 bg-white pb-28 sm:w-28"
      >
        <div className="sticky top-[116px] flex flex-col">
          {categories.map((category) => {
            const isActive = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => {
                  setActiveCategory(category);
                  setActiveSubcategory('All');
                }}
                className={`relative flex flex-col items-center gap-1 px-1.5 py-3 text-center transition ${
                  isActive
                    ? 'bg-[#E8F5EC]/80 text-[#1B7F3B]'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                {isActive && (
                  <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-[#1B7F3B]" />
                )}
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl ${
                    isActive ? 'bg-white shadow-xs' : 'bg-[#F5F7F5]'
                  }`}
                >
                  {CATEGORY_EMOJI[category] || '🥗'}
                </span>
                <span
                  className={`line-clamp-2 text-[10px] leading-tight sm:text-xs ${
                    isActive ? 'font-extrabold' : 'font-medium'
                  }`}
                >
                  {category}
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Product Grid Pane */}
      <div className="min-w-0 flex-1 bg-[#FAFAF7] p-2.5 pb-28 sm:p-4">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="font-heading text-sm font-extrabold text-[#143D22] sm:text-base">
            {activeCategory === 'All' ? t.app.allProducts : activeCategory}
          </h2>
          <span className="text-[11px] font-semibold text-gray-500">
            {filteredProducts.length} items
          </span>
        </div>

        {/* Subcategory Pills */}
        {subcategories.length > 0 && (
          <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {['All', ...subcategories].map((sub) => {
              const selected = activeSubcategory === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setActiveSubcategory(sub)}
                  className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    selected
                      ? 'bg-[#143D22] text-white'
                      : 'border border-gray-200 bg-white text-gray-700'
                  }`}
                >
                  {sub === 'All' ? 'All' : sub}
                </button>
              );
            })}
          </div>
        )}

        {filteredProducts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-6 text-center text-xs text-gray-500">
            {t.products.noResults}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                qty={getQty(product.id)}
                onAdd={onAdd}
                onUpdateQty={onUpdateQty}
                compact
                outOfStockLabel={t.products.outOfStock}
                addLabel={t.app.addBtn}
                soldOutLabel={t.app.soldOut}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
