import { Briefcase, Check, ChevronRight, Home, MapPin, Navigation, Pencil, Plus, Trash2, X } from 'lucide-react';
import { formatAddressText } from '../utils/profile';

/**
 * Blinkit/Zepto-style "Select Delivery Address" bottom sheet:
 * lets customers switch saved addresses in 1 tap, edit/delete, or add a new address.
 */
export default function AddressSelectorModal({
  addresses = [],
  activeAddressId = null,
  onSelectAddress,
  onAddNew,
  onEditAddress,
  onDeleteAddress,
  onClose,
}) {
  const getLabelIcon = (label) => {
    const lower = String(label || '').toLowerCase();
    if (lower.includes('work') || lower.includes('office')) {
      return <Briefcase className="h-3.5 w-3.5 text-[#1B7F3B]" aria-hidden="true" />;
    }
    if (lower.includes('home')) {
      return <Home className="h-3.5 w-3.5 text-[#1B7F3B]" aria-hidden="true" />;
    }
    return <MapPin className="h-3.5 w-3.5 text-[#1B7F3B]" aria-hidden="true" />;
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Select delivery address"
    >
      <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-[#FAFAF7] p-5 pb-8 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between gap-2 border-b border-gray-200 pb-3">
          <h2 className="font-heading text-base font-extrabold text-[#143D22]">
            Select Delivery Address
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close address selector"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* 1-Tap GPS / Add New Location Card */}
        <button
          type="button"
          onClick={() => {
            onClose();
            onAddNew();
          }}
          className="mt-4 flex w-full items-center justify-between gap-3 rounded-2xl border border-[#1B7F3B]/30 bg-[#E8F5EC] p-3.5 text-left transition active:scale-[0.99]"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1B7F3B] text-white">
              <Navigation className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-extrabold text-[#143D22]">
                Use Current Location / Pin on Map
              </p>
              <p className="text-[11px] font-semibold text-[#1B7F3B]">
                Auto-detect GPS for 15–30 min express delivery
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-[#1B7F3B]" aria-hidden="true" />
        </button>

        {/* Saved Addresses */}
        <div className="mt-4">
          <p className="mb-2 px-1 text-[11px] font-extrabold tracking-wider text-gray-500 uppercase">
            Saved Addresses ({addresses.length})
          </p>

          {addresses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-5 text-center text-xs text-gray-500">
              No saved addresses yet. Tap below to add your delivery address.
            </div>
          ) : (
            <div className="space-y-2.5">
              {addresses.map((addr) => {
                const isSelected = addr.id === activeAddressId;
                return (
                  <div
                    key={addr.id}
                    onClick={() => {
                      onSelectAddress(addr.id);
                      onClose();
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        onSelectAddress(addr.id);
                        onClose();
                      }
                    }}
                    className={`cursor-pointer rounded-2xl border p-3.5 transition active:scale-[0.99] ${
                      isSelected
                        ? 'border-[#1B7F3B] bg-[#F3FBF5] shadow-xs'
                        : 'border-gray-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#143D22]">
                        {getLabelIcon(addr.label)}
                        <span>{addr.label || 'Address'}</span>
                      </span>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#1B7F3B] px-2 py-0.5 text-[10px] font-extrabold text-white">
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Selected
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 text-xs leading-relaxed text-gray-600">
                      {formatAddressText(addr)}
                    </p>

                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onClose();
                          onEditAddress(addr);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-[#FAFAF7] px-2.5 py-1 text-[11px] font-bold text-gray-700"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteAddress(addr.id);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-100 bg-red-50/70 px-2.5 py-1 text-[11px] font-bold text-red-700"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            onAddNew();
          }}
          className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-2xl bg-[#1B7F3B] px-4 py-3 text-sm font-extrabold text-white shadow-md shadow-[#1B7F3B]/25 active:scale-[0.99]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add New Address</span>
        </button>
      </div>
    </div>
  );
}
