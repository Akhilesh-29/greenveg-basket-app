import { Apple, Carrot, Leaf, Milk, Package, ShoppingBag, Sparkles } from 'lucide-react';

const ICON_MAP = {
  All: { Icon: ShoppingBag, bg: 'bg-[#E8F5EC]', color: 'text-[#1B7F3B]' },
  Fruits: { Icon: Apple, bg: 'bg-rose-50', color: 'text-rose-600' },
  Vegetables: { Icon: Carrot, bg: 'bg-orange-50', color: 'text-orange-600' },
  'Leafy Greens': { Icon: Leaf, bg: 'bg-emerald-50', color: 'text-emerald-700' },
  'Leafy Greens & Herbs': { Icon: Leaf, bg: 'bg-emerald-50', color: 'text-emerald-700' },
  'Dairy and Staples': { Icon: Milk, bg: 'bg-sky-50', color: 'text-sky-600' },
  'Home Essentials': { Icon: Package, bg: 'bg-amber-50', color: 'text-amber-700' },
};

/**
 * Category badge: renders Sanity category photo if uploaded,
 * otherwise falls back to a crisp uniform Lucide icon.
 */
export default function CategoryIcon({ category, imageUrl = null, size = 'md' }) {
  if (category === 'All' && !imageUrl) {
    const imgBox = size === 'sm' ? 'h-9 w-9 rounded-xl' : 'h-12 w-12 rounded-2xl';
    return (
      <span className={`inline-flex items-center justify-center overflow-hidden bg-[#0E3A20] shadow-xs ${imgBox}`}>
        <img
          src="/images/logo.png"
          alt=""
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  if (imageUrl) {
    const imgBox = size === 'sm' ? 'h-9 w-9 rounded-xl p-0.5' : 'h-12 w-12 rounded-2xl p-1';
    return (
      <span className={`inline-flex items-center justify-center overflow-hidden bg-[#F5F7F5] ${imgBox}`}>
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          className="h-full w-full object-contain mix-blend-multiply"
        />
      </span>
    );
  }

  const entry = ICON_MAP[category] || {
    Icon: Sparkles,
    bg: 'bg-[#E8F5EC]',
    color: 'text-[#1B7F3B]',
  };
  const { Icon, bg, color } = entry;

  const boxSize = size === 'sm' ? 'h-9 w-9 rounded-xl' : 'h-11 w-11 rounded-2xl';
  const iconSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  return (
    <span className={`inline-flex items-center justify-center ${boxSize} ${bg} ${color}`}>
      <Icon className={iconSize} aria-hidden="true" />
    </span>
  );
}
