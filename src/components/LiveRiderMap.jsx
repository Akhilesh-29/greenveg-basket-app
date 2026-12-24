import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Bike, Navigation, Phone, ShieldCheck } from 'lucide-react';
import { fetchActiveOrderRider, subscribeToRiderLocation } from '../utils/orders';

function parseLatLng(mapPin) {
  const raw = String(mapPin || '').trim();
  const match = raw.match(/(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)/);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  return { lat, lng };
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function formatFreshness(iso) {
  if (!iso) return 'Waiting for GPS';
  const sec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (sec < 10) return 'Updated just now';
  if (sec < 60) return `Updated ${sec}s ago`;
  return `Updated ${Math.floor(sec / 60)}m ago`;
}

export default function LiveRiderMap({ orderId, mapPin }) {
  const [tracking, setTracking] = useState(null);
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const riderMarkerRef = useRef(null);
  const customerMarkerRef = useRef(null);
  const lineRef = useRef(null);

  const customerCoords = useMemo(() => parseLatLng(mapPin), [mapPin]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const data = await fetchActiveOrderRider(orderId);
      if (active && data) {
        setTracking((prev) => ({ ...prev, ...data }));
      }
    };
    load();
    const interval = setInterval(load, 9000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [orderId]);

  useEffect(() => {
    if (!tracking?.rider_id) return undefined;
    return subscribeToRiderLocation(tracking.rider_id, (updated) => {
      setTracking((prev) =>
        prev
          ? {
              ...prev,
              current_lat: updated.current_lat,
              current_lng: updated.current_lng,
              heading: updated.heading,
              last_location_at: updated.last_location_at,
            }
          : prev
      );
    });
  }, [tracking?.rider_id]);

  const riderCoords = useMemo(() => {
    if (tracking?.current_lat == null || tracking?.current_lng == null) return null;
    return { lat: Number(tracking.current_lat), lng: Number(tracking.current_lng) };
  }, [tracking?.current_lat, tracking?.current_lng]);

  const etaSummary = useMemo(() => {
    if (!riderCoords || !customerCoords) return null;
    const km = haversineKm(riderCoords.lat, riderCoords.lng, customerCoords.lat, customerCoords.lng);
    const mins = Math.max(1, Math.round((km / 22) * 60));
    return {
      distanceLabel: km < 0.15 ? 'Arriving now' : `${km.toFixed(1)} km away`,
      etaLabel: km < 0.15 ? 'At your gate' : `~${mins} min${mins > 1 ? 's' : ''}`,
    };
  }, [riderCoords, customerCoords]);

  useEffect(() => {
    const target = riderCoords || customerCoords;
    if (!mapContainerRef.current || !target) return undefined;

    if (!mapRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [target.lat, target.lng],
        zoom: 15,
        zoomControl: false,
        attributionControl: false,
      });
      L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
        maxZoom: 20,
      }).addTo(map);
      mapRef.current = map;
    }

    const map = mapRef.current;

    if (customerCoords) {
      const custIcon = L.divIcon({
        className: '',
        html: '<div style="width:18px;height:18px;border-radius:9999px;background:#1B7F3B;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>',
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
      if (!customerMarkerRef.current) {
        customerMarkerRef.current = L.marker([customerCoords.lat, customerCoords.lng], {
          icon: custIcon,
        }).addTo(map);
      } else {
        customerMarkerRef.current.setLatLng([customerCoords.lat, customerCoords.lng]);
      }
    }

    if (riderCoords) {
      const riderIcon = L.divIcon({
        className: '',
        html: '<div style="width:26px;height:26px;border-radius:9999px;background:#F59E0B;border:3px solid #143D22;color:#143D22;font-weight:900;font-size:12px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.35);">R</div>',
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      });
      if (!riderMarkerRef.current) {
        riderMarkerRef.current = L.marker([riderCoords.lat, riderCoords.lng], {
          icon: riderIcon,
        }).addTo(map);
      } else {
        riderMarkerRef.current.setLatLng([riderCoords.lat, riderCoords.lng]);
      }
    }

    if (customerCoords && riderCoords) {
      const pts = [
        [riderCoords.lat, riderCoords.lng],
        [customerCoords.lat, customerCoords.lng],
      ];
      if (!lineRef.current) {
        lineRef.current = L.polyline(pts, {
          color: '#1B7F3B',
          weight: 3,
          dashArray: '6 6',
        }).addTo(map);
      } else {
        lineRef.current.setLatLngs(pts);
      }
      map.fitBounds(pts, { padding: [32, 32], maxZoom: 16 });
    } else if (target) {
      map.setView([target.lat, target.lng], 15);
    }
  }, [riderCoords, customerCoords]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        riderMarkerRef.current = null;
        customerMarkerRef.current = null;
        lineRef.current = null;
      }
    };
  }, []);

  const otpDigits = tracking?.delivery_otp ? String(tracking.delivery_otp).split('') : [];
  const telHref = tracking?.rider_phone
    ? `tel:${String(tracking.rider_phone).replace(/[^\d+]/g, '')}`
    : null;

  return (
    <div className="mt-4 space-y-3 rounded-2xl border border-[#1B7F3B]/25 bg-white p-3.5 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Navigation className="h-4 w-4 text-[#1B7F3B]" aria-hidden="true" />
          <h4 className="font-heading text-xs font-extrabold tracking-wide text-[#143D22] uppercase">
            Live Rider Tracking
          </h4>
        </div>
        <span className="rounded-full bg-[#E8F5EC] px-2.5 py-0.5 text-[10px] font-extrabold text-[#14632D]">
          {formatFreshness(tracking?.last_location_at)}
        </span>
      </div>

      {(riderCoords || customerCoords) && (
        <div className="relative h-44 w-full overflow-hidden rounded-xl border border-gray-200">
          <div ref={mapContainerRef} className="z-0 h-full w-full" aria-label="Live delivery map" />
          {etaSummary && (
            <div className="pointer-events-none absolute top-2.5 left-2.5 z-[400] rounded-xl border border-gray-200 bg-white/95 px-3 py-1.5 shadow-md">
              <p className="text-xs font-extrabold text-[#143D22]">
                {etaSummary.distanceLabel} · {etaSummary.etaLabel}
              </p>
            </div>
          )}
        </div>
      )}

      {otpDigits.length === 4 && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#1B7F3B]/30 bg-[#E8F5EC] px-3 py-2.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#1B7F3B]" aria-hidden="true" />
            <div>
              <p className="text-[11px] font-extrabold text-[#143D22]">
                Delivery PIN (Share with Rider)
              </p>
              <p className="text-[10px] text-gray-600">Required at doorstep</p>
            </div>
          </div>
          <div className="flex gap-1">
            {otpDigits.map((d, i) => (
              <span
                key={i}
                className="flex h-8 w-7 items-center justify-center rounded-lg bg-[#143D22] font-heading text-sm font-extrabold text-white"
              >
                {d}
              </span>
            ))}
          </div>
        </div>
      )}

      {tracking?.rider_name && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-[#FAFAF7] px-3 py-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-[#143D22]">
              <Bike className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-[#143D22]">{tracking.rider_name}</p>
              <p className="text-[11px] text-gray-500">
                {tracking.vehicle_number || 'GreenVeg Delivery Partner'}
              </p>
            </div>
          </div>
          {telHref && (
            <a
              href={telHref}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#1B7F3B] px-3 text-xs font-extrabold text-white"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Call</span>
            </a>
          )}
        </div>
      )}
    </div>
  );
}
