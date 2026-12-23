import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import config from '../config';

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
export function clearLocalUserData() {
  try {
    localStorage.removeItem(PROFILE_STORAGE_KEY);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    localStorage.removeItem(ORDERS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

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
    const next = [order, ...deduped].slice(0, 40);
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

/**
 * Merges orders fetched from Supabase into local orderHistory (deduped by orderId, newest first).
 */
export function mergeCloudOrdersIntoHistory(cloudOrders) {
  try {
    const existing = loadOrderHistory();
    const byId = new Map();
    for (const o of existing) {
      if (o?.orderId) byId.set(o.orderId, o);
    }
    for (const c of cloudOrders || []) {
      if (!c?.orderId) continue;
      const prev = byId.get(c.orderId);
      byId.set(c.orderId, prev ? { ...prev, ...c } : c);
    }
    const merged = Array.from(byId.values())
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
      .slice(0, 40);
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(merged));
    return merged;
  } catch {
    return loadOrderHistory();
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
 * Removes orders from localStorage history that no longer exist in Supabase.
 */
export function pruneMissingOrdersFromHistory(missingOrderIds) {
  try {
    const removeSet = new Set(missingOrderIds);
    const existing = loadOrderHistory();
    const next = existing.filter((o) => !removeSet.has(o.orderId));
    if (next.length !== existing.length) {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(next));
    }
    return next;
  } catch {
    return loadOrderHistory();
  }
}

/**
 * Reverse-geocodes lat/lng using Google Maps Geocoding API (if configured in config.js)
 * or OpenStreetMap Nominatim (zoom=18) as a free fallback.
 */
export async function reverseGeocode(lat, lng) {
  const gmapsKey = config.googleMapsApiKey?.trim();
  if (gmapsKey) {
    try {
      const res = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${encodeURIComponent(gmapsKey)}`
      );
      if (res.ok) {
        const data = await res.json();
        const first = data?.results?.[0];
        if (first) {
          const getComp = (type) =>
            first.address_components?.find((c) => c.types?.includes(type))?.long_name || '';

          const streetParts = [
            getComp('premise') || getComp('street_number'),
            getComp('route'),
            getComp('sublocality_level_2') || getComp('sublocality_level_3'),
          ].filter(Boolean);

          const areaParts = [
            getComp('sublocality_level_1') || getComp('locality'),
            getComp('postal_code'),
          ].filter(Boolean);

          return {
            street: streetParts.join(', '),
            area: areaParts.join(' - '),
            displayName: first.formatted_address || '',
          };
        }
      }
    } catch {
      // Fall back to Nominatim if Google Geocoding fails
    }
  }

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&lat=${lat}&lon=${lng}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data?.address || {};

    const streetParts = [
      addr.house_number,
      addr.road || addr.pedestrian || addr.residential,
      addr.neighbourhood || addr.quarter,
    ].filter(Boolean);

    const areaParts = [
      addr.suburb || addr.city_district || addr.town || addr.village || addr.city,
      addr.postcode,
    ].filter(Boolean);

    return {
      street: streetParts.join(', '),
      area: areaParts.join(' - '),
      displayName: data?.display_name || '',
    };
  } catch {
    return null;
  }
}

/**
 * Extracts lat,lng from a Google Maps pin URL (e.g. https://maps.google.com/?q=12.97,77.64).
 */
export function parseCoordsFromMapPin(mapPin) {
  if (!mapPin) return null;
  const match = String(mapPin).match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
  if (!match) return null;
  return { lat: match[1], lng: match[2] };
}

/**
 * Requests GPS coordinates via Capacitor Geolocation (or browser fallback),
 * reverse-geocodes the address, and returns { lat, lng, mapPin, street, area, displayName }.
 */
export async function getCurrentGpsPinData() {
  let lat;
  let lng;

  if (Capacitor.isNativePlatform()) {
    const perms = await Geolocation.checkPermissions();
    if (perms.location !== 'granted' && perms.coarseLocation !== 'granted') {
      const requested = await Geolocation.requestPermissions();
      if (requested.location !== 'granted' && requested.coarseLocation !== 'granted') {
        const err = new Error('PERMISSION_DENIED');
        err.code = 'PERMISSION_DENIED';
        throw err;
      }
    }

    let pos;
    try {
      pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 10000,
      });
    } catch (firstErr) {
      const msg = String(firstErr?.message || '').toLowerCase();
      if (msg.includes('not enabled') || msg.includes('disabled') || msg.includes('location services')) {
        const err = new Error('GPS_DISABLED');
        err.code = 'GPS_DISABLED';
        throw err;
      }
      // Fallback to network/coarse location if high-accuracy GPS times out indoors
      pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 30000,
      });
    }

    lat = pos.coords.latitude.toFixed(6);
    lng = pos.coords.longitude.toFixed(6);
  } else {
    if (!navigator?.geolocation) {
      throw new Error('Geolocation not supported');
    }

    const coords = await new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve(pos.coords),
        (err) => reject(err),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 10000 }
      );
    });
    lat = coords.latitude.toFixed(6);
    lng = coords.longitude.toFixed(6);
  }

  const mapPin = `https://maps.google.com/?q=${lat},${lng}`;
  const geo = await reverseGeocode(lat, lng);

  return {
    lat,
    lng,
    mapPin,
    street: geo?.street || '',
    area: geo?.area || '',
    displayName: geo?.displayName || '',
  };
}
