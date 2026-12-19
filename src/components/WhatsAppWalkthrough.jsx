import { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  ShoppingBag,
  MessageSquareText,
  Mic,
  CheckCircle2,
  CheckCheck,
} from 'lucide-react';
import config from '../config';

const WALKTHROUGH_STEPS = [
  {
    id: 0,
    label: '1. Catalog',
    title: 'Browse WhatsApp Catalog & Add Items',
    caption: 'Tap our catalog inside WhatsApp and add fresh items in one tap.',
    icon: ShoppingBag,
  },
  {
    id: 1,
    label: '2. Text List',
    title: 'Or Send a Quick Text List',
    caption: 'Simply type your items and quantities — no forms required.',
    icon: MessageSquareText,
  },
  {
    id: 2,
    label: '3. Voice Note',
    title: 'Or Send a Voice Message',
    caption: 'In a hurry? Hold the mic and speak your vegetable list.',
    icon: Mic,
  },
  {
    id: 3,
    label: '4. Confirmed',
    title: 'We Check Stock & Confirm Delivery',
    caption: 'Get instant stock confirmation, bill total, and delivery slot.',
    icon: CheckCircle2,
  },
];

const WAVE_HEIGHTS = [35, 65, 90, 50, 80, 100, 60, 45, 85, 70, 40, 75, 55, 90, 50, 35];

