import { useEffect, useMemo, useState } from 'react';
import AppHeader from './components/AppHeader';
import BottomNav from './components/BottomNav';
import CategoriesTab from './components/CategoriesTab';
import FloatingCartBar from './components/FloatingCartBar';
import HomeTab from './components/HomeTab';
import OfflineBanner from './components/OfflineBanner';
import OrderBasket from './components/OrderBasket';
import StoreTab from './components/StoreTab';
import offersData from './data/offers.json';
import productsData from './data/products.json';
import { translations } from './i18n/translations';
import { initAnalytics, trackEvent } from './utils/analytics';
import { initCapacitor } from './utils/capacitor';
import {
  fetchSanityCategories,
  fetchSanityOffers,
  fetchSanityProducts,
} from './utils/sanity';

const SANITY_CACHE_KEY = 'greenveg_sanity_cache_v1';

function loadSanityCache() {
  try {
    const raw = localStorage.getItem(SANITY_CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveSanityCache(nextCache) {
  try {
    localStorage.setItem(SANITY_CACHE_KEY, JSON.stringify(nextCache));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

const DEFAULT_CATEGORIES = [
  'All',
  'Fruits',
  'Vegetables',
  'Leafy Greens',
  'Dairy and Staples',
  'Home Essentials',
];

export default function App() {
  const [basket, setBasket] = useState([]);
  const [lang, setLang] = useState('en');
  const [activeTab, setActiveTab] = useState('home');
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const initialCache = useMemo(() => loadSanityCache(), []);
  const [products, setProducts] = useState(initialCache.products || productsData);
  const [sanityCategories, setSanityCategories] = useState(
    initialCache.categories || null
  );
  const [offers, setOffers] = useState(initialCache.offers || offersData);

  useEffect(() => {
    initAnalytics();
    const cleanupCapacitor = initCapacitor();

    let cancelled = false;

    const loadLiveCatalog = () => {
      Promise.all([
        fetchSanityProducts().catch(() => null),
        fetchSanityCategories().catch(() => null),
        fetchSanityOffers().catch(() => null),
      ]).then(([sanityItems, sanityCats, sanityOffers]) => {
        if (cancelled) return;

        const currentCache = loadSanityCache();
        const updatedCache = { ...currentCache };

        if (sanityItems) {
          setProducts(sanityItems);
          updatedCache.products = sanityItems;
        }
        if (sanityCats) {
          setSanityCategories(sanityCats);
          updatedCache.categories = sanityCats;
        }
        if (sanityOffers) {
          setOffers(sanityOffers);
          updatedCache.offers = sanityOffers;
        }

        if (sanityItems || sanityCats || sanityOffers) {
          saveSanityCache(updatedCache);
        }
      });
    };

    loadLiveCatalog();
    window.addEventListener('online', loadLiveCatalog);

    return () => {
      cancelled = true;
      window.removeEventListener('online', loadLiveCatalog);
      cleanupCapacitor();
    };
  }, []);

  const t = translations[lang] || translations.en;

  const categories = useMemo(() => {
    const base = sanityCategories
      ? ['All', ...sanityCategories.map((c) => c.title).filter(Boolean)]
      : DEFAULT_CATEGORIES;
    const extra = products
      .map((item) => item.category)
      .filter((cat) => cat && !base.includes(cat));
    return [...base, ...Array.from(new Set(extra))];
  }, [products, sanityCategories]);

  const handleAddToBasket = (product) => {
    setBasket((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    trackEvent('add_to_basket', { item_id: product.id, item_name: product.name });
  };

  const handleUpdateQty = (productId, newQty) => {
    if (newQty <= 0) {
      setBasket((prev) => prev.filter((item) => item.id !== productId));
      return;
    }
    setBasket((prev) =>
      prev.map((item) => (item.id === productId ? { ...item, quantity: newQty } : item))
    );
  };

  const handleRemoveItem = (productId) => {
    setBasket((prev) => prev.filter((item) => item.id !== productId));
  };

  const handleClearBasket = () => {
    setBasket([]);
  };

  const handleChangeTab = (tab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleSelectCategoryFromHome = (category) => {
    setActiveCategory(category);
    setActiveTab('categories');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const basketCount = basket.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = basket.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div className="min-h-screen bg-[#FAFAF7] select-none">
      <OfflineBanner />

      <AppHeader
        lang={lang}
        setLang={setLang}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        showSearch={activeTab === 'home' || activeTab === 'categories'}
      />

      <main>
        {activeTab === 'home' && (
          <HomeTab
            products={products}
            categories={categories}
            offers={offers}
            basket={basket}
            searchQuery={searchQuery}
            onAdd={handleAddToBasket}
            onUpdateQty={handleUpdateQty}
            onSelectCategory={handleSelectCategoryFromHome}
            t={t}
          />
        )}

        {activeTab === 'categories' && (
          <CategoriesTab
            products={products}
            categories={categories}
            sanityCategories={sanityCategories}
            activeCategory={activeCategory}
            setActiveCategory={setActiveCategory}
            searchQuery={searchQuery}
            basket={basket}
            onAdd={handleAddToBasket}
            onUpdateQty={handleUpdateQty}
            t={t}
          />
        )}

        {activeTab === 'basket' && (
          <div className="pb-20">
            <OrderBasket
              basket={basket}
              onUpdateQty={handleUpdateQty}
              onRemove={handleRemoveItem}
              onClear={handleClearBasket}
              onBrowseProducts={() => handleChangeTab('home')}
              t={t}
            />
          </div>
        )}

        {activeTab === 'store' && <StoreTab />}
      </main>

      {activeTab !== 'basket' && (
        <FloatingCartBar
          basketCount={basketCount}
          subtotal={subtotal}
          onOpenBasket={() => handleChangeTab('basket')}
        />
      )}

      <BottomNav
        activeTab={activeTab}
        onChangeTab={handleChangeTab}
        basketCount={basketCount}
      />
    </div>
  );
}
