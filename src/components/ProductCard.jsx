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
      className={`flex flex-col justify-between overflow-hidden rounded-2xl border bg-white p-2.5 transition ${
        outOfStock
          ? 'border-gray-200/80 opacity-65'
          : 'border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.03)] active:scale-[0.985]'
      }`}
    >
      <div>
        <div className="relative overflow-hidden rounded-xl bg-[#F6F8F6] ring-1 ring-black/[0.03]">
          <img
            src={product.image}
            alt={`${product.name} (${product.unit})`}
            loading="lazy"
            onClick={() => onSelectProduct && onSelectProduct(product)}
            className={`w-full object-cover ${onSelectProduct ? 'cursor-pointer' : ''} ${
              compact ? 'aspect-square' : 'aspect-[4/3]'
            }`}
          />
          {product.badge && !outOfStock && (
            <span className="absolute top-1.5 left-1.5 rounded-md bg-[#1B7F3B] px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide text-white uppercase shadow-xs">
              {product.badge}
            </span>
          )}
          {onToggleWishlist && (
            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
              className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 shadow-xs backdrop-blur-xs transition active:scale-90"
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
            <span className="absolute inset-x-1.5 bottom-1.5 inline-flex items-center justify-center gap-1 rounded-md bg-gray-900/85 px-1.5 py-0.5 text-[9px] font-bold text-white uppercase">
              <AlertCircle className="h-2.5 w-2.5" aria-hidden="true" />
              {outOfStockLabel}
            </span>
          )}
        </div>

        <div
          onClick={() => onSelectProduct && onSelectProduct(product)}
          className={`mt-2 px-0.5 ${onSelectProduct ? 'cursor-pointer' : ''}`}
        >
          <h3 className="line-clamp-2 font-heading text-xs leading-snug font-bold text-[#143D22] sm:text-sm">
            {product.name}
          </h3>
          <span className="mt-1 inline-block rounded-md bg-[#F4F6F4] px-1.5 py-0.5 text-[10px] font-semibold text-gray-600">
            {product.unit}
          </span>
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-1.5 px-0.5 pt-1">
        <span className="font-heading text-sm font-extrabold text-[#143D22] sm:text-base">
          {config.currencySymbol}
          {product.price}
        </span>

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