export default function WhatsAppWalkthrough() {
  const [activeStep, setActiveStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % WALKTHROUGH_STEPS.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [isPlaying]);

  const current = WALKTHROUGH_STEPS[activeStep];

  return (
    <div className="mt-10 rounded-3xl border border-[#1B7F3B]/20 bg-white p-5 shadow-sm sm:p-8">
      <div className="grid items-center gap-8 lg:grid-cols-12">
        {/* Left: Interactive Step Controls */}
        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#E8F5EC] px-3 py-1 text-xs font-bold text-[#1B7F3B] uppercase">
              Interactive Walkthrough
            </span>
            <button
              type="button"
              onClick={() => setIsPlaying((prev) => !prev)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-gray-200 bg-[#FAFAF7] px-3.5 py-1.5 text-xs font-semibold text-gray-700 transition hover:border-[#1B7F3B]/40 hover:text-[#1B7F3B]"
              aria-label={isPlaying ? 'Pause walkthrough' : 'Play walkthrough'}
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Play</span>
                </>
              )}
            </button>
          </div>

          <h3 className="mt-4 font-heading text-xl font-bold text-[#143D22] sm:text-2xl">
            See How Easy Ordering Is
          </h3>
          <p className="mt-1.5 text-sm text-[#4B5563]">
            Click any step below to preview how your WhatsApp order works.
          </p>

          <div className="mt-5 space-y-2.5">
            {WALKTHROUGH_STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isSelected = idx === activeStep;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => {
                    setActiveStep(idx);
                    setIsPlaying(false);
                  }}
                  className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                    isSelected
                      ? 'border-[#1B7F3B] bg-[#E8F5EC]/70 shadow-xs'
                      : 'border-gray-200/80 bg-[#FAFAF7] hover:border-[#1B7F3B]/40'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isSelected
                        ? 'bg-[#1B7F3B] text-white'
                        : 'bg-white text-[#1B7F3B] border border-[#1B7F3B]/15'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-heading text-sm font-bold text-[#143D22]">
                      {step.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#4B5563]">{step.caption}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Animated WhatsApp Phone Mockup */}
        <div className="flex justify-center lg:col-span-6">
          <div className="w-full max-w-[330px] overflow-hidden rounded-[2rem] border-4 border-[#143D22] bg-[#ECE5DD] shadow-xl">
            {/* WhatsApp Header */}
            <div className="flex items-center gap-3 bg-[#075E54] px-4 py-3 text-white">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1B7F3B] text-xs font-extrabold">
                GB
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{config.businessName}</p>
                <p className="text-[11px] text-emerald-200">WhatsApp Business • Online</p>
              </div>
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold">
                {current.label}
              </span>
            </div>

            {/* Chat Screen Body */}
            <div className="flex min-h-[290px] flex-col justify-between p-4">
              <div className="space-y-3">
                {/* Date Pill */}
                <div className="text-center">
                  <span className="inline-block rounded-lg bg-white/80 px-2.5 py-0.5 text-[10px] font-semibold text-gray-600 shadow-2xs">
                    TODAY
                  </span>
                </div>

                {/* Step 1: Catalog View */}
                {activeStep === 0 && (
                  <div className="space-y-2.5">
                    <div className="rounded-2xl bg-white p-3 shadow-xs">
                      <p className="text-[11px] font-bold text-[#075E54] uppercase">
                        WhatsApp Catalog
                      </p>
                      <div className="mt-2 space-y-2">
                        <div className="flex items-center justify-between rounded-xl bg-[#FAFAF7] px-2.5 py-2 text-xs">
                          <div>
                            <p className="font-semibold text-gray-800">Nati Tomatoes (1 kg)</p>
                            <p className="text-[11px] text-[#1B7F3B] font-bold">₹38</p>
                          </div>
                          <span className="rounded-lg bg-[#1B7F3B] px-2 py-1 text-[10px] font-bold text-white">
                            Added ✓
                          </span>
                        </div>
                        <div className="flex items-center justify-between rounded-xl bg-[#FAFAF7] px-2.5 py-2 text-xs">
                          <div>
                            <p className="font-semibold text-gray-800">Fresh Palak (2 bunches)</p>
                            <p className="text-[11px] text-[#1B7F3B] font-bold">₹50</p>
                          </div>
                          <span className="rounded-lg bg-[#1B7F3B] px-2 py-1 text-[10px] font-bold text-white">
                            Added ✓
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="ml-auto max-w-[80%] rounded-2xl rounded-tr-xs bg-[#DCF8C6] px-3 py-2 text-xs text-gray-800 shadow-xs">
                      <p className="font-semibold">Cart sent (2 items) 🛒</p>
                      <p className="mt-1 flex items-center justify-end gap-1 text-[10px] text-gray-500">
                        9:15 AM <CheckCheck className="h-3 w-3 text-sky-500" />
                      </p>
                    </div>
                  </div>
                )}

                {/* Step 2: Text List */}
                {activeStep === 1 && (
                  <div className="space-y-2.5">
                    <div className="ml-auto max-w-[88%] rounded-2xl rounded-tr-xs bg-[#DCF8C6] px-3.5 py-2.5 text-xs leading-relaxed text-gray-800 shadow-xs">
                      <p className="font-semibold">Hi GREENVEG BASKET, please send:</p>
                      <p className="mt-1">• Tomatoes – 1 kg</p>
                      <p>• Red Onions – 2 kg</p>
                      <p>• Palak – 2 bunches</p>
                      <p className="mt-1.5 text-gray-600">Home Delivery — Flat 204</p>
                      <p className="mt-1 flex items-center justify-end gap-1 text-[10px] text-gray-500">
                        9:16 AM <CheckCheck className="h-3 w-3 text-sky-500" />
                      </p>
                    </div>
                  </div>
                )}

                {/* Step 3: Voice Message */}
                {activeStep === 2 && (
                  <div className="space-y-2.5">
                    <div className="ml-auto max-w-[88%] rounded-2xl rounded-tr-xs bg-[#DCF8C6] px-3.5 py-3 text-xs text-gray-800 shadow-xs">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1B7F3B] text-white">
                          <Mic className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="flex flex-1 items-center gap-0.5 h-6">
                          {WAVE_HEIGHTS.map((h, i) => (
                            <span
                              key={i}
                              style={{ height: `${h}%` }}
                              className="w-1 flex-1 rounded-full bg-[#1B7F3B]/75"
                            />
                          ))}
                        </div>
                        <span className="text-[11px] font-semibold text-gray-600">0:08</span>
                      </div>
                      <p className="mt-2 text-[11px] italic text-gray-600">
                        &ldquo;1 kg tomato, 2 bunches palak, 1 dozen banana...&rdquo;
                      </p>
                      <p className="mt-1 flex items-center justify-end gap-1 text-[10px] text-gray-500">
                        9:17 AM <CheckCheck className="h-3 w-3 text-sky-500" />
                      </p>
                    </div>
                  </div>
                )}

                {/* Step 4: Confirmed Reply */}
                {activeStep === 3 && (
                  <div className="space-y-2.5">
                    <div className="mr-auto max-w-[90%] rounded-2xl rounded-tl-xs bg-white px-3.5 py-2.5 text-xs leading-relaxed text-gray-800 shadow-xs">
                      <p className="font-bold text-[#1B7F3B]">Order Confirmed! ✅</p>
                      <p className="mt-1">All items are fresh &amp; in stock today.</p>
                      <div className="mt-2 rounded-xl bg-[#E8F5EC] p-2 text-[11px]">
                        <p>
                          <strong>Total Bill:</strong> ₹172
                        </p>
                        <p>
                          <strong>Delivery Slot:</strong> 5:00 PM – 6:00 PM
                        </p>
                        <p>
                          <strong>Payment:</strong> UPI / Cash on Delivery
                        </p>
                      </div>
                      <p className="mt-1 text-right text-[10px] text-gray-400">9:18 AM</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Progress Dots */}
              <div className="mt-4 flex items-center justify-center gap-1.5 pt-2">
                {WALKTHROUGH_STEPS.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Show ${s.label}`}
                    onClick={() => {
                      setActiveStep(i);
                      setIsPlaying(false);
                    }}
                    className={`h-2 rounded-full transition-all ${
                      i === activeStep ? 'w-6 bg-[#1B7F3B]' : 'w-2 bg-gray-400/50'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
