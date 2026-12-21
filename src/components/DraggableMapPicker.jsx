import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const PIN_ICON = L.divIcon({
  className: 'greenveg-map-pin',
  html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:#1B7F3B;border:3px solid #ffffff;transform:rotate(-45deg);box-shadow:0 3px 10px rgba(0,0,0,0.35);"></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

/**
 * Interactive Leaflet map with a draggable & tap-to-move pin
 * so customers can fine-tune their exact delivery doorstep.
 */
export default function DraggableMapPicker({ lat, lng, onChange }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;

    const numLat = Number(lat);
    const numLng = Number(lng);
    const map = L.map(containerRef.current, {
      center: [numLat, numLng],
      zoom: 17,
      zoomControl: true,
      attributionControl: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([numLat, numLng], {
      icon: PIN_ICON,
      draggable: true,
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      onChangeRef.current?.(pos.lat.toFixed(6), pos.lng.toFixed(6));
    });

    map.on('click', (e) => {
      marker.setLatLng(e.latlng);
      onChangeRef.current?.(e.latlng.lat.toFixed(6), e.latlng.lng.toFixed(6));
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    const numLat = Number(lat);
    const numLng = Number(lng);
    if (Number.isNaN(numLat) || Number.isNaN(numLng)) return;

    const cur = markerRef.current.getLatLng();
    if (Math.abs(cur.lat - numLat) > 0.00001 || Math.abs(cur.lng - numLng) > 0.00001) {
      markerRef.current.setLatLng([numLat, numLng]);
      mapRef.current.panTo([numLat, numLng]);
    }
  }, [lat, lng]);

  return (
    <div
      ref={containerRef}
      className="h-44 w-full z-0"
      aria-label="Draggable delivery location map"
    />
  );
}
