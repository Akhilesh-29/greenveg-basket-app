import { useState } from 'react';
import {
  ShoppingBag,
  MessageSquareText,
  Mic,
  CheckCircle2,
  Copy,
  Check,
  MessageCircle,
} from 'lucide-react';
import { buildWhatsAppUrl, getSampleTemplateMessage } from '../utils/whatsapp';
import { trackEvent } from '../utils/analytics';
import WhatsAppWalkthrough from './WhatsAppWalkthrough';

const steps = [
  {
    number: '1',
    icon: ShoppingBag,
    title: 'Open our catalog & add items',
    description:
      'Tap "Order on WhatsApp" to browse our WhatsApp Business catalog and add items, or pick them right here on the website.',
  },
  {
    number: '2',
    icon: MessageSquareText,
    title: 'Or send a message with items & quantity',
    description:
      'Prefer texting? Simply send us a WhatsApp message listing the items and quantities you need.',
  },
  {
    number: '3',
    icon: Mic,
    title: 'Or just send a voice message',
    description:
      'In a hurry? Record and send a quick WhatsApp voice note with your list — no typing needed!',
  },
  {
    number: '4',
    icon: CheckCircle2,
    title: 'We check stock & confirm delivery',
    description:
      'We verify today’s fresh stock, confirm your total bill and delivery/pickup time, and you pay via UPI or Cash.',
  },
];

export default function HowToOrder({ t }) {
  const [copied, setCopied] = useState(false);
  const sampleMessage = getSampleTemplateMessage();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(sampleMessage);
      setCopied(true);
      trackEvent('copy_sample_message');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="how-to-order" className="py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-bold tracking-wide text-[#B45309] uppercase">
            Simple 4-Step Ordering
          </span>
          <h2 className="mt-3 font-heading text-2xl font-bold text-[#143D22] sm:text-3xl">
            {t.howToOrder.title}
          </h2>
          <p className="mt-2 text-sm text-[#4B5563] sm:text-base">{t.howToOrder.subtitle}</p>
        </div>

        {/* 4 Steps Grid */}
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="relative flex flex-col rounded-2xl border border-[#1B7F3B]/15 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#1B7F3B]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-heading text-2xl font-extrabold text-[#1B7F3B]/20">
                    0{step.number}
                  </span>
                </div>
                <h3 className="mt-4 font-heading text-base font-bold text-[#143D22]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4B5563]">{step.description}</p>
              </div>
            );
          })}
        </div>

        {/* Interactive Walkthrough */}
        <WhatsAppWalkthrough />

        {/* Sample Message Template Box */}
        <div className="mt-10 rounded-3xl border border-[#1B7F3B]/20 bg-white p-5 shadow-sm sm:p-8">
          <div className="grid items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h3 className="font-heading text-lg font-bold text-[#143D22]">
                Sample WhatsApp Message Template
              </h3>
              <p className="mt-1 text-sm text-[#4B5563]">
                Copy this format or start a chat right away and edit the quantities.
              </p>
              <pre className="mt-4 overflow-x-auto rounded-2xl border border-gray-200 bg-[#FAFAF7] p-4 font-sans text-sm leading-relaxed whitespace-pre-wrap text-[#1F2937]">
                {sampleMessage}
              </pre>
            </div>

            <div className="flex flex-col gap-3 lg:col-span-5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-[#1B7F3B]/25 bg-[#E8F5EC]/60 px-5 py-3 text-sm font-semibold text-[#1B7F3B] transition hover:border-[#1B7F3B] hover:bg-[#E8F5EC]"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>{t.howToOrder.copiedBtn}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>{t.howToOrder.copyBtn}</span>
                  </>
                )}
              </button>

              <a
                href={buildWhatsAppUrl(sampleMessage)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('whatsapp_click', { location: 'how_to_order_template' })}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#1B7F3B] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#14632D]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>{t.howToOrder.startChatBtn}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
