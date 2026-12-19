import { Home, LayoutGrid, ShoppingBasket, User } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'categories', label: 'Categories', Icon: LayoutGrid },
  { id: 'basket', label: 'Basket', Icon: ShoppingBasket },
  { id: 'account', label: 'Account', Icon: User },
];

/**
 * Native-style 4-tab bottom navigation bar.
 */
export default function BottomNav({ activeTab, onChangeTab, basketCount }) {
  return (
    <nav
      aria-label="App navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-gray-200 bg-white/95 backdrop-blur-md"
    >
      <div className="mx-auto grid max-w-4xl grid-cols-4">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeTab(id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-2 transition select-none active:scale-95 ${
                isActive ? 'text-[#1B7F3B]' : 'text-gray-500'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 h-0.5 w-8 rounded-b-full bg-[#1B7F3B]" />
              )}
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
              <span className={`text-[11px] ${isActive ? 'font-extrabold' : 'font-medium'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
