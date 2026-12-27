import { AlertCircle, Heart, Minus, Plus } from 'lucide-react';
import config from '../config';

/**
 * Refined Zepto/Blinkit-style product card with soft image stage, wishlist heart, and crisp ADD / stepper.
 */
export default function ProductCard({
  product,
  qty,
  onAdd,
  onUpdateQty,
  onSelectProduct,
  isWishlisted = false,
  onToggleWishlist,
  compact = false,
  outOfStockLabel = 'Out of Stock',
  addLabel = 'ADD',
  soldOutLabel = 'Sold out',
}) {
  const outOfStock = !product.inStock;

  return (
    <article
      className={`flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border bg-white transition ${
        outOfStock
          ? 'border-gray-200/80 opacity-65'
          : 'border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.04)] active:scale-[0.985]'
      }`}
    >
      <div>
        <div className="relative overflow-hidden bg-[#F5F7F5]">
          <img
            src={product.image}
            alt={`${product.name} (${product.unit})`}
            loading="lazy"
            onClick={() => onSelectProduct && onSelectProduct(product)}
            className={`w-full object-contain mix-blend-multiply ${
              onSelectProduct ? 'cursor-pointer' : ''
            } ${compact ? 'aspect-square p-2.5' : 'aspect-[4/3] p-3'}`}
          />
          {product.badge && !outOfStock && (
            <span className="absolute top-2 left-2 rounded-md bg-[#1B7F3B] px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide text-white uppercase shadow-xs">
              {product.badge}
            </span>
          )}
          {onToggleWishlist && (
            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
              className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 shadow-xs backdrop-blur-xs transition active:scale-90"
            >
              <Heart
                className={`h-3.5 w-3.5 ${
                  isWishlisted ? 'fill-rose-500 text-rose-500' : 'text-gray-400'
                }`}
                aria-hidden="true"
              />
            </button>
          )}
          {outOfStock && (
            <span className="absolute inset-x-2 bottom-2 inline-flex items-center justify-center gap-1 rounded-md bg-gray-900/85 px-1.5 py-0.5 text-[9px] font-bold text-white uppercase">
              <AlertCircle className="h-2.5 w-2.5" aria-hidden="true" />
              {outOfStockLabel}
            </span>
          )}
        </div>

        <div
          onClick={() => onSelectProduct && onSelectProduct(product)}
          className={`px-2.5 pt-2 ${onSelectProduct ? 'cursor-pointer' : ''}`}
        >
          <span className="inline-block max-w-full truncate rounded bg-[#F2F5F2] px-1.5 py-0.5 text-[10px] font-semibold text-gray-500">
            {product.unit}
          </span>
          <h3 className="mt-1 h-[2.25rem] overflow-hidden line-clamp-2 font-heading text-[13px] leading-[1.125rem] font-bold text-[#143D22]">
            {product.name}
          </h3>
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between gap-1.5 px-2.5 pb-2.5 pt-2">
        <div className="flex items-baseline gap-1">
          <span className="font-heading text-sm font-extrabold text-[#143D22] sm:text-base">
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

        {outOfStock ? (
          <span className="rounded-lg bg-gray-100 px-2 py-1 text-[10px] font-semibold text-gray-400">
            {soldOutLabel}
          </span>
        ) : qty === 0 ? (
          <button
            type="button"
            onClick={() => onAdd(product)}
            aria-label={`Add ${product.name}`}
            className="inline-flex min-h-[32px] items-center justify-center rounded-xl border border-[#1B7F3B] bg-[#E8F5EC] px-3.5 py-1 text-xs font-extrabold text-[#1B7F3B] transition active:scale-95 hover:bg-[#1B7F3B] hover:text-white"
          >
            {addLabel}
          </button>
        ) : (
          <div className="inline-flex min-h-[32px] items-center rounded-xl bg-[#1B7F3B] text-white shadow-xs">
            <button
              type="button"
              onClick={() => onUpdateQty(product.id, qty - 1)}
              aria-label={`Decrease ${product.name} quantity`}
              className="flex h-8 w-7 items-center justify-center rounded-l-xl active:bg-[#14632D]"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[18px] text-center text-xs font-extrabold">{qty}</span>
            <button
              type="button"
              onClick={() => onUpdateQty(product.id, qty + 1)}
              aria-label={`Increase ${product.name} quantity`}
              className="flex h-8 w-7 items-center justify-center rounded-r-xl active:bg-[#14632D]"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
