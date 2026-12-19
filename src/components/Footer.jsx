import {
  ShoppingBasket,
  MessageCircle,
  Phone,
  MapPin,
  Clock,
} from 'lucide-react';
import config from '../config';
import { buildWhatsAppUrl, getQuickOrderMessage } from '../utils/whatsapp';
import { trackEvent } from '../utils/analytics';

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {

  return (
    <footer id="contact" className="bg-[#143D22] text-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid gap-8 md:grid-cols-12">
          {/* Brand */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B7F3B] text-white">
                <ShoppingBasket className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-heading text-lg font-extrabold tracking-tight">
                {config.businessName}
              </span>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/80">
              Your trusted neighborhood store for farm-fresh fruits, vegetables, leafy greens,
              dairy, and daily home essentials. Order in seconds on WhatsApp.
            </p>

            <a
              href={buildWhatsAppUrl(getQuickOrderMessage())}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('whatsapp_click', { location: 'footer' })}
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1B7F3B] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#229647]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>

          {/* Contact Details */}
          <div className="space-y-3 md:col-span-4">
            <h3 className="font-heading text-sm font-bold tracking-wider text-[#FDE68A] uppercase">
              Contact &amp; Store Info
            </h3>
            <p className="flex items-start gap-2.5 text-sm text-white/85">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#4ADE80]" aria-hidden="true" />
              <span>{config.address.full}</span>
            </p>
            <p className="flex items-center gap-2.5 text-sm text-white/85">
              <Phone className="h-4 w-4 shrink-0 text-[#4ADE80]" aria-hidden="true" />
              <a href={config.phoneHref} className="hover:underline">
                {config.phoneDisplay}
              </a>
            </p>
            <p className="flex items-center gap-2.5 text-sm text-white/85">
              <Clock className="h-4 w-4 shrink-0 text-[#4ADE80]" aria-hidden="true" />
              <span>{config.timings.storeHours}</span>
            </p>
          </div>

          {/* Quick Links & Social */}
          <div className="space-y-3 md:col-span-3">
            <h3 className="font-heading text-sm font-bold tracking-wider text-[#FDE68A] uppercase">
              Quick Links
            </h3>
            <ul className="space-y-2 text-sm text-white/80">
              <li>
                <a href="#products" className="hover:text-white hover:underline">
                  Fresh Products
                </a>
              </li>
              <li>
                <a href="#how-to-order" className="hover:text-white hover:underline">
                  How to Order
                </a>
              </li>
              <li>
                <a href="#delivery-pickup" className="hover:text-white hover:underline">
                  Delivery &amp; Pickup
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-white hover:underline">
                  FAQs
                </a>
              </li>
            </ul>

            {(config.socialLinks.instagram || config.socialLinks.facebook) && (
              <div className="flex gap-3 pt-2">
                {config.socialLinks.instagram && (
                  <a
                    href={config.socialLinks.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                    </svg>
                  </a>
                )}
                {config.socialLinks.facebook && (
                  <a
                    href={config.socialLinks.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                    </svg>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="mt-10 border-t border-white/15 pt-6 text-center text-xs text-white/65">
          &copy; {CURRENT_YEAR} {config.businessName}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
