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
        <div className="flex h-22 w-22 items-center justify-center rounded-3xl bg-white p-4 text-[#143D22] shadow-xl">
          <svg className="h-12 w-12" viewBox="0 0 64 64" fill="none">
            <path d="M33 22C33 13 40 8 48 8C48 16 42 22 33 22Z" fill="#22C55E" />
            <path d="M31 23C25 23 20 18 20 12C26 12 31 16 31 23Z" fill="#16A34A" />
            <rect x="13" y="25" width="38" height="7" rx="3.5" fill="currentColor" />
            <path
              d="M16 32H48L44.5 49C44 51.5 41.8 53 39.2 53H24.8C22.2 53 20 51.5 19.5 49L16 32Z"
              fill="currentColor"
              fillOpacity="0.92"
            />
            <rect x="24" y="37" width="3" height="10" rx="1.5" fill="#FDE047" />
            <rect x="30.5" y="37" width="3" height="10" rx="1.5" fill="#FDE047" />
            <rect x="37" y="37" width="3" height="10" rx="1.5" fill="#FDE047" />
          </svg>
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
