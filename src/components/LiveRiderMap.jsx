import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Bike, Navigation, Phone, Radio, ShieldCheck, Sparkles } from 'lucide-react';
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
  if (!iso) return 'Connecting GPS';
  const sec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (sec < 10) return 'Live · Just now';
  if (sec < 60) return `Live · ${sec}s ago`;
  return `Updated ${Math.floor(sec / 60)}m ago`;
}

function getInitials(name) {
  const parts = String(name || 'GV')
    .trim()
    .split(/\s+/)
    .slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() || '').join('') || 'GV';
}

export default function LiveRiderMap({ orderId, mapPin }) {
  const [tracking, setTracking] = useState(null);
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const riderMarkerRef = useRef(null);
  const customerMarkerRef = useRef(null);
  const glowLineRef = useRef(null);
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
    const arrived = km < 0.15;
    return {
      arrived,
      distanceLabel: arrived ? 'At your doorstep' : `${km.toFixed(1)} km away`,
      etaLabel: arrived ? 'Arriving now' : `${mins} min${mins > 1 ? 's' : ''}`,
      progressPct: Math.max(12, Math.min(98, Math.round((1 - Math.min(km, 5) / 5) * 100))),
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
        html: `
          <div style="position:relative;display:flex;align-items:center;justify-content:center;width:30px;height:30px;">
            <span style="position:absolute;inset:0;border-radius:9999px;background:rgba(27,127,59,0.22);"></span>
            <span style="position:relative;width:16px;height:16px;border-radius:9999px;background:#143D22;border:3px solid #FFFFFF;box-shadow:0 3px 10px rgba(0,0,0,0.35);"></span>
          </div>
        `,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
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
      const headingDeg = Number(tracking?.heading) || 0;
      const riderIcon = L.divIcon({
        className: '',
        html: `
          <div style="position:relative;display:flex;align-items:center;justify-content:center;width:38px;height:38px;">
            <span style="position:absolute;inset:0;border-radius:9999px;background:rgba(245,158,11,0.28);"></span>
            <div style="position:relative;width:28px;height:28px;border-radius:9999px;background:linear-gradient(135deg,#F59E0B,#D97706);border:2.5px solid #143D22;color:#143D22;font-weight:900;font-size:11px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(20,61,34,0.45);transform:rotate(${headingDeg}deg);">
              ▲
            </div>
          </div>
        `,
        iconSize: [38, 38],
        iconAnchor: [19, 19],
      });
      if (!riderMarkerRef.current) {
        riderMarkerRef.current = L.marker([riderCoords.lat, riderCoords.lng], {
          icon: riderIcon,
        }).addTo(map);
      } else {
        riderMarkerRef.current.setLatLng([riderCoords.lat, riderCoords.lng]);
        riderMarkerRef.current.setIcon(riderIcon);
      }
    }

    if (customerCoords && riderCoords) {
      const pts = [
        [riderCoords.lat, riderCoords.lng],
        [customerCoords.lat, customerCoords.lng],
      ];
      if (!glowLineRef.current) {
        glowLineRef.current = L.polyline(pts, {
          color: '#1B7F3B',
          weight: 7,
          opacity: 0.18,
        }).addTo(map);
      } else {
        glowLineRef.current.setLatLngs(pts);
      }
      if (!lineRef.current) {
        lineRef.current = L.polyline(pts, {
          color: '#143D22',
          weight: 3,
          dashArray: '7 7',
        }).addTo(map);
      } else {
        lineRef.current.setLatLngs(pts);
      }
      map.fitBounds(pts, { padding: [42, 42], maxZoom: 16 });
    } else if (target) {
      map.setView([target.lat, target.lng], 15);
    }
  }, [riderCoords, customerCoords, tracking?.heading]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        riderMarkerRef.current = null;
        customerMarkerRef.current = null;
        glowLineRef.current = null;
        lineRef.current = null;
      }
    };
  }, []);

  const otpDigits = tracking?.delivery_otp ? String(tracking.delivery_otp).split('') : [];
  const telHref = tracking?.rider_phone
    ? `tel:${String(tracking.rider_phone).replace(/[^\d+]/g, '')}`
    : null;

  return (
    <div className="mt-4 overflow-hidden rounded-3xl border border-[#143D22]/15 bg-gradient-to-b from-[#0E2B18] via-[#143D22] to-[#174829] p-3.5 text-white shadow-xl">
      {/* Luxury Header Strip */}
      <div className="flex items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
            <Navigation className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[10px] font-bold tracking-[0.16em] text-emerald-200/90 uppercase">
              Express Dispatch
            </p>
            <h4 className="font-heading text-xs font-extrabold tracking-tight text-white">
              Live Delivery Radar
            </h4>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-200">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          <span>{formatFreshness(tracking?.last_location_at)}</span>
        </span>
      </div>

      {/* Live Map Viewport */}
      {riderCoords || customerCoords ? (
        <div className="relative h-56 w-full overflow-hidden rounded-2xl border border-white/15 bg-[#E8F0E8] shadow-inner">
          <div ref={mapContainerRef} className="z-0 h-full w-full" aria-label="Live delivery map" />

          {/* Floating Glassmorphic ETA Card */}
          <div className="pointer-events-none absolute right-2.5 bottom-2.5 left-2.5 z-[400] rounded-2xl border border-white/60 bg-white/92 p-3 text-[#143D22] shadow-lg backdrop-blur-md">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold tracking-wider text-[#1B7F3B] uppercase">
                  {etaSummary?.arrived ? 'Arrival Imminent' : 'Estimated Arrival'}
                </p>
                <p className="font-heading text-base leading-tight font-extrabold text-[#143D22]">
                  {etaSummary ? etaSummary.etaLabel : 'On the way'}
                </p>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#143D22] px-2.5 py-1 text-[10px] font-extrabold text-[#F59E0B]">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  <span>{etaSummary ? etaSummary.distanceLabel : 'GPS Active'}</span>
                </span>
              </div>
            </div>
            {etaSummary && (
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-emerald-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#1B7F3B] to-[#F59E0B] transition-all duration-700"
                  style={{ width: `${etaSummary.progressPct}%` }}
                />
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-4 backdrop-blur-sm">
          <Radio className="h-5 w-5 animate-pulse text-[#F59E0B]" aria-hidden="true" />
          <div>
            <p className="text-xs font-extrabold text-white">Connecting to rider GPS...</p>
            <p className="text-[11px] text-emerald-100/80">
              Live map coordinates will appear as soon as your rider moves.
            </p>
          </div>
        </div>
      )}

      {/* 4-Digit Delivery PIN Vault */}
      {otpDigits.length === 4 && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-[#F59E0B]/35 bg-white/10 px-3.5 py-3 backdrop-blur-sm">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F59E0B]/20 text-[#F59E0B]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[10px] font-bold tracking-wider text-[#F59E0B] uppercase">
                Doorstep Delivery PIN
              </p>
              <p className="text-[11px] text-emerald-100/90">Share with rider on arrival</p>
            </div>
          </div>
          <div className="flex gap-1.5">
            {otpDigits.map((d, i) => (
              <span
                key={i}
                className="flex h-9 w-8 items-center justify-center rounded-xl border border-white/25 bg-white font-heading text-base font-extrabold text-[#143D22] shadow-sm"
              >
                {d}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Concierge Rider Strip */}
      {tracking?.rider_name && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 backdrop-blur-sm">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#F59E0B] to-amber-600 font-heading text-xs font-extrabold text-[#143D22] shadow-sm">
              {getInitials(tracking.rider_name)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-white">{tracking.rider_name}</p>
              <p className="flex items-center gap-1 text-[11px] text-emerald-100/80">
                <Bike className="h-3 w-3 shrink-0 text-[#F59E0B]" aria-hidden="true" />
                <span className="truncate">
                  {tracking.vehicle_number || 'GreenVeg Delivery Partner'}
                </span>
              </p>
            </div>
          </div>
          {telHref && (
            <a
              href={telHref}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-[#F59E0B] px-3.5 text-xs font-extrabold text-[#143D22] shadow-sm transition hover:bg-amber-400"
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
