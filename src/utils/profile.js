import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';

const PROFILE_STORAGE_KEY = 'greenveg_profile_v1';
const LEGACY_STORAGE_KEY = 'greenveg_customer_details';
const ORDERS_STORAGE_KEY = 'greenveg_orders_v1';

/**
 * Formats a structured address object into a single readable string.
 */
export function formatAddressText(addr) {
  if (!addr) return '';
  return [addr.house, addr.street, addr.area]
    .map((part) => (part || '').trim())
    .filter(Boolean)
    .join(', ');
}

/**
 * Loads the user's on-device profile, migrating legacy customer details if present.
 */
export function loadProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        name: parsed.name || '',
        phone: parsed.phone || '',
        addresses: Array.isArray(parsed.addresses) ? parsed.addresses : [],
        defaultAddressId: parsed.defaultAddressId || null,
      };
    }

    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw);
      const addresses = legacy.address?.trim()
        ? [
            {
              id: 'addr-default',
              label: 'Home',
              house: legacy.address.trim(),
              street: '',
              area: '',
              mapPin: '',
            },
          ]
        : [];
      return {
        name: legacy.name || '',
        phone: legacy.phone || '',
        addresses,
        defaultAddressId: addresses[0]?.id || null,
      };
    }
  } catch {
    // Ignore storage errors
  }

  return {
    name: '',
    phone: '',
    addresses: [],
    defaultAddressId: null,
  };
}

/**
 * Persists the user's profile to localStorage.
 */
export function saveProfile(profile) {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

/**
 * Loads saved past orders (most recent first).
 */
export function loadOrderHistory() {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Prepends a submitted order to local order history (keeps up to 20 orders).
 */
export function saveOrderToHistory(order) {
  try {
    const existing = loadOrderHistory();
    const deduped = existing.filter((o) => o.orderId !== order.orderId);
    const next = [order, ...deduped].slice(0, 20);
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

/**
 * Updates the cached status of an order in localStorage history.
 */
export function updateOrderStatusInHistory(orderId, status) {
  try {
    const existing = loadOrderHistory();
    const next = existing.map((o) =>
      o.orderId === orderId ? { ...o, status } : o
    );
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

/**
 * Requests GPS coordinates via Capacitor Geolocation (or browser fallback)
 * and returns a shareable Google Maps pin URL.
 */
export async function getCurrentGpsPinUrl() {
  if (Capacitor.isNativePlatform()) {
    const perms = await Geolocation.checkPermissions();
    if (perms.location !== 'granted' && perms.coarseLocation !== 'granted') {
      const requested = await Geolocation.requestPermissions();
      if (requested.location !== 'granted' && requested.coarseLocation !== 'granted') {
        throw new Error('Location permission denied');
      }
    }
    const pos = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true,
      timeout: 12000,
    });
    const lat = pos.coords.latitude.toFixed(6);
    const lng = pos.coords.longitude.toFixed(6);
    return `https://maps.google.com/?q=${lat},${lng}`;
  }

  if (!navigator?.geolocation) {
    throw new Error('Geolocation not supported');
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        resolve(`https://maps.google.com/?q=${lat},${lng}`);
      },
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: 12000 }
    );
  });
}
