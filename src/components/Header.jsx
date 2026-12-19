import { useState } from 'react';
import { Menu, X, ShoppingBasket, MessageCircle, Globe } from 'lucide-react';
import config from '../config';
import { buildWhatsAppUrl, getQuickOrderMessage } from '../utils/whatsapp';
import { trackEvent } from '../utils/analytics';

export default function Header({ basketCount, lang, setLang, t }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: '#products', label: t.nav.products },
    { href: '#how-to-order', label: t.nav.howToOrder },
    { href: '#delivery-pickup', label: t.nav.deliveryPickup },
    { href: '#contact', label: t.nav.contact },
  ];

  const handleWhatsAppClick = () => {
    trackEvent('whatsapp_click', { location: 'header' });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#1B7F3B]/10 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Logo */}
        <a
          href="#"
          className="flex items-center gap-2.5 text-[#1B7F3B] focus:outline-none"
          aria-label={config.businessName}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B7F3B] text-white shadow-sm">
            <ShoppingBasket className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-heading text-base font-extrabold tracking-tight text-[#143D22] sm:text-lg">
            {config.businessName}
          </span>
        </a>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-[#374151] transition-colors hover:text-[#1B7F3B]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Language Toggle */}
          <button
            type="button"
            onClick={() => setLang(lang === 'en' ? 'kn' : 'en')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-gray-200 bg-[#FAFAF7] px-2.5 py-1.5 text-xs font-semibold text-gray-700 transition hover:border-[#1B7F3B]/40 hover:text-[#1B7F3B]"
            aria-label="Toggle language"
            title="Switch language (English / ಕನ್ನಡ)"
          >
            <Globe className="h-3.5 w-3.5 text-[#1B7F3B]" aria-hidden="true" />
            <span>{lang === 'en' ? 'EN' : 'ಕನ್ನಡ'}</span>
          </button>

          {/* Basket Jump Button */}
          <a
            href="#order-basket"
            className="relative inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#1B7F3B]/25 bg-[#E8F5EC] px-3 py-1.5 text-xs font-semibold text-[#1B7F3B] transition hover:bg-[#1B7F3B]/15"
            aria-label={`${t.nav.basket} (${basketCount} items)`}
          >
            <ShoppingBasket className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t.nav.basket}</span>
            {basketCount > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#1B7F3B] px-1.5 text-[11px] font-bold text-white">
                {basketCount}
              </span>
            )}
          </a>

          {/* Primary WhatsApp CTA */}
          <a
            href={buildWhatsAppUrl(getQuickOrderMessage())}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleWhatsAppClick}
            className="hidden min-h-[42px] items-center gap-2 rounded-xl bg-[#1B7F3B] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#14632D] sm:inline-flex"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>{t.nav.orderOnWhatsApp}</span>
          </a>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 text-gray-700 md:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-gray-100 bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-2" aria-label="Mobile navigation">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-base font-medium text-gray-800 hover:bg-[#E8F5EC] hover:text-[#1B7F3B]"
              >
                {link.label}
              </a>
            ))}
            <a
              href={buildWhatsAppUrl(getQuickOrderMessage())}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                handleWhatsAppClick();
                setMobileOpen(false);
              }}
              className="mt-2 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#1B7F3B] px-4 py-3 text-base font-semibold text-white"
            >
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
              <span>{t.nav.orderOnWhatsApp}</span>
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
