import { ArrowRight, ShoppingBag } from 'lucide-react';
import config from '../config';

/**
 * Zepto/Blinkit-style floating cart summary pill above the bottom nav.
 */
export default function FloatingCartBar({ basketCount, subtotal, onOpenBasket, t }) {
  if (basketCount === 0) return null;

  const remaining = `${config.currencySymbol}${config.freeDeliveryThreshold - subtotal}`;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[64px] z-[45] px-3">
      <div className="mx-auto max-w-4xl">
        <button
          type="button"
          onClick={onOpenBasket}
          className="pointer-events-auto flex w-full items-center justify-between rounded-2xl bg-[#1B7F3B] px-4 py-3 text-white shadow-xl shadow-[#1B7F3B]/30 transition active:scale-[0.98]"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="text-left">
              <p className="text-xs font-extrabold tracking-wide uppercase">
                {basketCount} {basketCount === 1 ? 'Item' : 'Items'} | {config.currencySymbol}
                {subtotal}
              </p>
              <p className="text-[11px] text-white/85">
                {subtotal >= config.freeDeliveryThreshold
                  ? t.app.freeDeliveryUnlocked
                  : t.app.addForFreeDelivery.replace('{amount}', remaining)}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-extrabold">
            <span>{t.app.viewBasket}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </button>
      </div>
    </div>
  );
}
