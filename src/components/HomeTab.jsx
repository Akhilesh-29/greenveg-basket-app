import { useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Minus,
  Plus,
  RefreshCw,
  Sparkles,
  Tag,
  Truck,
} from 'lucide-react';
import config from '../config';
import { ORDER_STATUS_BADGE } from '../utils/orders';
import CategoryIcon from './CategoryIcon';
import HeroEffects from './HeroEffects';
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

  const dealsCfg = {
    ...(config.dealsDefaults || {}),
    ...(homeConfig?.dealsSection || {}),
  };
  const dealsProducts = useMemo(() => {
    if (!dealsCfg.enabled) return [];
    const limit = dealsCfg.limit || 8;
    if (Array.isArray(dealsCfg.productIds) && dealsCfg.productIds.length > 0) {
      const idSet = new Set(dealsCfg.productIds);
      const picked = products.filter((p) => p.inStock && idSet.has(p.id));
      if (picked.length > 0) return picked.slice(0, limit);
    }
    const maxP = dealsCfg.maxPrice ?? 60;
    return products.filter((p) => p.inStock && p.price <= maxP).slice(0, limit);
  }, [products, dealsCfg.enabled, dealsCfg.limit, dealsCfg.maxPrice, dealsCfg.productIds]);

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
  const palette =
    config.themePalettes?.[theme.key] ||
    config.themePalettes?.default || {
      top: '#1B7F3B',
      mid: '#166A31',
      bottom: '#0F4C22',
      cardBg: 'rgba(13, 61, 28, 0.85)',
      badgeBg: 'bg-amber-300 text-[#143D22]',
      pillBg: 'bg-[#22C55E] text-[#0D3D1C]',
      decor: null,
    };

  const shelves =
    Array.isArray(homeConfig?.shelves) && homeConfig.shelves.length > 0
      ? homeConfig.shelves
      : config.homeShelves;

  const bentoCards =
    Array.isArray(homeConfig?.bentoCards) && homeConfig.bentoCards.length > 0
      ? homeConfig.bentoCards.slice(0, 5)
      : config.bentoDefaults || [];
  // When a Sanity homeTheme document exists, respect its toggle strictly (unset/false = OFF, true = ON)
  const showBento =
    (homeConfig ? homeConfig.showBento === true : true) && bentoCards.length > 0;

  const browseCategories = categories.filter((c) => c !== 'All');
  const activeBadge = activeOrder
    ? ORDER_STATUS_BADGE[activeOrderStatus || activeOrder.status || 'pending'] ||
      ORDER_STATUS_BADGE.pending
    : null;

  const getCategoryImage = (catName) =>
    sanityCategories?.find((c) => c.title === catName)?.imageUrl || null;

  return (
    <div className="mx-auto max-w-4xl pb-28">
      {/* UNIFIED SEAMLESS HEADER-TO-HERO CANVAS */}
      <div
        style={{
          background: `linear-gradient(180deg, ${palette.mid} 0%, ${palette.bottom} 100%)`,
        }}
        className="relative overflow-hidden rounded-b-[28px] px-3 pt-1 pb-5 text-white shadow-md"
      >
        <HeroEffects mode={theme.animationStyle || 'auto'} particles={palette.particles} />

        {/* Larger Flagship Horizontal Category Strip */}
        <div className="relative z-10 flex items-start gap-2.5 overflow-x-auto px-0.5 pt-1 pb-1.5 no-scrollbar">
          {['All', ...browseCategories].map((cat) => {
            const isAll = cat === 'All';
            const active = isAll ? activeChip === 'all' : activeChip === cat;
            const img = isAll ? null : getCategoryImage(cat);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  if (isAll) {
                    setActiveChip('all');
                  } else {
                    onSelectCategory(cat);
                  }
                }}
                className="flex w-[74px] shrink-0 flex-col items-center gap-1.5 transition active:scale-95"
              >
                <div
                  className={`flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border transition ${
                    active
                      ? 'border-[#F5C451] bg-white shadow-[0_8px_20px_rgba(245,196,81,0.35)] -translate-y-0.5'
                      : 'border-white/25 bg-white/15 backdrop-blur-xs shadow-sm'
                  }`}
                >
                  {img ? (
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <CategoryIcon category={cat} size="md" />
                  )}
                </div>
                <span
                  className={`line-clamp-2 text-center text-[11px] leading-tight ${
                    active ? 'font-extrabold text-[#FDE68A]' : 'font-bold text-white/90'
                  }`}
                >
                  {cat}
                </span>
              </button>
            );
          })}
        </div>

        {/* Flagship Luxury Hero Banner */}
        <section
          aria-label="Store Highlights"
          style={palette.heroOverlay ? { background: palette.heroOverlay } : undefined}
          className="relative z-10 mt-2.5 overflow-hidden rounded-3xl border border-white/25 bg-gradient-to-br from-white/15 via-black/15 to-black/35 p-4 shadow-lg backdrop-blur-sm"
        >
          {/* Golden shimmer sweep */}
          <div
            className="pointer-events-none absolute top-0 h-full w-2/3"
            style={{
              background:
                'linear-gradient(105deg, transparent, rgba(255,255,255,0.14), transparent)',
              animation: 'gvb-shimmer 5.5s ease-in-out infinite',
            }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -top-8 -right-8 h-32 w-32 rounded-full bg-amber-300/15 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide uppercase shadow-xs ${palette.badgeBg}`}
                >
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  {theme.badge}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white/95">
                  ⚡ 15–30 min
                </span>
              </div>
              <h1 className="mt-2 font-heading text-lg leading-tight font-extrabold tracking-tight text-white sm:text-xl">
                {theme.title}
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-white/85">{theme.subtitle}</p>

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectCategory('All')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-extrabold text-[#143D22] shadow-sm transition active:scale-95"
                >
                  <span>Shop Fresh</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                {onRefreshCatalog && (
                  <button
                    type="button"
                    onClick={onRefreshCatalog}
                    disabled={refreshing}
                    aria-label="Refresh stock and prices"
                    title="Refresh stock and prices"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-xs transition active:scale-95 disabled:opacity-60"
                  >
                    {justRefreshed ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                )}
              </div>
            </div>

            <div
              className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl border border-white/25 bg-white/10 text-center shadow-inner"
              style={{ animation: 'gvb-bob 3.2s ease-in-out infinite' }}
              aria-hidden="true"
            >
              <span className="text-3xl leading-none">{palette.emblemIcon || '🥬'}</span>
              <span className="mt-1 text-[8.5px] font-extrabold tracking-wider text-[#FDE68A] uppercase">
                {palette.emblemTag || 'Farm Fresh'}
              </span>
            </div>
          </div>
        </section>

        {/* 5-Card Bento Showcase Grid */}
        {showBento && (
          <div className="relative z-10 mt-3 grid grid-cols-3 gap-2">
            {bentoCards.map((card, idx) => {
              const isTall = idx === 0;
              const imgUrl = card.imageUrl || (card.category ? getCategoryImage(card.category) : null);
              return (
                <button
                  key={`${card.title}-${idx}`}
                  type="button"
                  onClick={() => onSelectCategory(card.category || 'All')}
                  style={{ backgroundColor: palette.cardBg }}
                  className={`flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 p-2.5 text-center transition active:scale-95 ${
                    isTall ? 'row-span-2 min-h-[180px]' : 'min-h-[86px]'
                  }`}
                >
                  <div>
                    {card.pill && (
                      <span
                        className={`inline-block rounded-md px-1.5 py-0.5 text-[9px] font-extrabold ${palette.pillBg}`}
                      >
                        {card.pill}
                      </span>
                    )}
                    <div
                      className={`mt-1 leading-tight font-extrabold text-white ${
                        isTall ? 'text-xs' : 'text-[11px]'
                      }`}
                    >
                      {card.title}
                    </div>
                  </div>

                  <div className="my-1 flex items-center justify-center">
                    {imgUrl ? (
                      <img
                        src={imgUrl}
                        alt={card.title}
                        loading="lazy"
                        className={`rounded-xl object-contain ${
                          isTall ? 'h-20 w-20' : 'h-10 w-10'
                        }`}
                      />
                    ) : (
                      <span className={isTall ? 'text-4xl' : 'text-2xl'}>
                        {card.emoji || '🥬'}
                      </span>
                    )}
                  </div>

                  {card.subtitle && (
                    <div className="text-[10px] font-semibold text-white/80">
                      {card.subtitle}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-4 px-3 pt-4">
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

        {/* Quick Filter Chips */}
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

        {/* BEST DEALS Shelf (Flagship Floating + & Green Price Pill) */}
        {activeChip === 'all' && dealsProducts.length > 0 && (
          <section aria-label={dealsCfg.title || 'BEST DEALS'}>
            <div className="mb-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="font-heading text-base font-black tracking-tight text-[#143D22]">
                  {dealsCfg.title || 'BEST DEALS'}
                </h2>
                {dealsCfg.tag && (
                  <span className="-rotate-2 rounded-md bg-[#1B7F3B] px-2 py-0.5 text-[10px] font-extrabold text-white">
                    {dealsCfg.tag}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveChip('under50')}
                className="inline-flex items-center gap-0.5 text-xs font-bold text-[#1B7F3B]"
              >
                <span>{t.app.seeAll}</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
              {dealsProducts.map((product) => {
                const qty = getQty(product.id);
                return (
                  <div
                    key={product.id}
                    className="flex w-32 shrink-0 flex-col justify-between rounded-2xl border border-gray-100 bg-white p-2 shadow-[0_2px_10px_rgba(0,0,0,0.03)]"
                  >
                    <div className="relative h-24 overflow-hidden rounded-xl bg-[#F5F7F5]">
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        onClick={() => onSelectProduct && onSelectProduct(product)}
                        className="h-full w-full cursor-pointer object-contain p-1.5 mix-blend-multiply"
                      />
                      {product.badge && (
                        <span className="absolute top-1.5 left-1.5 rounded-md bg-white/95 px-1.5 py-0.5 text-[8px] font-extrabold text-[#143D22] shadow-xs">
                          {product.badge}
                        </span>
                      )}
                      {qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => onAdd(product)}
                          aria-label={`Add ${product.name}`}
                          className="absolute right-1.5 bottom-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#1B7F3B] text-white shadow-md active:scale-90"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      ) : (
                        <div className="absolute right-1.5 bottom-1.5 flex items-center rounded-full bg-[#1B7F3B] px-1 text-[10px] font-bold text-white shadow-md">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, qty - 1)}
                            className="px-1 py-1"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="px-1">{qty}</span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, qty + 1)}
                            className="px-1 py-1"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectProduct && onSelectProduct(product)}
                      className="mt-2 text-left"
                    >
                      <div className="line-clamp-1 font-heading text-xs font-bold text-[#143D22]">
                        {product.name}
                      </div>
                      <div className="text-[10px] text-gray-400">{product.unit}</div>
                      <div className="mt-1 flex items-center gap-1.5">
                        <span className="rounded-md bg-[#1B7F3B] px-2 py-0.5 text-[11px] font-extrabold text-white">
                          {config.currencySymbol}
                          {product.price}
                        </span>
                        {product.mrp && product.mrp > product.price && (
                          <span className="text-[10px] text-gray-400 line-through">
                            {config.currencySymbol}
                            {product.mrp}
                          </span>
                        )}
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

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
                      <button
                        type="button"
                        onClick={() => onSelectCategory('All')}
                        className="inline-flex items-center gap-1 rounded-lg bg-white/20 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs active:scale-95"
                      >
                        <span>Shop Now</span>
                        <ChevronRight className="h-3 w-3" aria-hidden="true" />
                      </button>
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
    </div>
  );
}
