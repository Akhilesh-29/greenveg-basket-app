import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import config from './config';
import AccountTab from './components/AccountTab';
import AddressFormModal from './components/AddressFormModal';
import AddressSelectorModal from './components/AddressSelectorModal';
import AppHeader from './components/AppHeader';
import BottomNav from './components/BottomNav';
import CategoriesTab from './components/CategoriesTab';
import FloatingCartBar from './components/FloatingCartBar';
import HomeTab from './components/HomeTab';
import LaunchSplash from './components/LaunchSplash';
import LoginModal from './components/LoginModal';
import OfflineBanner from './components/OfflineBanner';
import OrderBasket from './components/OrderBasket';
import OrderDetailsModal from './components/OrderDetailsModal';
import ProductDetailModal from './components/ProductDetailModal';
import SearchOverlay from './components/SearchOverlay';
import offersData from './data/offers.json';
import productsData from './data/products.json';
import { translations } from './i18n/translations';
import { initAnalytics, trackEvent } from './utils/analytics';
import {
  deleteCloudAddress,
  fetchCloudCustomerData,
  fetchCustomerCloudOrders,
  getCurrentSession,
  onAuthStateChange,
  signOutCustomer,
  syncCustomerProfileToCloud,
  upsertCloudAddress,
} from './utils/auth';
import { initCapacitor, triggerLightHaptic } from './utils/capacitor';
import { initPushNotifications, notifyOrderStatusChange } from './utils/notifications';
import {
  fetchCustomerOrders,
  fetchOrdersByIds,
  isSupabaseConfigured,
  subscribeToOrders,
  updateOrderStatus,
} from './utils/orders';
import {
  clearLocalUserData,
  loadOrderHistory,
  loadProfile,
  mergeCloudOrdersIntoHistory,
  pruneMissingOrdersFromHistory,
  saveOrderToHistory,
  saveProfile,
  updateOrderStatusInHistory,
} from './utils/profile';
import {
  fetchSanityCategories,
  fetchSanityHomeConfig,
  fetchSanityOffers,
  fetchSanityPdpSettings,
  fetchSanityProducts,
} from './utils/sanity';

const SANITY_CACHE_KEY = 'greenveg_sanity_cache_v1';
const BASKET_STORAGE_KEY = 'greenveg_basket_v1';
const LOGIN_SKIPPED_KEY = 'greenveg_login_skipped_v1';
const WISHLIST_STORAGE_KEY = 'greenveg_wishlist_v1';

