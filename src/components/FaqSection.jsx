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
    q: 'What if an item is damaged or I need a refund/replacement?',
    a: 'If any fruit or vegetable does not meet your freshness expectations, just send us a photo on WhatsApp within 4 hours of delivery. We will replace it or refund/adjust the amount in your bill immediately.',
  },
  {
    q: 'Can I modify or cancel my order after sending it?',
    a: 'Yes! Simply reply to our WhatsApp chat before your order is dispatched or packed, and we will gladly update or cancel it with zero cancellation charges.',
  },
  {
    q: 'Do you take bulk or function orders?',
    a: 'Yes, we supply fresh vegetables and fruits for family gatherings, pujas, apartments, and small events. Message us on WhatsApp at least 1 day in advance for special bulk rates.',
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
            Quick answers about WhatsApp ordering, delivery, and freshness guarantees.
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
