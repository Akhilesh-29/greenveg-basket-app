import { useState } from 'react';
import { Briefcase, Check, ExternalLink, Home, Loader2, LocateFixed, MapPin, X } from 'lucide-react';
import config from '../config';
import { getCurrentGpsPinData, parseCoordsFromMapPin, reverseGeocode } from '../utils/profile';
import DraggableMapPicker from './DraggableMapPicker';

const LABELS = [
  { id: 'Home', Icon: Home },
  { id: 'Work', Icon: Briefcase },
  { id: 'Other', Icon: MapPin },
];

/**
 * Bottom-sheet / modal for creating or editing a saved delivery address
 * with 1-tap area chips and optional GPS pin capture.
 */
export default function AddressFormModal({ initialAddress, onSave, onClose }) {
  const [label, setLabel] = useState(initialAddress?.label || 'Home');
  const [house, setHouse] = useState(initialAddress?.house || '');
  const [street, setStreet] = useState(initialAddress?.street || '');
  const [area, setArea] = useState(initialAddress?.area || '');
  const [mapPin, setMapPin] = useState(initialAddress?.mapPin || '');
  const [detectedAddress, setDetectedAddress] = useState('');
  const [locating, setLocating] = useState(false);
  const [resolvingAddress, setResolvingAddress] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [error, setError] = useState('');

  const coords = parseCoordsFromMapPin(mapPin);

  const handleUseGps = async () => {
    setLocating(true);
    setGpsError('');
    try {
      const gps = await getCurrentGpsPinData();
      setMapPin(gps.mapPin);
      if (gps.displayName) setDetectedAddress(gps.displayName);
      if (gps.street && !street.trim()) setStreet(gps.street);
      if (gps.area && !area.trim()) setArea(gps.area);
    } catch (err) {
      const msg = String(err?.message || '').toLowerCase();
      if (err?.code === 'GPS_DISABLED' || msg.includes('not enabled') || msg.includes('disabled')) {
        setGpsError(
          'Your phone Location (GPS) is turned OFF. Swipe down from the top of your screen, turn on Location, and tap Retry.'
        );
      } else if (err?.code === 'PERMISSION_DENIED' || err?.code === 1 || msg.includes('denied')) {
        setGpsError(
          'Location permission is denied. Enable Location in Android Settings → Apps → GREENVEG BASKET → Permissions.'
        );
      } else {
        setGpsError(
          'Could not get GPS location. Please turn on Location in your phone settings and try again.'
        );
      }
    } finally {
      setLocating(false);
    }
  };

  const handleMapPinAdjust = async (nextLat, nextLng) => {
    const nextPin = `https://maps.google.com/?q=${nextLat},${nextLng}`;
    setMapPin(nextPin);
    setResolvingAddress(true);
    try {
      const geo = await reverseGeocode(nextLat, nextLng);
      if (geo?.displayName) setDetectedAddress(geo.displayName);
      if (geo?.street) setStreet(geo.street);
      if (geo?.area) setArea(geo.area);
    } finally {
      setResolvingAddress(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!house.trim() && !street.trim()) {
      setError('Please enter your flat / house number or street.');
      return;
    }

    onSave({
      id: initialAddress?.id || `addr-${Date.now()}`,
      label,
      house: house.trim(),
      street: street.trim(),
      area: area.trim(),
      mapPin: mapPin.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Save delivery address"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-lg font-extrabold text-[#143D22]">
            {initialAddress ? 'Edit Address' : 'Add Delivery Address'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close address form"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Address Label */}
          <div>
            <p className="mb-1.5 text-xs font-bold text-gray-600 uppercase">Save As</p>
            <div className="flex gap-2">
              {LABELS.map(({ id, Icon }) => {
                const selected = label === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setLabel(id)}
                    className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition ${
                      selected
                        ? 'border-[#1B7F3B] bg-[#E8F5EC] text-[#1B7F3B]'
                        : 'border-gray-200 bg-white text-gray-600'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{id}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1-Tap GPS Pin */}
          <div>
            <button
              type="button"
              onClick={handleUseGps}
              disabled={locating}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#1B7F3B]/30 bg-[#E8F5EC]/70 px-4 py-2.5 text-xs font-bold text-[#1B7F3B] transition active:scale-[0.99] disabled:opacity-60"
            >
              {locating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Getting GPS location...</span>
                </>
              ) : mapPin ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>GPS Pin Attached (Tap to Refresh)</span>
                </>
              ) : (
                <>
                  <LocateFixed className="h-4 w-4" aria-hidden="true" />
                  <span>Pin My Current GPS Location</span>
                </>
              )}
            </button>
            {gpsError && (
              <p className="mt-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700">
                {gpsError}
              </p>
            )}

            {coords && (
              <div className="mt-2.5 overflow-hidden rounded-xl border border-[#1B7F3B]/20 bg-[#FAFAF7]">
                <DraggableMapPicker
                  lat={coords.lat}
                  lng={coords.lng}
                  onChange={handleMapPinAdjust}
                />
                <div className="border-t border-gray-200 bg-white px-3 py-1.5 text-[10px] font-semibold text-[#1B7F3B]">
                  Move the map to place the green pin on your exact doorstep
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2 text-[11px]">
                  <span className="line-clamp-2 text-gray-600">
                    {resolvingAddress
                      ? 'Updating address for pinned location...'
                      : detectedAddress || `Pinned: ${coords.lat}, ${coords.lng}`}
                  </span>
                  <a
                    href={mapPin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 font-bold text-[#1B7F3B]"
                  >
                    <span>Open Map</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Flat / House No */}
          <div>
            <label htmlFor="addr-house" className="block text-xs font-bold text-[#143D22]">
              Flat / House No. &amp; Floor *
            </label>
            <input
              id="addr-house"
              type="text"
              value={house}
              onChange={(e) => {
                setHouse(e.target.value);
                setError('');
              }}
              placeholder="e.g., Flat 204, 2nd Floor, Green Residency"
              className="mt-1 min-h-[42px] w-full rounded-xl border border-gray-200 bg-[#FAFAF7] px-3.5 py-2 text-sm text-gray-900 focus:border-[#1B7F3B] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Street / Landmark */}
          <div>
            <label htmlFor="addr-street" className="block text-xs font-bold text-[#143D22]">
              Street / Cross / Landmark
            </label>
            <input
              id="addr-street"
              type="text"
              value={street}
              onChange={(e) => {
                setStreet(e.target.value);
                setError('');
              }}
              placeholder="e.g., 100 Feet Road, Near Metro Station"
              className="mt-1 min-h-[42px] w-full rounded-xl border border-gray-200 bg-[#FAFAF7] px-3.5 py-2 text-sm text-gray-900 focus:border-[#1B7F3B] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Neighborhood / Area Quick Chips */}
          <div>
            <label htmlFor="addr-area" className="block text-xs font-bold text-[#143D22]">
              Area / Neighborhood
            </label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {config.deliveryAreas.map((zone) => {
                const selected = area === zone;
                return (
                  <button
                    key={zone}
                    type="button"
                    onClick={() => setArea(zone)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      selected
                        ? 'bg-[#1B7F3B] text-white'
                        : 'border border-gray-200 bg-white text-gray-700'
                    }`}
                  >
                    {zone}
                  </button>
                );
              })}
            </div>
            <input
              id="addr-area"
              type="text"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="Or type your area / pincode"
              className="mt-2 min-h-[40px] w-full rounded-xl border border-gray-200 bg-[#FAFAF7] px-3.5 py-2 text-xs text-gray-900 focus:border-[#1B7F3B] focus:bg-white focus:outline-none"
            />
          </div>

          {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

          <button
            type="submit"
            className="min-h-[48px] w-full rounded-2xl bg-[#1B7F3B] px-5 py-3 text-sm font-bold text-white shadow-md shadow-[#1B7F3B]/20 transition active:scale-[0.99]"
          >
            Save Address
          </button>
        </form>
      </div>
    </div>
  );
}