function loadSavedWishlist() {
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSavedBasket() {
  try {
    const raw = localStorage.getItem(BASKET_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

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
  const [basket, setBasket] = useState(() => loadSavedBasket());
  const [lang, setLang] = useState('en');
  const [activeTab, setActiveTab] = useState('home');
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const [profile, setProfile] = useState(() => loadProfile());
  const [orderHistory, setOrderHistory] = useState(() => loadOrderHistory());
  const [addressSelectorOpen, setAddressSelectorOpen] = useState(false);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [liveStatuses, setLiveStatuses] = useState({});
  const [reorderNotice, setReorderNotice] = useState('');
  const [session, setSession] = useState(null);
  const [authChecked, setAuthChecked] = useState(() => !isSupabaseConfigured());
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginMandatory, setLoginMandatory] = useState(false);
  const [wishlistIds, setWishlistIds] = useState(() => loadSavedWishlist());
  const hasPromptedLocationRef = useRef(false);

  const initialCache = useMemo(() => loadSanityCache(), []);
  const [products, setProducts] = useState(initialCache.products || productsData);
  const [sanityCategories, setSanityCategories] = useState(
    initialCache.categories || null
  );
  const [offers, setOffers] = useState(initialCache.offers || offersData);
  const [homeConfig, setHomeConfig] = useState(initialCache.homeConfig || null);
  const [pdpSettings, setPdpSettings] = useState(initialCache.pdpSettings || null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [accountSubView, setAccountSubView] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [justRefreshed, setJustRefreshed] = useState(false);

  const navStateRef = useRef({
    addressModalOpen,
    hasAddresses: profile.addresses.length > 0,
    selectedOrder,
    selectedProduct,
    accountSubView,
    loginModalOpen,
    searchOpen,
    searchQuery,
    activeTab,
  });
  useEffect(() => {
    navStateRef.current = {
      addressModalOpen,
      hasAddresses: profile.addresses.length > 0,
      selectedOrder,
      selectedProduct,
      accountSubView,
      loginModalOpen,
      searchOpen,
      searchQuery,
      activeTab,
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem(BASKET_STORAGE_KEY, JSON.stringify(basket));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [basket]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage errors
    }
  }, [wishlistIds]);

  const loadLiveCatalog = useCallback(async (showFeedback = false) => {
    if (showFeedback) setRefreshing(true);

    try {
      const [sanityItems, sanityCats, sanityOffers, sanityHomeCfg, sanityPdpCfg] = await Promise.all([
        fetchSanityProducts().catch(() => null),
        fetchSanityCategories().catch(() => null),
        fetchSanityOffers().catch(() => null),
        fetchSanityHomeConfig().catch(() => null),
        fetchSanityPdpSettings().catch(() => null),
      ]);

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
      if (sanityHomeCfg) {
        setHomeConfig(sanityHomeCfg);
        updatedCache.homeConfig = sanityHomeCfg;
      }
      if (sanityPdpCfg) {
        setPdpSettings(sanityPdpCfg);
        updatedCache.pdpSettings = sanityPdpCfg;
      }

      if (sanityItems || sanityCats || sanityOffers || sanityHomeCfg || sanityPdpCfg) {
        saveSanityCache(updatedCache);
        if (showFeedback) {
          setJustRefreshed(true);
          setTimeout(() => setJustRefreshed(false), 2000);
        }
      }
    } finally {
      if (showFeedback) setRefreshing(false);
    }
  }, []);

  const userId = session?.user?.id;
  const userPhone = profile?.phone;

  const syncCloudOrders = useCallback(() => {
    if (!isSupabaseConfigured()) return;
    if (!userId && !userPhone) return;
    fetchCustomerOrders({
      customerId: userId,
      phone: userPhone,
      limit: 30,
    })
      .then((cloudOrders) => {
        if (cloudOrders.length > 0) {
          const merged = mergeCloudOrdersIntoHistory(cloudOrders);
          setOrderHistory(merged);
          const nextMap = {};
          cloudOrders.forEach((o) => {
            nextMap[o.orderId] = o.status;
          });
          setLiveStatuses((prev) => ({ ...prev, ...nextMap }));
        }
      })
      .catch(() => {});
  }, [userId, userPhone]);

  useEffect(() => {
    syncCloudOrders();
  }, [syncCloudOrders]);

  const refreshLiveStatuses = useCallback(() => {
    if (!isSupabaseConfigured()) return;
    syncCloudOrders();
    if (orderHistory.length === 0) return;
    const recentOrders = orderHistory.slice(0, 10).filter((o) => Boolean(o.orderId));
    const ids = recentOrders.map((o) => o.orderId);
    if (ids.length === 0) return;

    fetchOrdersByIds(ids)
      .then((rows) => {
        const nextMap = {};
        const foundIds = new Set();
        rows.forEach((r) => {
          foundIds.add(r.order_id);
          nextMap[r.order_id] = r.status;
        });
        setLiveStatuses((prev) => ({ ...prev, ...nextMap }));

        // Auto-remove ghost local orders older than 2 min that do not exist in Supabase
        const cutoffMs = Date.now() - 2 * 60 * 1000;
        const missingIds = recentOrders
          .filter((o) => {
            if (foundIds.has(o.orderId)) return false;
            const createdMs = new Date(o.createdAt || 0).getTime();
            return !Number.isFinite(createdMs) || createdMs < cutoffMs;
          })
          .map((o) => o.orderId);

        if (missingIds.length > 0) {
          const nextHistory = pruneMissingOrdersFromHistory(missingIds);
          setOrderHistory(nextHistory);
        }
      })
      .catch(() => {});
  }, [orderHistory, syncCloudOrders]);

  const refreshRef = useRef(refreshLiveStatuses);
  useEffect(() => {
    refreshRef.current = refreshLiveStatuses;
  }, [refreshLiveStatuses]);

  useEffect(() => {
    initAnalytics();

    const cleanupCapacitor = initCapacitor({
      onResume: () => refreshRef.current(),
      onBackButton: () => {
        const current = navStateRef.current;
        if (current.loginModalOpen) {
          setLoginModalOpen(false);
          return true;
        }
        if (current.selectedProduct) {
          setSelectedProduct(null);
          return true;
        }
        if (current.searchOpen) {
          setSearchOpen(false);
          return true;
        }
        if (current.selectedOrder) {
          setSelectedOrder(null);
          return true;
        }
        if (current.addressModalOpen) {
          if (!current.hasAddresses) return true;
          setAddressModalOpen(false);
          setEditingAddress(null);
          return true;
        }
        if (current.searchQuery.trim()) {
          setSearchQuery('');
          return true;
        }
        if (current.activeTab === 'account' && current.accountSubView) {
          setAccountSubView(null);
          return true;
        }
        if (current.activeTab !== 'home') {
          setActiveTab('home');
          window.scrollTo({ top: 0, behavior: 'instant' });
          return true;
        }
        return false;
      },
    });

    queueMicrotask(() => loadLiveCatalog(false));
    const handleOnline = () => loadLiveCatalog(false);
    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('online', handleOnline);
      cleanupCapacitor();
    };
  }, [loadLiveCatalog]);

  // Auth session listener + Push Notifications registration
  useEffect(() => {
    if (!isSupabaseConfigured()) return undefined;

    getCurrentSession().then((s) => {
      setSession(s);
      if (!s) {
        try {
          if (!localStorage.getItem(LOGIN_SKIPPED_KEY)) {
            setLoginModalOpen(true);
          }
        } catch {
          // Ignore storage errors
        }
      }
      setAuthChecked(true);
    });
    const unsubscribeAuth = onAuthStateChange((nextSession) => {
      setSession(nextSession);
    });

    const cleanupPush = initPushNotifications((token) => {
      getCurrentSession().then((s) => {
        if (s?.user?.id && token) {
          syncCustomerProfileToCloud(s.user.id, { fcmToken: token }).catch(() => {});
        }
      });
    });

    return () => {
      unsubscribeAuth();
      cleanupPush();
    };
  }, []);

  // First-time customer onboarding: prompt for GPS & mandatory map pin if no address is saved
  useEffect(() => {
    if (
      authChecked &&
      !loginModalOpen &&
      !addressModalOpen &&
      profile.addresses.length === 0 &&
      !hasPromptedLocationRef.current
    ) {
      hasPromptedLocationRef.current = true;
      queueMicrotask(() => {
        setEditingAddress(null);
        setAddressModalOpen(true);
      });
    }
  }, [authChecked, loginModalOpen, addressModalOpen, profile.addresses.length]);

  // Sync cloud profile, addresses & orders when logged in
  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId || !isSupabaseConfigured()) return undefined;

    let cancelled = false;
    Promise.all([
      fetchCloudCustomerData(userId).catch(() => null),
      fetchCustomerCloudOrders(userId).catch(() => []),
    ]).then(([cloudProfile, cloudOrders]) => {
      if (cancelled) return;

      if (cloudProfile) {
        setProfile((prev) => {
          const mergedAddresses =
            cloudProfile.addresses.length > 0 ? cloudProfile.addresses : prev.addresses;
          const next = {
            name: cloudProfile.name || prev.name,
            phone: cloudProfile.phone || prev.phone,
            addresses: mergedAddresses,
            defaultAddressId:
              cloudProfile.defaultAddressId || mergedAddresses[0]?.id || null,
          };
          saveProfile(next);
          return next;
        });
        if (Array.isArray(cloudProfile.wishlist) && cloudProfile.wishlist.length > 0) {
          setWishlistIds((prev) =>
            Array.from(new Set([...cloudProfile.wishlist, ...prev]))
          );
        }
      }

      if (Array.isArray(cloudOrders) && cloudOrders.length > 0) {
        setOrderHistory((prev) => {
          const merged = [...cloudOrders];
          prev.forEach((localOrder) => {
            if (!merged.some((o) => o.orderId === localOrder.orderId)) {
              merged.push(localOrder);
            }
          });
          return merged.slice(0, 20);
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [session?.user?.id]);

  const hasActiveOrders = useMemo(() => {
    return orderHistory.some((o) => {
      const st = liveStatuses[o.orderId] || o.status || 'pending';
      return ['pending', 'confirmed', 'packing', 'out_for_delivery'].includes(st);
    });
  }, [orderHistory, liveStatuses]);

  const buyAgainProducts = useMemo(() => {
    if (orderHistory.length === 0) return [];
    const counts = new Map();
    orderHistory.forEach((order) => {
      (order.items || []).forEach((item) => {
        if (!item?.id) return;
        counts.set(item.id, (counts.get(item.id) || 0) + 1);
      });
    });

    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => products.find((p) => p.id === id && p.inStock))
      .filter(Boolean)
      .slice(0, 8);
  }, [orderHistory, products]);

  const wishlistProducts = useMemo(() => {
    return wishlistIds
      .map((id) => products.find((p) => p.id === id))
      .filter(Boolean);
  }, [wishlistIds, products]);

  const handleToggleWishlist = (productId) => {
    if (!session) {
      setLoginMandatory(false);
      setLoginModalOpen(true);
      return;
    }
    triggerLightHaptic();
    setWishlistIds((prev) => {
      const next = prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [productId, ...prev];
      if (session?.user?.id) {
        syncCustomerProfileToCloud(session.user.id, { wishlist: next }).catch(() => {});
      }
      return next;
    });
  };

  useEffect(() => {
    if (!isSupabaseConfigured() || orderHistory.length === 0) return undefined;

    refreshLiveStatuses();

    // Only keep a Realtime WebSocket and polling interval active while an order is in progress
    if (!hasActiveOrders) return undefined;

    const unsubscribe = subscribeToOrders((payload) => {
      const changedId = payload.new?.order_id;
      const nextStatus = payload.new?.status;
      if (changedId && payload.new?.arrived_at && !payload.old?.arrived_at) {
        if (orderHistory.some((o) => o.orderId === changedId)) {
          notifyOrderStatusChange(changedId, 'rider_arrived');
        }
      }
      if (changedId && nextStatus) {
        setLiveStatuses((prev) => {
          if (prev[changedId] !== nextStatus && orderHistory.some((o) => o.orderId === changedId)) {
            notifyOrderStatusChange(changedId, nextStatus);
          }
          return {
            ...prev,
            [changedId]: nextStatus,
          };
        });
      }
    });

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        refreshLiveStatuses();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('online', handleVisibilityOrFocus);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshLiveStatuses();
      }
    }, 10000);

    return () => {
      unsubscribe();
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('online', handleVisibilityOrFocus);
      window.clearInterval(intervalId);
    };
  }, [orderHistory, hasActiveOrders, refreshLiveStatuses]);

  const latestActiveOrder = useMemo(() => {
    return (
      orderHistory.find((o) => {
        const st = liveStatuses[o.orderId] || o.status || 'pending';
        return ['pending', 'confirmed', 'packing', 'out_for_delivery'].includes(st);
      }) || null
    );
  }, [orderHistory, liveStatuses]);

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

  const activeAddress = useMemo(() => {
    if (!profile.addresses.length) return null;
    return (
      profile.addresses.find((a) => a.id === profile.defaultAddressId) ||
      profile.addresses[0]
    );
  }, [profile]);

  const updateAndPersistProfile = (updater) => {
    setProfile((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      saveProfile(next);
      if (session?.user?.id) {
        syncCustomerProfileToCloud(session.user.id, {
          name: next.name,
          phone: next.phone,
        }).catch(() => {});
      }
      return next;
    });
  };

  const handleSaveAddress = (addressObj) => {
    updateAndPersistProfile((prev) => {
      const exists = prev.addresses.some((a) => a.id === addressObj.id);
      const nextAddresses = exists
        ? prev.addresses.map((a) => (a.id === addressObj.id ? addressObj : a))
        : [...prev.addresses, addressObj];
      return {
        ...prev,
        addresses: nextAddresses,
        defaultAddressId: addressObj.id,
      };
    });
    if (session?.user?.id) {
      upsertCloudAddress(session.user.id, addressObj, true).catch(() => {});
    }
    setAddressModalOpen(false);
    setEditingAddress(null);
  };

  const handleDeleteAddress = (addressId) => {
    updateAndPersistProfile((prev) => {
      const nextAddresses = prev.addresses.filter((a) => a.id !== addressId);
      const nextDefault =
        prev.defaultAddressId === addressId
          ? nextAddresses[0]?.id || null
          : prev.defaultAddressId;
      return {
        ...prev,
        addresses: nextAddresses,
        defaultAddressId: nextDefault,
      };
    });
    if (session?.user?.id) {
      deleteCloudAddress(session.user.id, addressId).catch(() => {});
    }
  };

  const handleSelectDefaultAddress = (addressId) => {
    updateAndPersistProfile({ defaultAddressId: addressId });
  };

  const handleOrderComplete = (orderData) => {
    triggerLightHaptic();
    const nextHistory = saveOrderToHistory({
      orderId: orderData.orderId,
      createdAt: orderData.createdAt,
      items: orderData.items,
      subtotal: orderData.subtotal,
      deliveryFee: orderData.deliveryFee,
      estimatedTotal: orderData.estimatedTotal,
      fulfillmentType: orderData.fulfillmentType,
      preferredSlot: orderData.preferredSlot || '',
      status: orderData.status || 'pending',
      paymentMethod: orderData.paymentMethod || 'cod',
      paymentStatus: orderData.paymentStatus || 'pending',
      addressText: orderData.addressText,
    });
    setOrderHistory(nextHistory);

    if (orderData.customerName || orderData.customerPhone) {
      updateAndPersistProfile((prev) => ({
        ...prev,
        name: orderData.customerName || prev.name,
        phone: orderData.customerPhone || prev.phone,
      }));
    }
  };

  const handleCancelOrder = async (orderId) => {
    await updateOrderStatus(orderId, 'cancelled');
    setLiveStatuses((prev) => ({ ...prev, [orderId]: 'cancelled' }));
    const nextHistory = updateOrderStatusInHistory(orderId, 'cancelled');
    if (nextHistory.length > 0) setOrderHistory(nextHistory);
  };

  const handleReorder = (pastItems) => {
    const skipped = [];
    const reordered = [];

    pastItems.forEach((item) => {
      const liveMatch = products.find((p) => p.id === item.id);
      if (liveMatch) {
        if (liveMatch.inStock) {
          reordered.push({ ...liveMatch, quantity: item.quantity });
        } else {
          skipped.push(liveMatch.name);
        }
      } else {
        skipped.push(item.name);
      }
    });

    if (reordered.length > 0) {
      setBasket(reordered);
      setActiveTab('basket');
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    if (skipped.length > 0) {
      setReorderNotice(
        `Skipped out-of-stock item${skipped.length > 1 ? 's' : ''}: ${skipped.join(', ')}`
      );
      setTimeout(() => setReorderNotice(''), 5000);
    }
  };

  const handleAddToBasket = (product) => {
    triggerLightHaptic();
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
      <LaunchSplash />
      <OfflineBanner />

      <AppHeader
        lang={lang}
        setLang={setLang}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onSearchFocus={() => setSearchOpen(true)}
        showSearch={activeTab === 'home' || activeTab === 'categories'}
        activeAddress={activeAddress}
        themeKey={homeConfig?.key || config.festivalTheme?.key || 'default'}
        isHome={activeTab === 'home'}
        onOpenAddress={() => {
          if (!session) {
            setLoginMandatory(false);
            setLoginModalOpen(true);
            return;
          }
          setAddressSelectorOpen(true);
        }}
        t={t}
      />

      <main>
        {activeTab === 'home' && (
          <HomeTab
            products={products}
            categories={categories}
            sanityCategories={sanityCategories}
            offers={offers}
            basket={basket}
            searchQuery={searchQuery}
            onAdd={handleAddToBasket}
            onUpdateQty={handleUpdateQty}
            onSelectProduct={setSelectedProduct}
            onSelectCategory={handleSelectCategoryFromHome}
            onRefreshCatalog={() => loadLiveCatalog(true)}
            refreshing={refreshing}
            justRefreshed={justRefreshed}
            activeOrder={latestActiveOrder}
            activeOrderStatus={
              latestActiveOrder
                ? liveStatuses[latestActiveOrder.orderId] || latestActiveOrder.status
                : null
            }
            onOpenActiveOrder={(order) => setSelectedOrder(order)}
            buyAgainProducts={buyAgainProducts}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            homeConfig={homeConfig}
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
            onSelectProduct={setSelectedProduct}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            homeConfig={homeConfig}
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
              profile={profile}
              session={session}
              onOpenLogin={(mandatory = false) => {
                setLoginMandatory(Boolean(mandatory));
                setLoginModalOpen(true);
              }}
              activeAddress={activeAddress}
              onSelectAddress={handleSelectDefaultAddress}
              onOpenAddressModal={() => {
                setEditingAddress(null);
                setAddressModalOpen(true);
              }}
              onOrderComplete={handleOrderComplete}
              t={t}
            />
          </div>
        )}

        {activeTab === 'account' && (
          <AccountTab
            profile={profile}
            session={session}
            lang={lang}
            setLang={setLang}
            accountSubView={accountSubView}
            setAccountSubView={setAccountSubView}
            onOpenLogin={() => {
              setLoginMandatory(false);
              setLoginModalOpen(true);
            }}
            onSignOut={async () => {
              await signOutCustomer();
              clearLocalUserData();
              try {
                localStorage.removeItem(LOGIN_SKIPPED_KEY);
              } catch {
                // Ignore storage errors
              }
              setSession(null);
              setProfile({
                name: '',
                phone: '',
                addresses: [],
                defaultAddressId: null,
              });
              setOrderHistory([]);
              setLiveStatuses({});
              setWishlistIds([]);
              try {
                localStorage.removeItem(WISHLIST_STORAGE_KEY);
              } catch {
                // Ignore storage errors
              }
              setLoginMandatory(false);
              setLoginModalOpen(true);
            }}
            onUpdateProfile={updateAndPersistProfile}
            onAddAddress={() => {
              setEditingAddress(null);
              setAddressModalOpen(true);
            }}
            onEditAddress={(addr) => {
              setEditingAddress(addr);
              setAddressModalOpen(true);
            }}
            onDeleteAddress={handleDeleteAddress}
            onSelectDefaultAddress={handleSelectDefaultAddress}
            orderHistory={orderHistory}
            liveStatuses={liveStatuses}
            onSelectOrder={(order) => setSelectedOrder(order)}
            onReorder={handleReorder}
            wishlistProducts={wishlistProducts}
            basket={basket}
            onAddToBasket={handleAddToBasket}
            onUpdateQty={handleUpdateQty}
            onSelectProduct={setSelectedProduct}
            onToggleWishlist={handleToggleWishlist}
            t={t}
          />
        )}
      </main>

      {activeTab !== 'basket' && (
        <FloatingCartBar
          basketCount={basketCount}
          subtotal={subtotal}
          onOpenBasket={() => {
            setSearchOpen(false);
            handleChangeTab('basket');
          }}
          t={t}
        />
      )}

      <BottomNav
        activeTab={activeTab}
        onChangeTab={(tab) => {
          setSearchOpen(false);
          handleChangeTab(tab);
        }}
        basketCount={basketCount}
        t={t}
      />

      {searchOpen && (
        <SearchOverlay
          products={products}
          categories={categories}
          sanityCategories={sanityCategories}
          basket={basket}
          wishlistIds={wishlistIds}
          onAdd={handleAddToBasket}
          onUpdateQty={handleUpdateQty}
          onSelectProduct={setSelectedProduct}
          onToggleWishlist={handleToggleWishlist}
          onSelectCategory={(cat) => {
            setActiveCategory(cat);
            setActiveTab('categories');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
          onClose={() => setSearchOpen(false)}
          t={t}
        />
      )}

      {addressSelectorOpen && (
        <AddressSelectorModal
          addresses={profile.addresses}
          activeAddressId={activeAddress?.id || null}
          onSelectAddress={handleSelectDefaultAddress}
          onAddNew={() => {
            setEditingAddress(null);
            setAddressModalOpen(true);
          }}
          onEditAddress={(addr) => {
            setEditingAddress(addr);
            setAddressModalOpen(true);
          }}
          onDeleteAddress={handleDeleteAddress}
          onClose={() => setAddressSelectorOpen(false)}
        />
      )}

      {addressModalOpen && (
        <AddressFormModal
          initialAddress={editingAddress}
          defaultReceiverName={profile.name}
          defaultReceiverPhone={profile.phone}
          mandatory={profile.addresses.length === 0 && !editingAddress}
          onSave={handleSaveAddress}
          onClose={() => {
            setAddressModalOpen(false);
            setEditingAddress(null);
          }}
        />
      )}

      {selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          liveStatus={liveStatuses[selectedOrder.orderId] || selectedOrder.status}
          customerId={session?.user?.id || null}
          onReorder={handleReorder}
          onCancelOrder={handleCancelOrder}
          onClose={() => setSelectedOrder(null)}
        />
      )}

      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          allProducts={products}
          basket={basket}
          wishlistIds={wishlistIds}
          pdpSettings={pdpSettings}
          onAdd={handleAddToBasket}
          onUpdateQty={handleUpdateQty}
          onToggleWishlist={handleToggleWishlist}
          onSelectProduct={setSelectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}

      {loginModalOpen && (
        <LoginModal
          allowSkip={!loginMandatory}
          promptReason={
            loginMandatory
              ? 'Sign in or create an account to place your order'
              : ''
          }
          onSuccess={(newSession, phoneDigits, signedUpName) => {
            if (newSession) setSession(newSession);
            if (phoneDigits || signedUpName) {
              setProfile((prev) => {
                const next = {
                  ...prev,
                  name: signedUpName || prev.name,
                  phone: phoneDigits || prev.phone,
                };
                saveProfile(next);
                if (newSession?.user?.id) {
                  syncCustomerProfileToCloud(newSession.user.id, {
                    name: next.name,
                    phone: next.phone,
                  }).catch(() => {});
                }
                return next;
              });
            }
            setLoginModalOpen(false);
            setLoginMandatory(false);
          }}
          onSkip={() => {
            try {
              localStorage.setItem(LOGIN_SKIPPED_KEY, '1');
            } catch {
              // Ignore storage errors
            }
            setLoginModalOpen(false);
            setLoginMandatory(false);
          }}
          onClose={() => {
            try {
              localStorage.setItem(LOGIN_SKIPPED_KEY, '1');
            } catch {
              // Ignore storage errors
            }
            setLoginModalOpen(false);
            setLoginMandatory(false);
          }}
        />
      )}

      {reorderNotice && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-20 z-50 mx-auto max-w-md rounded-2xl bg-[#143D22] px-4 py-3 text-center text-xs font-semibold text-white shadow-lg"
        >
          {reorderNotice}
        </div>
      )}
    </div>
  );
}
