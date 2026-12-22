import { useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Tag,
  Truck,
} from 'lucide-react';
import config from '../config';
import { ORDER_STATUS_BADGE } from '../utils/orders';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { trackEvent } from '../utils/analytics';
import CategoryIcon from './CategoryIcon';
import ProductCard from './ProductCard';

const THEME_STYLES = {
  default: {
    gradient: 'from-[#1B7F3B] via-[#156930] to-[#0F4C22]',
    badgeBg: 'bg-amber-400 text-[#143D22]',
  },
  diwali: {
    gradient: 'from-[#7C2D12] via-[#9A3412] to-[#B45309]',
    badgeBg: 'bg-amber-300 text-[#451A03]',
  },
  sankranti: {
    gradient: 'from-[#15803D] via-[#B45309] to-[#EA580C]',
    badgeBg: 'bg-white text-[#9A3412]',
  },
  ugadi: {
    gradient: 'from-[#166534] via-[#15803D] to-[#CA8A04]',
    badgeBg: 'bg-amber-300 text-[#143D22]',
  },
  christmas: {
    gradient: 'from-[#991B1B] via-[#B91C1C] to-[#166534]',
    badgeBg: 'bg-white text-[#991B1B]',
  },
  independence: {
    gradient: 'from-[#EA580C] via-[#1B7F3B] to-[#1E3A8A]',
    badgeBg: 'bg-white text-[#143D22]',
  },
};

const QUICK_CHIPS = [
  { id: 'all', label: 'All' },
  { id: 'bestsellers', label: 'Bestsellers' },
  { id: 'under50', label: 'Under ₹50' },
  { id: 'Leafy Greens', label: 'Leafy Greens' },
  { id: 'Fruits', label: 'Fruits' },
  { id: 'Vegetables', label: 'Vegetables' },
  { id: 'Dairy and Staples', label: 'Dairy' },
];

function getShelfProducts(products, shelf) {
  return products
    .filter((item) => {
      if (!item.inStock) return false;
      if (shelf.badgeOnly && !item.badge) return false;
      if (shelf.maxPrice !== undefined && item.price > shelf.maxPrice) return false;
      if (shelf.category && item.category !== shelf.category) return false;
      return true;
    })
    .slice(0, shelf.limit || 8);
}

function getFestiveProducts(products, festive) {
  if (!festive || !festive.enabled) return [];
  const limit = festive.limit || 8;

  if (Array.isArray(festive.productIds) && festive.productIds.length > 0) {
    const idSet = new Set(festive.productIds);
    const picked = products.filter((item) => item.inStock && idSet.has(item.id));
    if (picked.length > 0) return picked.slice(0, limit);
  }

  return products
    .filter((item) => {
      if (!item.inStock) return false;
      if (festive.badgeMatch) {
        return String(item.badge || '').toLowerCase().includes(festive.badgeMatch.toLowerCase());
      }
      if (festive.category) {
        return String(item.category || '').toLowerCase() === festive.category.toLowerCase();
      }
      return Boolean(item.badge);
    })
    .slice(0, limit);
}

/**
 * Curated Zepto/Blinkit-style Home feed with live Festival Themes,
 * quick-filter chips, offers, Buy Again, categories, and configurable shelves.
 */
