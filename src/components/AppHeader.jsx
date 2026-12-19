import { Globe, MapPin, MessageCircle, Search, X, Zap } from 'lucide-react';
import config from '../config';
import { buildWhatsAppUrl, getQuickOrderMessage } from '../utils/whatsapp';
import { trackEvent } from '../utils/analytics';

/**
 * Zepto/Blinkit-style compact sticky app header with delivery badge,
 * store location, language switcher, and instant search bar.
 */
export default function AppHeader({
  lang,
  setLang,
  searchQuery,
  setSearchQuery,
  showSearch = true,
  onSearchFocus,
}) {
  return (
    <header className="sticky top-0 z-40 bg-gradient-to-b from-[#1B7F3B] to-[#166B31] px-4 pt-3 pb-3 text-white shadow-sm">
      <div className="mx-auto max-w-4xl">
        {/* Top Row: Delivery Promise + Location + Actions */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-[#143D22] uppercase">
                <Zap className="h-3 w-3 fill-current" aria-hidden="true" />
                Fresh Same-Day
              </span>
              <span className="truncate font-heading text-sm font-extrabold tracking-tight text-white">
                {config.businessName}
              </span>
            </div>
            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-white/85">
              <MapPin className="h-3 w-3 shrink-0 text-amber-300" aria-hidden="true" />
              <span className="truncate">
                {config.address.line2}, {config.address.city}
              </span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'kn' : 'en')}
              aria-label="Toggle language"
              className="inline-flex h-8 items-center gap-1 rounded-full bg-white/15 px-2.5 text-[11px] font-bold text-white backdrop-blur-xs transition active:scale-95"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lang === 'en' ? 'EN' : 'ಕನ್ನಡ'}</span>
            </button>

            <a
              href={buildWhatsAppUrl(getQuickOrderMessage())}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('whatsapp_click', { location: 'app_header' })}
              aria-label="Chat on WhatsApp"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#1B7F3B] shadow-xs transition active:scale-95"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Second Row: Instant Search Bar */}
        {showSearch && (
          <div className="relative mt-2.5">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-400"
              aria-hidden="true"
            />
            <input
              type="search"
              enterKeyHint="search"
              value={searchQuery}
              onFocus={onSearchFocus}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur();
              }}
              placeholder='Search "tomatoes", "palak", "milk"...'
              aria-label="Search products"
              className="h-10 w-full rounded-xl bg-white py-2 pr-9 pl-10 text-sm font-medium text-gray-900 shadow-xs placeholder:text-gray-400 focus:ring-2 focus:ring-amber-300 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-gray-100 text-gray-500"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
