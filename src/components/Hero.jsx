import { MessageCircle, ArrowDown, Leaf, Truck, Store, BadgeIndianRupee } from 'lucide-react';
import config from '../config';
import { buildWhatsAppUrl, getQuickOrderMessage } from '../utils/whatsapp';
import { trackEvent } from '../utils/analytics';

const badgeIcons = [Leaf, Truck, Store, BadgeIndianRupee];

export default function Hero({ t }) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#E8F5EC]/75 via-[#FAFAF7] to-[#FAFAF7] py-10 sm:py-16">
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
        {/* Left Copy */}
        <div className="lg:col-span-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#1B7F3B]/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#1B7F3B] uppercase">
            <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
            {t.hero.eyebrow}
          </span>

          <h1 className="mt-4 font-heading text-3xl leading-tight font-extrabold tracking-tight text-[#143D22] sm:text-4xl lg:text-5xl">
            {t.hero.headline}
          </h1>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#4B5563] sm:text-lg">
            {t.hero.subtext}
          </p>

          {/* Primary & Secondary CTAs */}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <a
              href={buildWhatsAppUrl(getQuickOrderMessage())}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('whatsapp_click', { location: 'hero' })}
              className="inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-2xl bg-[#1B7F3B] px-6 py-3.5 text-base font-semibold text-white shadow-md shadow-[#1B7F3B]/20 transition hover:-translate-y-0.5 hover:bg-[#14632D]"
            >
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
              <span>{t.hero.ctaPrimary}</span>
            </a>

            <a
              href="#products"
              className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border-2 border-[#1B7F3B]/25 bg-white px-6 py-3.5 text-base font-semibold text-[#1B7F3B] transition hover:border-[#1B7F3B] hover:bg-[#E8F5EC]/60"
            >
              <span>{t.hero.ctaSecondary}</span>
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          {/* 4 Trust Badges */}
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {t.hero.badges.map((badgeLabel, idx) => {
              const Icon = badgeIcons[idx % badgeIcons.length];
              return (
                <div
                  key={badgeLabel}
                  className="flex items-center gap-2 rounded-xl border border-[#1B7F3B]/15 bg-white px-3 py-2.5 shadow-xs"
                >
                  <Icon className="h-4 w-4 shrink-0 text-[#1B7F3B]" aria-hidden="true" />
                  <span className="text-xs font-semibold text-[#1F2937] sm:text-sm">
                    {badgeLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Visual */}
        <div className="lg:col-span-6">
          <div className="relative overflow-hidden rounded-3xl border border-[#1B7F3B]/15 bg-white p-2 shadow-xl shadow-[#1B7F3B]/10">
            <img
              src="/images/hero-produce.jpg"
              alt="Fresh farm vegetables and fruits in a woven basket at GREENVEG BASKET"
              className="aspect-[16/11] w-full rounded-2xl object-cover"
              loading="eager"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#E8F5EC]/80 px-4 py-2.5 text-xs font-medium text-[#143D22] sm:text-sm">
              <span>Free delivery above {config.currencySymbol}{config.freeDeliveryThreshold}</span>
              <span className="font-semibold text-[#1B7F3B]">{config.timings.storeHours}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