export default function HomeTab({
  products,
  categories,
  sanityCategories,
  offers,
  basket,
  searchQuery,
  onAdd,
  onUpdateQty,
  onSelectProduct,
  onSelectCategory,
  onRefreshCatalog,
  refreshing,
  justRefreshed,
  activeOrder,
  activeOrderStatus,
  onOpenActiveOrder,
  buyAgainProducts = [],
  wishlistIds = [],
  onToggleWishlist,
  homeConfig,
  t,
}) {
  const [activeChip, setActiveChip] = useState('all');

  const getQty = (id) => basket.find((item) => item.id === id)?.quantity || 0;

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const isSearching = trimmedQuery.length > 0;

  const searchResults = useMemo(() => {
    if (!isSearching) return [];
    return products.filter(
      (item) =>
        item.name.toLowerCase().includes(trimmedQuery) ||
        (item.category || '').toLowerCase().includes(trimmedQuery) ||
        (item.subcategory || '').toLowerCase().includes(trimmedQuery)
    );
  }, [isSearching, products, trimmedQuery]);

  const chipFilteredProducts = useMemo(() => {
    if (activeChip === 'all') return [];
    if (activeChip === 'bestsellers') return products.filter((p) => p.badge && p.inStock);
    if (activeChip === 'under50') return products.filter((p) => p.price <= 50 && p.inStock);
    return products.filter((p) => p.category === activeChip);
  }, [activeChip, products]);

  if (isSearching) {
    return (
      <div className="mx-auto max-w-4xl px-3 pt-3 pb-28">
        <p className="mb-3 text-xs font-semibold text-gray-500">
          Showing <strong className="text-[#143D22]">{searchResults.length}</strong> result
          {searchResults.length === 1 ? '' : 's'} for &ldquo;{searchQuery.trim()}&rdquo;
        </p>

        {searchResults.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
            {t.products.noResults}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
            {searchResults.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                qty={getQty(product.id)}
                onAdd={onAdd}
                onUpdateQty={onUpdateQty}
                onSelectProduct={onSelectProduct}
                isWishlisted={wishlistIds.includes(product.id)}
                onToggleWishlist={onToggleWishlist}
                outOfStockLabel={t.products.outOfStock}
                addLabel={t.app.addBtn}
                soldOutLabel={t.app.soldOut}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  const theme = {
    ...config.festivalTheme,
    ...(homeConfig || {}),
  };
  const themeStyle = THEME_STYLES[theme.key] || THEME_STYLES.default;
  const shelves =
    Array.isArray(homeConfig?.shelves) && homeConfig.shelves.length > 0
      ? homeConfig.shelves
      : config.homeShelves;

  const browseCategories = categories.filter((c) => c !== 'All');
  const activeBadge = activeOrder
    ? ORDER_STATUS_BADGE[activeOrderStatus || activeOrder.status || 'pending'] ||
      ORDER_STATUS_BADGE.pending
    : null;

  return (
    <div className="mx-auto max-w-4xl space-y-4 px-3 pt-3 pb-28">
      {/* Live Active Order Banner */}
      {activeOrder && activeBadge && (
        <button
          type="button"
          onClick={() => onOpenActiveOrder?.(activeOrder)}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#1B7F3B]/30 bg-white p-3.5 text-left shadow-xs transition active:scale-[0.99]"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#1B7F3B]">
              <Truck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-extrabold text-[#143D22]">
                  {activeOrder.orderId}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${activeBadge.bg} ${activeBadge.text}`}
                >
                  {activeBadge.label}
                </span>
              </div>
              <p className="mt-0.5 truncate text-[11px] text-gray-600">
                {activeOrder.items.length} item(s) · {config.currencySymbol}
                {activeOrder.estimatedTotal} · Tap to track &amp; view items
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-[#1B7F3B]" aria-hidden="true" />
        </button>
      )}

      {/* 1. Festival-Aware Hero Banner */}
      <section
        aria-label="Store Highlights"
        className={`rounded-2xl bg-gradient-to-br ${themeStyle.gradient} p-4 text-white shadow-sm`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide uppercase ${themeStyle.badgeBg}`}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {theme.badge}
            </span>
            <h1 className="mt-2 font-heading text-base leading-snug font-extrabold sm:text-lg">
              {theme.title}
            </h1>
            <p className="mt-1 text-xs text-white/90">{theme.subtitle}</p>
          </div>

          {onRefreshCatalog && (
            <button
              type="button"
              onClick={onRefreshCatalog}
              disabled={refreshing}
              aria-label="Refresh stock and prices"
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs transition active:scale-95 disabled:opacity-60"
            >
              {justRefreshed ? (
                <>
                  <Check className="h-3 w-3" aria-hidden="true" />
                  <span>{t.app.updated}</span>
                </>
              ) : (
                <>
                  <RefreshCw
                    className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{t.app.refreshStock}</span>
                </>
              )}
            </button>
          )}
        </div>
      </section>

      {/* 2. Trust Promise Strip */}
      <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-bold text-[#143D22]">
        <div className="flex items-center justify-center gap-1 rounded-xl border border-gray-100 bg-white py-2 px-1 shadow-xs">
          <Check className="h-3 w-3 text-[#1B7F3B]" aria-hidden="true" />
          <span>6 AM Stock</span>
        </div>
        <div className="flex items-center justify-center gap-1 rounded-xl border border-gray-100 bg-white py-2 px-1 shadow-xs">
          <ShieldCheck className="h-3 w-3 text-[#1B7F3B]" aria-hidden="true" />
          <span>Pay on Delivery</span>
        </div>
        <div className="flex items-center justify-center gap-1 rounded-xl border border-gray-100 bg-white py-2 px-1 shadow-xs">
          <Truck className="h-3 w-3 text-[#1B7F3B]" aria-hidden="true" />
          <span>Same-Day</span>
        </div>
      </div>

      {/* 3. Quick Filter Chips */}
      <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
        {QUICK_CHIPS.map((chip) => {
          const selected = activeChip === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setActiveChip(chip.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                selected
                  ? 'bg-[#1B7F3B] text-white shadow-xs'
                  : 'border border-gray-200 bg-white text-gray-700'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Filtered Grid View when a Quick Chip is active */}
      {activeChip !== 'all' ? (
        <section aria-label="Filtered products">
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="font-heading text-sm font-extrabold text-[#143D22]">
              {QUICK_CHIPS.find((c) => c.id === activeChip)?.label}
            </h2>
            <span className="text-xs font-semibold text-gray-500">
              {chipFilteredProducts.length} items
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
            {chipFilteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                qty={getQty(product.id)}
                onAdd={onAdd}
                onUpdateQty={onUpdateQty}
                onSelectProduct={onSelectProduct}
                isWishlisted={wishlistIds.includes(product.id)}
                onToggleWishlist={onToggleWishlist}
                outOfStockLabel={t.products.outOfStock}
                addLabel={t.app.addBtn}
                soldOutLabel={t.app.soldOut}
              />
            ))}
          </div>
        </section>
      ) : (
        <>
          {/* 4. Today's Offers Horizontal Carousel */}
          {offers && offers.length > 0 && (
            <section aria-label="Today's Offers">
              <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
                {offers.map((offer) => (
                  <div
                    key={offer.id}
                    className="min-w-[250px] flex-1 rounded-2xl bg-gradient-to-br from-[#F59E0B] to-[#EA580C] p-3.5 text-white shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold text-[#B45309] uppercase">
                        <Tag className="h-2.5 w-2.5" aria-hidden="true" />
                        {offer.badge}
                      </span>
                      <a
                        href={buildWhatsAppUrl(`Hi! I'd like to claim: ${offer.title}`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackEvent('whatsapp_click', { location: 'home_offer_card' })}
                        className="inline-flex items-center gap-1 rounded-lg bg-white/20 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs active:scale-95"
                      >
                        <MessageCircle className="h-3 w-3" aria-hidden="true" />
                        <span>Claim</span>
                      </a>
                    </div>
                    <h2 className="mt-2 font-heading text-sm font-extrabold leading-snug">
                      {offer.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-white/90">{offer.subtitle}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 4.5 Festive Spotlight Addition (e.g. Christmas / Diwali) */}
          {(() => {
            const festive = homeConfig?.festiveSection;
            const festiveItems = getFestiveProducts(products, festive);
            if (!festive?.enabled || festiveItems.length === 0) return null;
            const fTheme = THEME_STYLES[festive.theme || 'christmas'] || THEME_STYLES.christmas;

            return (
              <section
                aria-label={festive.title || 'Festive Specials'}
                className="overflow-hidden rounded-3xl border border-black/5 bg-white shadow-[0_4px_18px_rgba(0,0,0,0.04)]"
              >
                <div className={`bg-gradient-to-r ${fTheme.gradient} px-4 py-3.5 text-white`}>
                  <div className="flex items-center justify-between gap-2">
                    {festive.badge && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${fTheme.badgeBg}`}
                      >
                        {festive.badge}
                      </span>
                    )}
                    {festive.category && (
                      <button
                        type="button"
                        onClick={() => onSelectCategory(festive.category)}
                        className="ml-auto inline-flex items-center gap-0.5 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs"
                      >
                        <span>{t.app.seeAll}</span>
                        <ChevronRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <h2 className="mt-1.5 font-heading text-base font-extrabold leading-tight">
                    {festive.title || 'Festive Specials'}
                  </h2>
                  {festive.subtitle && (
                    <p className="mt-0.5 text-xs text-white/90">{festive.subtitle}</p>
                  )}
                </div>

                <div className="flex gap-2.5 overflow-x-auto p-3 no-scrollbar">
                  {festiveItems.map((product) => (
                    <div key={product.id} className="w-36 shrink-0">
                      <ProductCard
                        product={product}
                        qty={getQty(product.id)}
                        onAdd={onAdd}
                        onUpdateQty={onUpdateQty}
                        onSelectProduct={onSelectProduct}
                        isWishlisted={wishlistIds.includes(product.id)}
                        onToggleWishlist={onToggleWishlist}
                        compact
                        outOfStockLabel={t.products.outOfStock}
                        addLabel={t.app.addBtn}
                        soldOutLabel={t.app.soldOut}
                      />
                    </div>
                  ))}
                </div>
              </section>
            );
          })()}

          {/* 5. Buy Again Shelf */}
          {buyAgainProducts.length > 0 && (
            <section aria-label="Buy Again">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-heading text-base font-extrabold text-[#143D22]">
                  Buy Again
                </h2>
                <span className="text-[11px] font-semibold text-gray-500">
                  Your favorites
                </span>
              </div>

              <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
                {buyAgainProducts.map((product) => (
                  <div key={product.id} className="w-36 shrink-0">
                    <ProductCard
                      product={product}
                      qty={getQty(product.id)}
                      onAdd={onAdd}
                      onUpdateQty={onUpdateQty}
                      onSelectProduct={onSelectProduct}
                      isWishlisted={wishlistIds.includes(product.id)}
                      onToggleWishlist={onToggleWishlist}
                      compact
                      outOfStockLabel={t.products.outOfStock}
                      addLabel={t.app.addBtn}
                      soldOutLabel={t.app.soldOut}
                    />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 6. Shop by Category Grid */}
          <section aria-label="Shop by Category">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-heading text-base font-extrabold text-[#143D22]">
                {t.app.shopByCategory}
              </h2>
              <button
                type="button"
                onClick={() => onSelectCategory('All')}
                className="inline-flex items-center gap-0.5 text-xs font-bold text-[#1B7F3B]"
              >
                <span>{t.app.seeAll}</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
              {browseCategories.map((category) => {
                const catImage = sanityCategories?.find((c) => c.title === category)?.imageUrl;
                const isPng = catImage && catImage.toLowerCase().includes('.png');

                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => onSelectCategory(category)}
                    className="group flex flex-col items-center text-center transition active:scale-95"
                  >
                    <div className="flex h-22 w-full items-center justify-center overflow-hidden rounded-2xl border border-black/[0.04] bg-[#F3F6F3] shadow-[0_2px_8px_rgba(0,0,0,0.03)]">
                      {catImage ? (
                        <img
                          src={catImage}
                          alt={category}
                          loading="lazy"
                          className={`h-full w-full ${
                            isPng ? 'object-contain p-1.5' : 'object-cover'
                          }`}
                        />
                      ) : (
                        <CategoryIcon category={category} size="md" />
                      )}
                    </div>
                    <span className="mt-1.5 line-clamp-2 px-0.5 font-heading text-[11px] leading-tight font-bold text-[#143D22]">
                      {category}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 7. Configurable Horizontal Shelves */}
          {shelves.map((shelf) => {
            const shelfItems = getShelfProducts(products, shelf);
            if (shelfItems.length === 0) return null;

            return (
              <section key={shelf.id || shelf.title} aria-label={shelf.title}>
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="font-heading text-base font-extrabold text-[#143D22]">
                    {shelf.title}
                  </h2>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(shelf.category || 'All')}
                    className="inline-flex items-center gap-0.5 text-xs font-bold text-[#1B7F3B]"
                  >
                    <span>{t.app.seeAll}</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
                  {shelfItems.map((product) => (
                    <div key={product.id} className="w-36 shrink-0">
                      <ProductCard
                        product={product}
                        qty={getQty(product.id)}
                        onAdd={onAdd}
                        onUpdateQty={onUpdateQty}
                        onSelectProduct={onSelectProduct}
                        isWishlisted={wishlistIds.includes(product.id)}
                        onToggleWishlist={onToggleWishlist}
                        compact
                        outOfStockLabel={t.products.outOfStock}
                        addLabel={t.app.addBtn}
                        soldOutLabel={t.app.soldOut}
                      />
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}
