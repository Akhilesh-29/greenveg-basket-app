import {
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Store,
  Truck,
} from 'lucide-react';
import config from '../config';
import { buildWhatsAppUrl, getQuickOrderMessage } from '../utils/whatsapp';
import { trackEvent } from '../utils/analytics';
import FaqSection from './FaqSection';

/**
 * Store & Info tab: quick contact actions, delivery zones, pickup map, and FAQs.
 */
export default function StoreTab() {
  return (
    <div className="mx-auto max-w-4xl space-y-4 px-3 pt-4 pb-28">
      {/* Quick Contact Actions */}
      <div className="grid grid-cols-3 gap-2.5">
        <a
          href={config.phoneHref}
          className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-gray-200 bg-white p-3.5 text-center shadow-xs active:scale-95"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#1B7F3B]">
            <Phone className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-xs font-bold text-[#143D22]">Call Store</span>
        </a>

        <a
          href={buildWhatsAppUrl(getQuickOrderMessage())}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent('whatsapp_click', { location: 'store_tab' })}
          className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-gray-200 bg-white p-3.5 text-center shadow-xs active:scale-95"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#1B7F3B]">
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-xs font-bold text-[#143D22]">WhatsApp</span>
        </a>

        <a
          href={config.googleMapsLink}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-gray-200 bg-white p-3.5 text-center shadow-xs active:scale-95"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#1B7F3B]">
            <MapPin className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-xs font-bold text-[#143D22]">Directions</span>
        </a>
      </div>

      {/* Delivery & Pickup Card */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-2.5">
          <Truck className="h-5 w-5 text-[#1B7F3B]" aria-hidden="true" />
          <h2 className="font-heading text-base font-extrabold text-[#143D22]">
            Delivery &amp; Pickup
          </h2>
        </div>

        <div className="mt-3 space-y-2 text-xs text-gray-700">
          <p className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0 text-[#1B7F3B]" aria-hidden="true" />
            <span>
              <strong>Store Hours:</strong> {config.timings.storeHours}
            </span>
          </p>
          <p className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#1B7F3B]" aria-hidden="true" />
            <span>
              <strong>Free Delivery:</strong> Orders {config.currencySymbol}
              {config.freeDeliveryThreshold}+ (Min {config.currencySymbol}
              {config.minimumOrder}, else {config.currencySymbol}
              {config.deliveryCharge})
            </span>
          </p>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {config.deliveryAreas.map((area) => (
            <span
              key={area}
              className="rounded-full bg-[#E8F5EC] px-2.5 py-1 text-[11px] font-semibold text-[#143D22]"
            >
              {area}
            </span>
          ))}
        </div>
      </div>

      {/* Store Location & Map */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Store className="h-5 w-5 text-[#1B7F3B]" aria-hidden="true" />
            <h2 className="font-heading text-base font-extrabold text-[#143D22]">
              Store Pickup Location
            </h2>
          </div>
          <a
            href={config.googleMapsLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#1B7F3B]"
          >
            <span>Open Maps</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-gray-600">{config.address.full}</p>

        <div className="mt-3 overflow-hidden rounded-xl border border-gray-200">
          <iframe
            title="GREENVEG BASKET Store Location"
            src={config.googleMapsEmbedUrl}
            className="h-44 w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
      </div>

      {/* FAQs */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <FaqSection />
      </div>
    </div>
  );
}
