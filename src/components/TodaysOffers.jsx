import { useEffect, useState } from 'react';
import { Tag, MessageCircle } from 'lucide-react';
import offersData from '../data/offers.json';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { trackEvent } from '../utils/analytics';
import { fetchSanityOffers } from '../utils/sanity';

export default function TodaysOffers() {
  const [offers, setOffers] = useState(offersData);

  useEffect(() => {
    let cancelled = false;
    fetchSanityOffers()
      .then((sanityOffers) => {
        if (!cancelled && sanityOffers) {
          setOffers(sanityOffers);
        }
      })
      .catch(() => {
        // Keep local offers.json fallback
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!offers || offers.length === 0) return null;

  return (
    <section aria-label="Today's Offers" className="bg-white py-8 sm:py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="rounded-3xl bg-gradient-to-r from-[#F59E0B] via-[#F59E0B] to-[#EA580C] p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Tag className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-heading text-xl font-extrabold sm:text-2xl">
                Today&apos;s Offers
              </h2>
            </div>
            <a
              href={buildWhatsAppUrl("Hi! I'd like to claim today's special offer.")}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('whatsapp_click', { location: 'todays_offers' })}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold text-[#B45309] shadow-xs transition hover:bg-[#FFFBEB]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Claim on WhatsApp</span>
            </a>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {offers.map((offer) => (
              <div
                key={offer.id}
                className="rounded-2xl bg-white/15 p-4 backdrop-blur-xs"
              >
                <span className="inline-block rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-[#B45309] uppercase">
                  {offer.badge}
                </span>
                <h3 className="mt-2 font-heading text-base font-bold sm:text-lg">
                  {offer.title}
                </h3>
                <p className="mt-1 text-sm text-white/90">{offer.subtitle}</p>
                {offer.highlight && (
                  <p className="mt-2 text-xs font-semibold text-[#FEF3C7]">{offer.highlight}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
