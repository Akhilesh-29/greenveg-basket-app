import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Bike,
  LocateFixed,
  Maximize2,
  Minimize2,
  Navigation,
  Phone,
  Radio,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { fetchActiveOrderRider, subscribeToRiderLocation } from '../utils/orders';
import { notifyOrderStatusChange } from '../utils/notifications';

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

function computeBearing(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const toDeg = (rad) => (rad * 180) / Math.PI;
  const dLng = toRad(lng2 - lng1);
  const y = Math.sin(dLng) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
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

function buildRiderDivIcon(headingDeg = 0) {
  const flipX = headingDeg > 180 && headingDeg < 360 ? -1 : 1;
  return L.divIcon({
    className: '',
    html: `
      <div style="position:relative;display:flex;flex-direction:column;align-items:center;width:68px;height:58px;">
        <div style="background:#143D22;color:#F59E0B;border:1.5px solid #F59E0B;border-radius:9999px;padding:1px 6px;font-size:8px;font-weight:900;letter-spacing:0.06em;box-shadow:0 2px 6px rgba(0,0,0,0.35);white-space:nowrap;margin-bottom:2px;">
          GREENVEG
        </div>
        <div style="position:relative;display:flex;align-items:center;justify-content:center;width:36px;height:36px;">
          <span style="position:absolute;inset:0;border-radius:9999px;background:rgba(245,158,11,0.30);"></span>
          <div style="position:relative;width:30px;height:30px;border-radius:9999px;background:linear-gradient(135deg,#F59E0B,#D97706);border:2.5px solid #143D22;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(20,61,34,0.45);transform:scaleX(${flipX});">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#143D22" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="18.5" cy="17.5" r="3.5"/>
              <circle cx="5.5" cy="17.5" r="3.5"/>
              <circle cx="15" cy="5" r="1"/>
              <path d="M12 17.5V14l-3-3 4-3 2 3h2"/>
            </svg>
          </div>
        </div>
      </div>
    `,
    iconSize: [68, 58],
    iconAnchor: [34, 39],
  });
}

export default function LiveRiderMap({ orderId, mapPin }) {
  const [tracking, setTracking] = useState(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [routeData, setRouteData] = useState({
    points: null,
    distanceKm: null,
    durationMin: null,
  });

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const riderMarkerRef = useRef(null);
  const customerMarkerRef = useRef(null);
  const glowLineRef = useRef(null);
  const lineRef = useRef(null);
  const prevRiderPosRef = useRef(null);
  const animFrameRef = useRef(null);
  const lastRouteFetchRef = useRef({ lat: null, lng: null, ts: 0 });
  const userPannedRef = useRef(false);
  const arrivedNotifiedRef = useRef(false);

  const customerCoords = useMemo(() => parseLatLng(mapPin), [mapPin]);

  // Fetch initial + fallback poll
  useEffect(() => {
    let active = true;
    const load = async () => {
      const data = await fetchActiveOrderRider(orderId);
      if (active && data) {
        if (data.arrived_at && !arrivedNotifiedRef.current) {
          arrivedNotifiedRef.current = true;
          notifyOrderStatusChange(orderId, 'rider_arrived');
        }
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

  // Realtime WebSocket subscription for instant rider movement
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

  // Fetch road-snapped route from OSRM (throttled every >=15s or >=80m)
  useEffect(() => {
    if (!riderCoords || !customerCoords) return undefined;
    const now = Date.now();
    const prev = lastRouteFetchRef.current;
    const movedKm =
      prev.lat != null
        ? haversineKm(prev.lat, prev.lng, riderCoords.lat, riderCoords.lng)
        : 999;

    if (now - prev.ts < 15000 && movedKm < 0.08) return undefined;

    lastRouteFetchRef.current = { lat: riderCoords.lat, lng: riderCoords.lng, ts: now };
    const controller = new AbortController();

    fetch(
      `https://router.project-osrm.org/route/v1/driving/${riderCoords.lng},${riderCoords.lat};${customerCoords.lng},${customerCoords.lat}?overview=full&geometries=geojson`,
      { signal: controller.signal }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const route = json?.routes?.[0];
        const coords = route?.geometry?.coordinates;
        if (Array.isArray(coords) && coords.length > 1) {
          setRouteData({
            points: coords.map(([lng, lat]) => [lat, lng]),
            distanceKm: route.distance / 1000,
            durationMin: Math.max(1, Math.round(route.duration / 60)),
          });
        }
      })
      .catch(() => {
        // Fallback silently to straight-line Haversine
      });

    return () => controller.abort();
  }, [riderCoords, customerCoords]);

  const etaSummary = useMemo(() => {
    if (!riderCoords || !customerCoords) return null;
    const straightKm = haversineKm(
      riderCoords.lat,
      riderCoords.lng,
      customerCoords.lat,
      customerCoords.lng
    );
    const km = routeData.distanceKm ?? straightKm;
    const mins = routeData.durationMin ?? Math.max(1, Math.round((km / 22) * 60));
    const arrived = straightKm < 0.12;
    return {
      arrived,
      distanceLabel: arrived ? 'At your gate' : `${km.toFixed(1)} km away`,
      etaLabel: arrived ? 'Arriving now' : `${mins} min${mins > 1 ? 's' : ''}`,
      progressPct: Math.max(14, Math.min(98, Math.round((1 - Math.min(km, 5) / 5) * 100))),
    };
  }, [riderCoords, customerCoords, routeData]);

  const recenterMap = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    userPannedRef.current = false;
    if (customerCoords && riderCoords) {
      map.fitBounds(
        [
          [riderCoords.lat, riderCoords.lng],
          [customerCoords.lat, customerCoords.lng],
        ],
        { padding: [46, 46], maxZoom: 16, animate: true }
      );
    } else if (riderCoords || customerCoords) {
      const target = riderCoords || customerCoords;
      map.setView([target.lat, target.lng], 15, { animate: true });
    }
  }, [riderCoords, customerCoords]);

  // Initialize & update Leaflet map, markers, smooth glide, and road polyline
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
      map.on('dragstart', () => {
        userPannedRef.current = true;
      });
      mapRef.current = map;
    }

    const map = mapRef.current;
    setTimeout(() => map.invalidateSize(), 120);

    if (customerCoords) {
      const custIcon = L.divIcon({
        className: '',
        html: `
          <div style="position:relative;display:flex;align-items:center;justify-content:center;width:32px;height:32px;">
            <span style="position:absolute;inset:0;border-radius:9999px;background:rgba(27,127,59,0.22);"></span>
            <span style="position:relative;width:18px;height:18px;border-radius:9999px;background:#143D22;border:3px solid #FFFFFF;box-shadow:0 3px 10px rgba(0,0,0,0.35);"></span>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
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
      const prevPos = prevRiderPosRef.current;
      const computedHeading =
        tracking?.heading != null
          ? Number(tracking.heading)
          : prevPos &&
            (Math.abs(prevPos.lat - riderCoords.lat) > 0.00003 ||
              Math.abs(prevPos.lng - riderCoords.lng) > 0.00003)
          ? computeBearing(prevPos.lat, prevPos.lng, riderCoords.lat, riderCoords.lng)
          : 0;

      const icon = buildRiderDivIcon(computedHeading);

      if (!riderMarkerRef.current) {
        riderMarkerRef.current = L.marker([riderCoords.lat, riderCoords.lng], { icon }).addTo(map);
        prevRiderPosRef.current = riderCoords;
      } else {
        riderMarkerRef.current.setIcon(icon);
        const startPos = prevPos || riderCoords;
        const startTime = performance.now();
        const duration = 1100;

        if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);

        const step = (now) => {
          const t = Math.min(1, (now - startTime) / duration);
          const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          const lat = startPos.lat + (riderCoords.lat - startPos.lat) * eased;
          const lng = startPos.lng + (riderCoords.lng - startPos.lng) * eased;
          riderMarkerRef.current?.setLatLng([lat, lng]);

          if (customerCoords && (glowLineRef.current || lineRef.current)) {
            const livePts = routeData.points
              ? [[lat, lng], ...routeData.points.slice(1)]
              : [
                  [lat, lng],
                  [customerCoords.lat, customerCoords.lng],
                ];
            glowLineRef.current?.setLatLngs(livePts);
            lineRef.current?.setLatLngs(livePts);
          }

          if (t < 1) {
            animFrameRef.current = requestAnimationFrame(step);
          } else {
            prevRiderPosRef.current = riderCoords;
          }
        };
        animFrameRef.current = requestAnimationFrame(step);
      }
    }

    if (customerCoords && riderCoords) {
      const pts = routeData.points || [
        [riderCoords.lat, riderCoords.lng],
        [customerCoords.lat, customerCoords.lng],
      ];
      if (!glowLineRef.current) {
        glowLineRef.current = L.polyline(pts, {
          color: '#1B7F3B',
          weight: 8,
          opacity: 0.2,
          lineCap: 'round',
        }).addTo(map);
      } else {
        glowLineRef.current.setLatLngs(pts);
      }

      if (!lineRef.current) {
        lineRef.current = L.polyline(pts, {
          color: '#143D22',
          weight: 3.5,
          dashArray: routeData.points ? undefined : '7 7',
          lineCap: 'round',
        }).addTo(map);
      } else {
        lineRef.current.setLatLngs(pts);
        lineRef.current.setStyle({ dashArray: routeData.points ? undefined : '7 7' });
      }

      if (!userPannedRef.current) {
        map.fitBounds(pts, { padding: [46, 46], maxZoom: 16 });
      }
    } else if (!userPannedRef.current && target) {
      map.setView([target.lat, target.lng], 15);
    }
  }, [riderCoords, customerCoords, tracking?.heading, routeData.points, fullscreen]);

  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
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

  const containerClass = fullscreen
    ? 'fixed inset-0 z-[80] flex flex-col bg-[#0E2B18] text-white'
    : 'mt-4 overflow-hidden rounded-3xl border border-[#143D22]/15 bg-gradient-to-b from-[#0E2B18] via-[#143D22] to-[#174829] p-3.5 text-white shadow-xl';

  return (
    <div className={containerClass}>
      {/* Luxury Header Strip */}
      <div
        className={`flex items-center justify-between gap-2 ${
          fullscreen ? 'px-4 pt-4 pb-3' : 'pb-3'
        }`}
      >
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
            <Navigation className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[10px] font-bold tracking-[0.16em] text-emerald-200/90 uppercase">
              Express Dispatch
            </p>
            <h4 className="font-heading text-xs font-extrabold tracking-tight text-white">
              {tracking?.rider_name
                ? `${tracking.rider_name.split(' ')[0]} is on the way`
                : 'Live Delivery Radar'}
            </h4>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-200">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            <span>{formatFreshness(tracking?.last_location_at)}</span>
          </span>
          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            aria-label={fullscreen ? 'Exit fullscreen tracking' : 'Expand fullscreen tracking'}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25"
          >
            {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Live Map Viewport */}
      {riderCoords || customerCoords ? (
        <div
          className={`relative w-full overflow-hidden border border-white/15 bg-[#E8F0E8] shadow-inner ${
            fullscreen ? 'flex-1' : 'h-60 rounded-2xl'
          }`}
        >
          <div ref={mapContainerRef} className="z-0 h-full w-full" aria-label="Live delivery map" />

          {/* Recenter Button (Uber/Ola style) */}
          <button
            type="button"
            onClick={recenterMap}
            aria-label="Recenter map on rider and delivery pin"
            className="absolute top-3 right-3 z-[400] flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white/95 text-[#143D22] shadow-md hover:bg-white"
          >
            <LocateFixed className="h-4 w-4" />
          </button>

          {/* Floating Glassmorphic ETA Card */}
          <div className="pointer-events-none absolute right-2.5 bottom-2.5 left-2.5 z-[400] rounded-2xl border border-white/60 bg-white/92 p-3 text-[#143D22] shadow-lg backdrop-blur-md">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold tracking-wider text-[#1B7F3B] uppercase">
                  {tracking?.arrived_at
                    ? 'Rider Has Arrived!'
                    : etaSummary?.arrived
                    ? 'Arrival Imminent'
                    : 'Estimated Arrival'}
                </p>
                <p className="font-heading text-base leading-tight font-extrabold text-[#143D22]">
                  {tracking?.arrived_at
                    ? 'Waiting at your gate'
                    : etaSummary
                    ? etaSummary.etaLabel
                    : 'On the way'}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#143D22] px-2.5 py-1 text-[10px] font-extrabold text-[#F59E0B]">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>
                  {tracking?.arrived_at
                    ? 'Arrived ✓'
                    : etaSummary
                    ? etaSummary.distanceLabel
                    : 'GPS Active'}
                </span>
              </span>
            </div>
            {etaSummary && (
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-emerald-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#1B7F3B] to-[#F59E0B] transition-all duration-700"
                  style={{ width: `${tracking?.arrived_at ? 100 : etaSummary.progressPct}%` }}
                />
              </div>
            )}
          </div>
        </div>
      ) : (
        <div
          className={`flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-4 backdrop-blur-sm ${
            fullscreen ? 'mx-4' : ''
          }`}
        >
          <Radio className="h-5 w-5 animate-pulse text-[#F59E0B]" aria-hidden="true" />
          <div>
            <p className="text-xs font-extrabold text-white">Connecting to rider GPS...</p>
            <p className="text-[11px] text-emerald-100/80">
              Live map coordinates will appear as soon as your rider moves.
            </p>
          </div>
        </div>
      )}

      {/* Bottom Sheet Section (PIN + Concierge Rider) */}
      <div className={fullscreen ? 'space-y-3 bg-[#143D22] p-4 pb-6' : 'space-y-3 pt-3'}>
        {tracking?.arrived_at && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-2xl border border-amber-300/60 bg-[#F59E0B] px-3.5 py-2.5 text-[#143D22] shadow-md"
          >
            <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="text-xs">
              <p className="font-extrabold">Rider Has Arrived at Your Doorstep!</p>
              <p className="text-[11px] font-semibold">
                Please share your 4-digit PIN below to collect your order.
              </p>
            </div>
          </div>
        )}

        {otpDigits.length === 4 && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#F59E0B]/35 bg-white/10 px-3.5 py-3 backdrop-blur-sm">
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

        {tracking?.rider_name && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 backdrop-blur-sm">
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
    </div>
  );
}
