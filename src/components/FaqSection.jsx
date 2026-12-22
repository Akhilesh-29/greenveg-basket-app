import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const faqs = [
  {
    q: 'What payment methods do you accept?',
    a: 'We accept UPI (Google Pay, PhonePe, Paytm, BHIM) and Cash on Delivery or at Store Pickup. No advance online payment is required on the website.',
  },
  {
    q: 'How long does home delivery take?',
    a: 'We deliver in three daily slots (Morning, Afternoon, and Evening). Orders placed before 7:30 PM are delivered the same day, usually within 60–90 minutes inside our local delivery areas.',
  },
  {
    q: 'What if an item is damaged or I need a replacement?',
    a: 'Fresh fruits and vegetables are non-returnable. If any item arrives damaged, bruised, or spoiled, tap "Report Issue / Replacement" inside Your Orders within 2 hours of delivery for a free replacement.',
  },
  {
    q: 'Can I modify or cancel my order after placing it?',
    a: 'Yes! You can cancel a pending order directly from Your Orders before it is packed by our store, with zero cancellation charges.',
  },
  {
    q: 'How does Store Pickup work?',
    a: 'Select Store Pickup during checkout, choose your preferred pickup time slot, and use "Directions to Store" in your Account tab to navigate right to our counter.',
  },
];

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section id="faq" className="bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="text-center">
          <h2 className="font-heading text-2xl font-bold text-[#143D22] sm:text-3xl">
            Frequently Asked Questions
          </h2>
          <p className="mt-2 text-sm text-[#4B5563] sm:text-base">
            Quick answers about delivery, store pickup, and freshness guarantees.
          </p>
        </div>

        <div className="mt-8 space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={faq.q}
                className="overflow-hidden rounded-2xl border border-[#1B7F3B]/15 bg-[#FAFAF7]"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  className="flex min-h-[54px] w-full items-center justify-between gap-4 px-5 py-4 text-left font-heading text-sm font-bold text-[#143D22] sm:text-base"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[#1B7F3B] transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-gray-200/70 bg-white px-5 py-4 text-sm leading-relaxed text-[#4B5563]">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
