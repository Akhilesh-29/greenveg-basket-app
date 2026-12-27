import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Home,
  Loader2,
  LocateFixed,
  MapPin,
  MapPinOff,
  Phone,
  User,
  X,
} from 'lucide-react';
import { getCurrentGpsPinData, parseCoordsFromMapPin, reverseGeocode } from '../utils/profile';
import DraggableMapPicker from './DraggableMapPicker';

const LABELS = [
  { id: 'Home', Icon: Home },
  { id: 'Work', Icon: Briefcase },
  { id: 'Other', Icon: MapPin },
];

/**
 * Flagship 2-step Address modal:
 * 1. Auto-checks device GPS on open -> prompts to Turn On Location or Add Manually if off,
 *    otherwise shows draggable map pin with live detected address.
 * 2. Remaining address details (House/Flat, Street/Landmark, Label) + Receiver Name & Phone.
 *    (Area / Neighborhood section removed per UX streamline.)
 */
export default function AddressFormModal({
  initialAddress,
  defaultReceiverName = '',
  defaultReceiverPhone = '',
  mandatory = false,
  onSave,
  onClose,
}) {
  const [step, setStep] = useState(() => (initialAddress ? 'details' : 'locating'));
  const [label, setLabel] = useState(initialAddress?.label || 'Home');
  const [house, setHouse] = useState(initialAddress?.house || '');
  const [street, setStreet] = useState(initialAddress?.street || '');
  const [mapPin, setMapPin] = useState(initialAddress?.mapPin || '');
  const [detectedAddress, setDetectedAddress] = useState(initialAddress?.area || '');
  const [receiverName, setReceiverName] = useState(
    initialAddress?.receiverName || defaultReceiverName || ''
  );
  const [receiverPhone, setReceiverPhone] = useState(
    initialAddress?.receiverPhone || defaultReceiverPhone || ''
  );
  const [locating, setLocating] = useState(false);
  const [resolvingAddress, setResolvingAddress] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [error, setError] = useState('');

  const coords = parseCoordsFromMapPin(mapPin);

  const handleUseGps = useCallback(async () => {
    setLocating(true);
    setGpsError('');
    try {
      const gps = await getCurrentGpsPinData();
      setMapPin(gps.mapPin);
      if (gps.displayName) setDetectedAddress(gps.displayName);
      if (gps.street) setStreet((prev) => prev || gps.street);
      setStep('map');
    } catch (err) {
      const msg = String(err?.message || '').toLowerCase();
      if (err?.code === 'GPS_DISABLED' || msg.includes('not enabled') || msg.includes('disabled')) {
        setGpsError(
          'Location (GPS) is turned OFF on your phone. Turn on Location and tap Retry, or pin your location on the map.'
        );
      } else if (err?.code === 'PERMISSION_DENIED' || err?.code === 1 || msg.includes('denied')) {
        setGpsError(
          'Location permission is denied. Enable Location in Phone Settings → Apps → GREENVEG BASKET, or pin your location on the map.'
        );
      } else {
        setGpsError(
          'Could not detect your location. Turn on GPS and tap Retry, or pin your location on the map.'
        );
      }
      setStep('gps_off');
    } finally {
      setLocating(false);
    }
  }, []);

  const handleOpenMapFallback = useCallback(async () => {
    const fallbackLat = '12.978400';
    const fallbackLng = '77.640800';
    const current = parseCoordsFromMapPin(mapPin);
    const lat = current?.lat || fallbackLat;
    const lng = current?.lng || fallbackLng;
    setMapPin(`https://maps.google.com/?q=${lat},${lng}`);
    setStep('map');
    setResolvingAddress(true);
    try {
      const geo = await reverseGeocode(lat, lng);
      if (geo?.displayName) setDetectedAddress(geo.displayName);
      if (geo?.street) setStreet((prev) => prev || geo.street);
    } finally {
      setResolvingAddress(false);
    }
  }, [mapPin]);

  useEffect(() => {
    if (!initialAddress) {
      queueMicrotask(() => handleUseGps());
    }
  }, [initialAddress, handleUseGps]);

  const handleMapPinAdjust = async (nextLat, nextLng) => {
    const nextPin = `https://maps.google.com/?q=${nextLat},${nextLng}`;
    setMapPin(nextPin);
    setResolvingAddress(true);
    try {
      const geo = await reverseGeocode(nextLat, nextLng);
      if (geo?.displayName) setDetectedAddress(geo.displayName);
      if (geo?.street) setStreet(geo.street);
    } finally {
      setResolvingAddress(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!mapPin.trim() || !parseCoordsFromMapPin(mapPin)) {
      setError('Please drop your delivery pin on the map first so our rider can reach you.');
      handleOpenMapFallback();
      return;
    }
    if (!house.trim()) {
      setError('Please enter your Flat / House / Shop number.');
      return;
    }

    onSave({
      id: initialAddress?.id || `addr-${Date.now()}`,
      label,
      house: house.trim(),
      street: street.trim() || detectedAddress.trim(),
      area: '',
      mapPin: mapPin.trim(),
      receiverName: receiverName.trim(),
      receiverPhone: receiverPhone.replace(/\D/g, '').slice(-10),
    });
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-end justify-center bg-black/55 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Save delivery address"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            {step === 'details' && coords && (
              <button
                type="button"
                onClick={() => setStep('map')}
                aria-label="Back to map"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-[#143D22]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <h3 className="font-heading text-base font-extrabold text-[#143D22]">
              {initialAddress
                ? 'Edit Address'
                : step === 'map'
                ? 'Pin Delivery Location'
                : 'Add Address Details'}
            </h3>
          </div>
          {!mandatory && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close address form"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-600"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* STEP 0A: Auto-locating */}
        {step === 'locating' && (
          <div className="py-12 text-center">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#1B7F3B]" aria-hidden="true" />
            <p className="mt-3 text-sm font-extrabold text-[#143D22]">
              Fetching your exact location...
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Checking device GPS for 15–30 min delivery
            </p>
            <button
              type="button"
              onClick={handleOpenMapFallback}
              className="mt-5 text-xs font-bold text-[#1B7F3B] underline"
            >
              Pick location on map instead
            </button>
          </div>
        )}

        {/* STEP 0B: Device Location OFF Prompt */}
        {step === 'gps_off' && (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <MapPinOff className="h-6 w-6" aria-hidden="true" />
            </span>
            <h4 className="mt-3 font-heading text-sm font-extrabold text-[#143D22]">
              Enable Device Location
            </h4>
            <p className="mt-1 text-xs leading-relaxed text-gray-600">
              {gpsError ||
                'Turn on your device Location (GPS) so our rider gets your exact doorstep pin, or drop your pin on the map.'}
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleUseGps}
                disabled={locating}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B7F3B] px-4 text-xs font-extrabold text-white shadow-sm disabled:opacity-60"
              >
                {locating ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <LocateFixed className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{locating ? 'Checking Location...' : 'Turn On Location & Retry'}</span>
              </button>
              <button
                type="button"
                onClick={handleOpenMapFallback}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#1B7F3B]/30 bg-white px-4 text-xs font-bold text-[#143D22]"
              >
                <MapPin className="h-3.5 w-3.5 text-[#1B7F3B]" aria-hidden="true" />
                <span>Pin Location on Map</span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 1: Move Pin on Map & Confirm Exact Address */}
        {step === 'map' && coords && (
          <div className="mt-4 space-y-3">
            <div className="relative overflow-hidden rounded-2xl border border-[#1B7F3B]/25 bg-[#FAFAF7]">
              <DraggableMapPicker
                lat={coords.lat}
                lng={coords.lng}
                onChange={handleMapPinAdjust}
              />
              <button
                type="button"
                onClick={handleUseGps}
                disabled={locating}
                className="absolute right-3 bottom-3 z-[400] inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#1B7F3B] shadow-md"
              >
                <LocateFixed className={`h-3.5 w-3.5 ${locating ? 'animate-spin' : ''}`} />
                <span>Re-center</span>
              </button>
            </div>

            <div className="rounded-2xl border border-emerald-100 bg-[#E8F5EC]/60 p-3">
              <p className="text-[10px] font-extrabold tracking-wide text-[#1B7F3B] uppercase">
                {resolvingAddress ? 'Updating pinned address...' : 'Pinned Delivery Location'}
              </p>
              <p className="mt-1 text-xs font-bold text-[#143D22]">
                {detectedAddress || `GPS: ${coords.lat}, ${coords.lng}`}
              </p>
              <p className="mt-0.5 text-[10px] text-gray-500">
                Drag the map to place the green pin at your exact gate or building.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setStep('details')}
              className="min-h-[48px] w-full rounded-2xl bg-[#1B7F3B] px-5 py-3 text-sm font-extrabold text-white shadow-md shadow-[#1B7F3B]/20 active:scale-[0.99]"
            >
              Confirm Location &amp; Add Details →
            </button>
          </div>
        )}

        {/* STEP 2: Zepto-Style Add Address Details + Receiver Name & Phone */}
        {step === 'details' && (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {/* Compact Rounded Map Card + Locality Row with Change button */}
            {coords ? (
              <div className="space-y-3">
                <div className="relative h-44 overflow-hidden rounded-2xl border border-gray-200 bg-[#F3F5F3]">
                  <DraggableMapPicker
                    lat={coords.lat}
                    lng={coords.lng}
                    onChange={handleMapPinAdjust}
                  />
                  <button
                    type="button"
                    onClick={handleUseGps}
                    disabled={locating}
                    aria-label="Re-center GPS location"
                    className="absolute top-3 right-3 z-[400] flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white text-[#143D22] shadow-md active:scale-95"
                  >
                    <LocateFixed className={`h-4 w-4 ${locating ? 'animate-spin text-[#1B7F3B]' : ''}`} />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate font-heading text-sm font-extrabold text-[#143D22]">
                      <MapPin className="h-4 w-4 shrink-0 text-[#1B7F3B]" aria-hidden="true" />
                      <span className="truncate">
                        {street || 'Pinned Location'}
                      </span>
                    </p>
                    <p className="mt-0.5 truncate pl-5.5 text-xs text-gray-500">
                      {resolvingAddress
                        ? 'Updating pinned address...'
                        : detectedAddress || `${coords.lat}, ${coords.lng}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep('map')}
                    className="shrink-0 rounded-xl border border-[#1B7F3B] bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#1B7F3B] active:scale-95"
                  >
                    Change
                  </button>
                </div>

                <div className="border-t border-dashed border-gray-200" />
              </div>
            ) : (
              <button
                type="button"
                onClick={handleUseGps}
                disabled={locating}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#1B7F3B]/30 bg-[#E8F5EC]/70 px-4 py-2.5 text-xs font-bold text-[#1B7F3B]"
              >
                <LocateFixed className="h-4 w-4" aria-hidden="true" />
                <span>{locating ? 'Getting GPS...' : 'Use Current GPS Location'}</span>
              </button>
            )}

            <div className="space-y-2.5">
              <p className="text-xs font-extrabold text-[#143D22]">Add address</p>
              <input
                id="addr-house"
                type="text"
                value={house}
                onChange={(e) => {
                  setHouse(e.target.value);
                  setError('');
                }}
                placeholder="House No. & Floor *"
                aria-label="House No. and Floor"
                className="min-h-[46px] w-full rounded-xl border border-gray-200 bg-[#FAFAF7] px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#1B7F3B] focus:bg-white focus:outline-none"
              />
              <input
                id="addr-street"
                type="text"
                value={street}
                onChange={(e) => {
                  setStreet(e.target.value);
                  setError('');
                }}
                placeholder="Building, Block & Landmark (Optional)"
                aria-label="Building, Block and Landmark"
                className="min-h-[46px] w-full rounded-xl border border-gray-200 bg-[#FAFAF7] px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#1B7F3B] focus:bg-white focus:outline-none"
              />
            </div>

            {/* Receiver Details */}
            <div className="rounded-2xl border border-gray-200 bg-[#FAFAF7] p-3.5 space-y-2.5">
              <p className="text-[11px] font-extrabold tracking-wide text-gray-600 uppercase">
                Receiver Details (Optional)
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="relative">
                  <User
                    className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-gray-400"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={receiverName}
                    onChange={(e) => setReceiverName(e.target.value)}
                    placeholder="Receiver name"
                    aria-label="Receiver name"
                    className="min-h-[40px] w-full rounded-xl border border-gray-200 bg-white pr-3 pl-8 text-xs font-medium text-gray-900 focus:border-[#1B7F3B] focus:outline-none"
                  />
                </div>
                <div className="relative">
                  <Phone
                    className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-gray-400"
                    aria-hidden="true"
                  />
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={receiverPhone}
                    onChange={(e) => setReceiverPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="10-digit phone"
                    aria-label="Receiver phone"
                    className="min-h-[40px] w-full rounded-xl border border-gray-200 bg-white pr-3 pl-8 text-xs font-medium text-gray-900 focus:border-[#1B7F3B] focus:outline-none"
                  />
                </div>
              </div>
            </div>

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

            {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

            <button
              type="submit"
              className="min-h-[48px] w-full rounded-2xl bg-[#1B7F3B] px-5 py-3 text-sm font-bold text-white shadow-md shadow-[#1B7F3B]/20 transition active:scale-[0.99]"
            >
              Save Address
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
