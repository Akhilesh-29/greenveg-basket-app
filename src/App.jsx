import { useEffect, useState } from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import HowToOrder from './components/HowToOrder';
import ProductsSection from './components/ProductsSection';
import OrderBasket from './components/OrderBasket';
import DeliveryPickup from './components/DeliveryPickup';
import WhyChooseUs from './components/WhyChooseUs';
import TodaysOffers from './components/TodaysOffers';
import Testimonials from './components/Testimonials';
import FaqSection from './components/FaqSection';
import Footer from './components/Footer';
import FloatingWhatsApp from './components/FloatingWhatsApp';
import OfflineBanner from './components/OfflineBanner';
import { translations } from './i18n/translations';
import { initAnalytics, trackEvent } from './utils/analytics';
import { initCapacitor } from './utils/capacitor';

export default function App() {
  const [basket, setBasket] = useState([]);
  const [lang, setLang] = useState('en');

  useEffect(() => {
    initAnalytics();
    return initCapacitor();
  }, []);

  const t = translations[lang] || translations.en;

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

  const basketCount = basket.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-[#FAFAF7] pb-16 sm:pb-0">
      <OfflineBanner />

      {/* 1. Header */}
      <Header basketCount={basketCount} lang={lang} setLang={setLang} t={t} />

      <main>
        {/* 2. Hero */}
        <Hero t={t} />

        {/* 3. How to Order on WhatsApp */}
        <HowToOrder t={t} />

        {/* 4. Products */}
        <ProductsSection
          basket={basket}
          onAdd={handleAddToBasket}
          onUpdateQty={handleUpdateQty}
          t={t}
        />

        {/* 5. Order Basket */}
        <OrderBasket
          basket={basket}
          onUpdateQty={handleUpdateQty}
          onRemove={handleRemoveItem}
          onClear={handleClearBasket}
          t={t}
        />

        {/* 6. Delivery and Pickup */}
        <DeliveryPickup />

        {/* 7. Why Choose Us */}
        <WhyChooseUs />

        {/* 8. Today's Offers */}
        <TodaysOffers />

        {/* 9. Testimonials */}
        <Testimonials />

        {/* 10. FAQ */}
        <FaqSection />
      </main>

      {/* 11. Contact & Footer */}
      <Footer />

      {/* Sticky Floating WhatsApp Button */}
      <FloatingWhatsApp basketCount={basketCount} />
    </div>
  );
}
