import { ChevronDown, Globe, MapPin, Search, Zap } from 'lucide-react';
import config from '../config';
import { formatAddressText } from '../utils/profile';

/**
 * Clean 3-row quick-commerce header:
 * Row 1: Brand + Same-Day pill + Language toggle
 * Row 2: Full-width Delivery Address selector
 * Row 3: Instant Search Bar
 */
export default function AppHeader({
  lang,
  setLang,
  searchQuery: _searchQuery,
  setSearchQuery: _setSearchQuery,
  showSearch = true,
  onSearchFocus,
  activeAddress,
  onOpenAddress,
  themeKey = 'default',
  isHome = false,
  t,
}) {
  const addressPreview = activeAddress
    ? `${activeAddress.label} · ${formatAddressText(activeAddress)}`
    : `${t.app.setAddress} (${config.address.city})`;

  const palette = config.themePalettes?.[themeKey] || config.themePalettes?.default || {
    top: '#1B7F3B',
    mid: '#156930',
  };

  return (
    <header
      style={{
        background: `linear-gradient(180deg, ${palette.top} 0%, ${palette.mid} 100%)`,
      }}
      className={`sticky top-0 z-40 px-4 pt-3 pb-3 text-white ${isHome ? '' : 'shadow-md'}`}
    >
      <div className="mx-auto max-w-4xl">
        {/* Row 1: Brand + Actions */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/images/logo.png"
              alt={config.businessName}
              className="h-9 w-9 shrink-0 rounded-xl border border-white/25 object-cover shadow-sm"
            />
            <div className="min-w-0">
              <div className="flex items-baseline gap-1 truncate font-heading text-[15px] leading-none font-extrabold tracking-tight">
                <span className="text-white">GreenVeg</span>
                <span className="text-[#FDE68A]">BASKET</span>
              </div>
              <div className="mt-0.5 flex items-center gap-1 text-[8.5px] font-bold tracking-[0.12em] text-white/80 uppercase">
                <Zap className="h-2.5 w-2.5 fill-[#FDE68A] text-[#FDE68A]" aria-hidden="true" />
                <span>Quality Fresh · 15–30 Min</span>
              </div>
            </div>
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

        {/* Row 3: Theme-Adaptive Luxury Search Trigger */}
        {showSearch && (
          <button
            type="button"
            onClick={onSearchFocus}
            aria-label="Search products"
            style={{ borderColor: palette.search?.border || 'rgba(255,255,255,0.65)' }}
            className="mt-2.5 flex h-11 w-full items-center justify-between gap-2 rounded-2xl border bg-white/95 pr-2.5 pl-2.5 text-left text-xs font-semibold text-gray-600 shadow-md transition active:scale-[0.995]"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                style={{
                  backgroundColor: palette.search?.bg || '#E8F5EC',
                  color: palette.search?.accent || '#144A29',
                }}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="truncate">
                {palette.search?.placeholder || t.app.searchPlaceholder}
              </span>
            </div>
            <span
              style={{
                backgroundColor: palette.search?.bg || '#E8F5EC',
                color: palette.search?.accent || '#144A29',
              }}
              className="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold"
            >
              {palette.search?.tag || 'Fresh'}
            </span>
          </button>
        )}
      </div>
    </header>
  );
}
