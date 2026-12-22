import { ChevronDown, Globe, MapPin, MessageCircle, Search, Sprout, Zap } from 'lucide-react';
import config from '../config';
import { formatAddressText } from '../utils/profile';
import { buildWhatsAppUrl, getQuickOrderMessage } from '../utils/whatsapp';
import { trackEvent } from '../utils/analytics';

/**
 * Clean 3-row quick-commerce header:
 * Row 1: Brand + Same-Day pill + Language & WhatsApp
 * Row 2: Full-width Delivery Address selector
 * Row 3: Instant Search Bar
 */
export default function AppHeader({
  lang,
  setLang,
  searchQuery,
  setSearchQuery,
  showSearch = true,
  onSearchFocus,
  activeAddress,
  onOpenAddress,
  t,
}) {
  const addressPreview = activeAddress
    ? `${activeAddress.label} · ${formatAddressText(activeAddress)}`
    : `${t.app.setAddress} (${config.address.city})`;

  return (
    <header className="sticky top-0 z-40 bg-gradient-to-b from-[#1B7F3B] to-[#156930] px-4 pt-3 pb-3 text-white shadow-md">
      <div className="mx-auto max-w-4xl">
        {/* Row 1: Brand + Actions */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15 text-amber-300">
              <Sprout className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="truncate font-heading text-[13px] font-extrabold tracking-tight text-white">
              {config.businessName}
            </span>
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-[8px] font-extrabold tracking-wide text-[#143D22] uppercase">
              <Zap className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
              Same-Day
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'kn' : 'en')}
              aria-label="Toggle language"
              className="inline-flex h-7 items-center gap-1 rounded-full bg-white/15 px-2.5 text-[11px] font-bold text-white transition active:scale-95"
            >
              <Globe className="h-3 w-3" aria-hidden="true" />
              <span>{lang === 'en' ? 'EN' : 'ಕನ್ನಡ'}</span>
            </button>

            <a
              href={buildWhatsAppUrl(getQuickOrderMessage())}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('whatsapp_click', { location: 'app_header' })}
              aria-label="Chat on WhatsApp"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#1B7F3B] shadow-xs transition active:scale-95"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Row 2: Full-width Delivery Address Bar */}
        <button
          type="button"
          onClick={onOpenAddress}
          className="mt-2 flex w-full items-center gap-1.5 rounded-xl bg-black/15 px-3 py-1.5 text-left text-xs text-white/95 transition active:bg-black/25"
        >
          <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate font-medium">{addressPreview}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-white/80" aria-hidden="true" />
        </button>

        {/* Row 3: Instant Search Trigger */}
        {showSearch && (
          <button
            type="button"
            onClick={onSearchFocus}
            aria-label="Search products"
            className="mt-2.5 flex h-10 w-full items-center gap-2.5 rounded-xl bg-white px-3.5 text-left text-sm font-medium text-gray-400 shadow-sm transition active:scale-[0.995]"
          >
            <Search className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
            <span className="truncate">{t.app.searchPlaceholder}</span>
          </button>
        )}
      </div>
    </header>
  );
}
