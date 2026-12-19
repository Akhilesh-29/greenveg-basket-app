import { MessageCircle, ShoppingBasket } from 'lucide-react';
import { buildWhatsAppUrl, getQuickOrderMessage } from '../utils/whatsapp';
import { trackEvent } from '../utils/analytics';

export default function FloatingWhatsApp({ basketCount }) {
  return (
    <div className="fixed right-4 bottom-4 z-50 flex items-center gap-2 sm:right-6 sm:bottom-6">
      {basketCount > 0 && (
        <a
          href="#order-basket"
          className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[#1B7F3B]/30 bg-white px-4 py-2.5 text-sm font-bold text-[#1B7F3B] shadow-lg transition hover:bg-[#E8F5EC]"
          aria-label={`View order basket (${basketCount} items)`}
        >
          <ShoppingBasket className="h-4 w-4" aria-hidden="true" />
          <span>Basket ({basketCount})</span>
        </a>
      )}

      <a
        href={buildWhatsAppUrl(getQuickOrderMessage())}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent('whatsapp_click', { location: 'sticky_floating' })}
        className="inline-flex min-h-[50px] items-center gap-2 rounded-full bg-[#1B7F3B] px-5 py-3 text-sm font-bold text-white shadow-xl shadow-[#1B7F3B]/30 transition hover:scale-105 hover:bg-[#14632D]"
        aria-label="Order on WhatsApp"
      >
        <MessageCircle className="h-5 w-5" aria-hidden="true" />
        <span>Order on WhatsApp</span>
      </a>
    </div>
  );
}
