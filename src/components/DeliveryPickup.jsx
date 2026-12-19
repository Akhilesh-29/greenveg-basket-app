import { MapPin, Clock, Truck, Store, ExternalLink } from 'lucide-react';
import config from '../config';

export default function DeliveryPickup() {
  return (
    <section id="delivery-pickup" className="bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-heading text-2xl font-bold text-[#143D22] sm:text-3xl">
            Delivery &amp; Store Pickup
          </h2>
          <p className="mt-2 text-sm text-[#4B5563] sm:text-base">
            Fast neighborhood home delivery or quick walk-in pickup at your convenience.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          {/* Home Delivery Card */}
          <div className="flex flex-col justify-between rounded-3xl border border-[#1B7F3B]/15 bg-[#FAFAF7] p-6 lg:col-span-6">
            <div>
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1B7F3B] text-white">
                  <Truck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-heading text-lg font-bold text-[#143D22]">
                    Home Delivery
                  </h3>
                  <p className="text-xs text-[#1B7F3B] font-semibold">
                    {config.timings.sameDayCutoff}
                  </p>
                </div>
              </div>

              {/* Charges & Rules */}
              <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-2xl bg-white p-3 shadow-xs">
                  <p className="text-[11px] font-medium text-gray-500">Min. Order</p>
                  <p className="mt-0.5 font-heading text-base font-extrabold text-[#143D22]">
                    {config.currencySymbol}
                    {config.minimumOrder}
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-3 shadow-xs">
                  <p className="text-[11px] font-medium text-gray-500">Delivery Fee</p>
                  <p className="mt-0.5 font-heading text-base font-extrabold text-[#143D22]">
                    {config.currencySymbol}
                    {config.deliveryCharge}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#E8F5EC] p-3">
                  <p className="text-[11px] font-semibold text-[#1B7F3B]">Free Above</p>
                  <p className="mt-0.5 font-heading text-base font-extrabold text-[#1B7F3B]">
                    {config.currencySymbol}
                    {config.freeDeliveryThreshold}
                  </p>
                </div>
              </div>

              {/* Delivery Slots */}
              <div className="mt-5">
                <h4 className="flex items-center gap-2 text-sm font-bold text-[#143D22]">
                  <Clock className="h-4 w-4 text-[#1B7F3B]" aria-hidden="true" />
                  Delivery Timings
                </h4>
                <ul className="mt-2 space-y-1.5 text-sm text-[#4B5563]">
                  {config.timings.deliverySlots.map((slot) => (
                    <li key={slot} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#1B7F3B]" />
                      {slot}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Delivery Areas */}
              <div className="mt-5">
                <h4 className="flex items-center gap-2 text-sm font-bold text-[#143D22]">
                  <MapPin className="h-4 w-4 text-[#1B7F3B]" aria-hidden="true" />
                  Areas We Deliver To
                </h4>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {config.deliveryAreas.map((area) => (
                    <span
                      key={area}
                      className="rounded-full border border-[#1B7F3B]/20 bg-white px-3 py-1 text-xs font-medium text-[#143D22]"
                    >
                      {area}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Store Pickup Card + Embedded Map */}
          <div className="flex flex-col justify-between rounded-3xl border border-[#1B7F3B]/15 bg-[#FAFAF7] p-6 lg:col-span-6">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F59E0B] text-white">
                    <Store className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-heading text-lg font-bold text-[#143D22]">
                      Store Pickup (Zero Fee)
                    </h3>
                    <p className="text-xs font-semibold text-[#B45309]">
                      Pickup Hours: {config.timings.pickupHours}
                    </p>
                  </div>
                </div>

                <a
                  href={config.googleMapsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B7F3B] hover:underline"
                >
                  <span>Directions</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#374151]">
                <strong className="text-[#143D22]">Address:</strong> {config.address.full}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Send your order on WhatsApp in advance — we will pack it fresh and keep it ready
                at the counter!
              </p>
            </div>

            {/* Embedded Google Map */}
            <div className="mt-5 overflow-hidden rounded-2xl border border-gray-200 bg-white">
              <iframe
                title="GREENVEG BASKET Store Location"
                src={config.googleMapsEmbedUrl}
                className="h-56 w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
