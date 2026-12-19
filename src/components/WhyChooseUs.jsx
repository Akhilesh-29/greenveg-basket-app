import { Leaf, ShieldCheck, BadgeIndianRupee, Sparkles, Zap } from 'lucide-react';

const reasons = [
  {
    icon: Leaf,
    title: 'Morning-Fresh Harvest',
    description:
      'Sourced daily at dawn from trusted local farms so your vegetables stay crisp longer.',
  },
  {
    icon: ShieldCheck,
    title: 'Hand-Sorted Quality Checks',
    description:
      'Every tomato, fruit, and leafy bunch is inspected by hand before packing.',
  },
  {
    icon: BadgeIndianRupee,
    title: 'Fair & Transparent Pricing',
    description:
      'Honest neighborhood market rates with zero hidden platform or packaging fees.',
  },
  {
    icon: Sparkles,
    title: 'Clean & Hygienic Handling',
    description:
      'Sorted in sanitized crates and packed neatly in clean, food-safe bags.',
  },
  {
    icon: Zap,
    title: 'Quick Local Delivery',
    description:
      'Same-day doorstep delivery in nearby areas or ready-to-go counter pickup.',
  },
];

export default function WhyChooseUs() {
  return (
    <section className="bg-[#FAFAF7] py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-heading text-2xl font-bold text-[#143D22] sm:text-3xl">
            Why Families Trust GREENVEG BASKET
          </h2>
          <p className="mt-2 text-sm text-[#4B5563] sm:text-base">
            Quality you can see, freshness you can taste, and service that feels personal.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {reasons.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-[#1B7F3B]/15 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#1B7F3B]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-heading text-base font-bold text-[#143D22]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4B5563]">{item.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
