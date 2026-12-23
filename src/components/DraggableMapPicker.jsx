import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

/**
 * Zepto/Swiggy-style interactive map: the green pin stays fixed in the dead center
 * while the user pans/zooms the map underneath for pinpoint doorstep accuracy.
 */
export default function DraggableMapPicker({ lat, lng, onChange }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const onChangeRef = useRef(onChange);
  const programmaticMoveRef = useRef(false);
  const initialCoordsRef = useRef({ lat, lng });

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;

    const numLat = Number(initialCoordsRef.current.lat);
    const numLng = Number(initialCoordsRef.current.lng);
    const map = L.map(containerRef.current, {
      center: [numLat, numLng],
      zoom: 18,
      zoomControl: true,
      attributionControl: false,
    });

    // Use Google's crisp road map tiles for accurate Indian street/building layout
    L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      maxZoom: 20,
    }).addTo(map);

    map.on('moveend', () => {
      if (programmaticMoveRef.current) {
        programmaticMoveRef.current = false;
        return;
      }
      const center = map.getCenter();
      onChangeRef.current?.(center.lat.toFixed(6), center.lng.toFixed(6));
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;
    const numLat = Number(lat);
    const numLng = Number(lng);
    if (Number.isNaN(numLat) || Number.isNaN(numLng)) return;

    const cur = mapRef.current.getCenter();
    if (Math.abs(cur.lat - numLat) > 0.00002 || Math.abs(cur.lng - numLng) > 0.00002) {
      programmaticMoveRef.current = true;
      mapRef.current.setView([numLat, numLng], mapRef.current.getZoom(), { animate: true });
    }
  }, [lat, lng]);

  return (
    <div className="relative h-48 w-full overflow-hidden">
      <div
        ref={containerRef}
        className="h-full w-full z-0"
        aria-label="Move map to adjust delivery pin"
      />
      {/* Fixed Center Pin (Zepto/Swiggy style) */}
      <div className="pointer-events-none absolute inset-0 z-[400] flex items-center justify-center">
        <div className="relative -translate-y-4 flex flex-col items-center">
          <div className="h-8 w-8 rounded-full rounded-br-none rotate-45 border-[3px] border-white bg-[#1B7F3B] shadow-lg" />
          <div className="mt-1 h-1.5 w-1.5 rounded-full bg-[#143D22]/70" />
        </div>
      </div>
    </div>
  );
}
