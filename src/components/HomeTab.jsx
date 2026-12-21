import { Check, ChevronRight, MessageCircle, RefreshCw, Sparkles, Tag, Truck } from 'lucide-react';
import config from '../config';
import { ORDER_STATUS_BADGE } from '../utils/orders';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { trackEvent } from '../utils/analytics';
import CategoryIcon from './CategoryIcon';
import ProductCard from './ProductCard';

/**
 * Zepto/Blinkit-style Home feed: offers carousel, category tiles, and fresh picks.
 */
export default function HomeTab({
  products,
  categories,
  offers,
  basket,
  searchQuery,
  onAdd,
  onUpdateQty,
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
  t,
}) {
  const getQty = (id) => basket.find((item) => item.id === id)?.quantity || 0;

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const isSearching = trimmedQuery.length > 0;

  const filteredProducts = isSearching
    ? products.filter(
        (item) =>
          item.name.toLowerCase().includes(trimmedQuery) ||
          (item.category || '').toLowerCase().includes(trimmedQuery) ||
          (item.subcategory || '').toLowerCase().includes(trimmedQuery)
      )
    : products;

  if (isSearching) {
    return (
      <div className="mx-auto max-w-4xl px-3 pt-3 pb-28">
        <p className="mb-3 text-xs font-semibold text-gray-500">
          Showing <strong className="text-[#143D22]">{filteredProducts.length}</strong> result
          {filteredProducts.length === 1 ? '' : 's'} for &ldquo;{searchQuery.trim()}&rdquo;
        </p>

        {filteredProducts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
            {t.products.noResults}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                qty={getQty(product.id)}
                onAdd={onAdd}
                onUpdateQty={onUpdateQty}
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

  const browseCategories = categories.filter((c) => c !== 'All');
  const activeBadge = activeOrder
    ? ORDER_STATUS_BADGE[activeOrderStatus || activeOrder.status || 'pending'] ||
      ORDER_STATUS_BADGE.pending
    : null;

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-3 pt-3 pb-28">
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

      {/* Today's Offers Horizontal Carousel */}
      {offers && offers.length > 0 && (
        <section aria-label="Today's Offers">
          <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
            {offers.map((offer) => (
              <div
                key={offer.id}
                className="min-w-[260px] flex-1 rounded-2xl bg-gradient-to-br from-[#F59E0B] to-[#EA580C] p-4 text-white shadow-sm"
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
                <p className="mt-1 text-xs text-white/90">{offer.subtitle}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Availability Strip */}
      <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
        <Sparkles className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
        <p className="line-clamp-2 font-medium">{config.todaysAvailabilityNote}</p>
      </div>

      {/* Buy Again (Frequently Ordered Items) */}
      {buyAgainProducts.length > 0 && (
        <section aria-label="Buy Again">
          <div className="mb-2.5 flex items-center justify-between">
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

      {/* Shop by Category Grid */}
      <section aria-label="Shop by Category">
        <div className="mb-2.5 flex items-center justify-between">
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

        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
          {browseCategories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => onSelectCategory(category)}
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-gray-100 bg-white p-3 text-center shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition active:scale-95"
            >
              <CategoryIcon category={category} />
              <span className="line-clamp-2 text-[11px] leading-tight font-bold text-[#143D22]">
                {category}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Fresh Picks Product Grid */}
      <section aria-label="Fresh Picks">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h2 className="font-heading text-base font-extrabold text-[#143D22]">
            {t.app.freshPicks}
          </h2>

          <div className="flex items-center gap-2">
            {onRefreshCatalog && (
              <button
                type="button"
                onClick={onRefreshCatalog}
                disabled={refreshing}
                className="inline-flex items-center gap-1 rounded-full border border-[#1B7F3B]/25 bg-white px-2.5 py-1 text-[11px] font-bold text-[#1B7F3B] transition active:scale-95 disabled:opacity-60"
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
            <span className="text-xs font-semibold text-gray-500">
              {products.length} items
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              qty={getQty(product.id)}
              onAdd={onAdd}
              onUpdateQty={onUpdateQty}
              isWishlisted={wishlistIds.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              outOfStockLabel={t.products.outOfStock}
              addLabel={t.app.addBtn}
              soldOutLabel={t.app.soldOut}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
