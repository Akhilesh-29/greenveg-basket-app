import { useEffect, useState } from 'react';

/**
 * Brand Green opening splash screen (Option 1) that transitions smoothly
 * into the Home screen while live catalog data loads in the background.
 */
export default function LaunchSplash({ durationMs = 1350 }) {
  const [fading, setFading] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), durationMs);
    const removeTimer = window.setTimeout(() => setDismissed(true), durationMs + 420);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(removeTimer);
    };
  }, [durationMs]);

  if (dismissed) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-between bg-[#1B7F3B] px-8 py-12 text-white transition-opacity duration-400 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="h-4" />

      <div className="flex flex-col items-center text-center">
        <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-3xl border border-white/25 bg-[#0E3A20] shadow-2xl">
          <img
            src="/images/logo.png"
            alt="GREENVEG BASKET"
            className="h-full w-full object-cover"
          />
        </div>

        <div className="mt-6 flex flex-col items-center">
          <div className="font-heading text-[28px] leading-none font-extrabold tracking-tight text-white">
            GREENVEG
          </div>
          <div className="mt-1.5 text-[11px] font-bold tracking-[0.35em] text-[#FDE047] uppercase">
            BASKET
          </div>
        </div>

        <p className="mt-4 text-[13px] font-medium text-white/85">
          Farm-Fresh Produce &amp; Daily Essentials
        </p>

        <div className="mt-7 h-[3px] w-24 overflow-hidden rounded-full bg-white/20">
          <div className="h-full w-full animate-pulse rounded-full bg-[#FDE047]" />
        </div>
      </div>

      <div className="text-[11px] font-semibold tracking-wide text-white/75">
        Same-Day Delivery • Farm to Doorstep
      </div>
    </div>
  );
}
