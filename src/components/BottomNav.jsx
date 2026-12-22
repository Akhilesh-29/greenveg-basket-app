import { Home, LayoutGrid, ShoppingBasket, User } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'home', Icon: Home },
  { id: 'categories', Icon: LayoutGrid },
  { id: 'basket', Icon: ShoppingBasket },
  { id: 'account', Icon: User },
];

/**
 * Flagship floating pill 4-tab bottom navigation bar.
 */
export default function BottomNav({ activeTab, onChangeTab, basketCount, t }) {
  return (
    <nav
      aria-label="App navigation"
      className="pointer-events-none fixed inset-x-0 bottom-2.5 z-50 px-3"
    >
      <div className="pointer-events-auto mx-auto grid max-w-md grid-cols-4 rounded-full border border-gray-200/80 bg-white/95 px-2 py-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.12)] backdrop-blur-md">
        {NAV_ITEMS.map(({ id, Icon }) => {
          const isActive = activeTab === id;
          const label = t?.app?.tabs?.[id] || id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeTab(id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-full py-1.5 transition select-none active:scale-95 ${
                isActive ? 'bg-[#E8F5EC] text-[#1B7F3B]' : 'text-gray-500'
              }`}
            >
              <span className="relative">
                <Icon
                  className={`h-5 w-5 ${isActive ? 'stroke-[2.4]' : 'stroke-[1.9]'}`}
                  aria-hidden="true"
                />
                {id === 'basket' && basketCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#1B7F3B] px-1 text-[10px] font-extrabold text-white">
                    {basketCount}
                  </span>
                )}
              </span>
              <span className={`text-[10px] ${isActive ? 'font-extrabold' : 'font-semibold'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
