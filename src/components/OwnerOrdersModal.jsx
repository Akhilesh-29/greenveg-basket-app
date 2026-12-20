import { useCallback, useEffect, useState } from 'react';
import { Lock, MapPin, Phone, RefreshCw, ShieldCheck, X } from 'lucide-react';
import config from '../config';
import {
  fetchAllOrders,
  isSupabaseConfigured,
  ORDER_STATUS_BADGE,
  subscribeToOrders,
  updateOrderStatus,
} from '../utils/orders';

const OWNER_ACTIONS = [
  { status: 'confirmed', label: 'Confirm' },
  { status: 'packing', label: 'Packing' },
  { status: 'out_for_delivery', label: 'Out for Delivery' },
  { status: 'delivered', label: 'Delivered' },
  { status: 'cancelled', label: 'Cancel' },
];

/**
 * PIN-protected Store Owner Orders Dashboard for managing live in-app orders.
 */
export default function OwnerOrdersModal({ onClose }) {
  const [pin, setPin] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [pinError, setPinError] = useState('');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const supabaseEnabled = isSupabaseConfigured();

  const loadOrders = useCallback(async () => {
    if (!supabaseEnabled) return;
    setLoading(true);
    setFetchError('');
    try {
      const data = await fetchAllOrders();
      setOrders(data);
    } catch (err) {
      setFetchError(err?.message || 'Could not load orders. Check internet connection.');
    } finally {
      setLoading(false);
    }
  }, [supabaseEnabled]);

  useEffect(() => {
    if (!unlocked || !supabaseEnabled) return undefined;
    loadOrders();
    return subscribeToOrders(() => {
      loadOrders();
    });
  }, [unlocked, supabaseEnabled, loadOrders]);

  const handleUnlock = (e) => {
    e.preventDefault();
    const expectedPin = String(config.supabase?.ownerPin || '1234');
    if (pin.trim() === expectedPin) {
      setUnlocked(true);
      setPinError('');
    } else {
      setPinError('Incorrect Owner PIN.');
    }
  };

  const handleStatusChange = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    setFetchError('');
    try {
      await updateOrderStatus(orderId, nextStatus);
      setOrders((prev) =>
        prev.map((o) => (o.order_id === orderId ? { ...o, status: nextStatus } : o))
      );
    } catch (err) {
      setFetchError(err?.message || 'Could not update order status.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Store Owner Orders"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-[#FAFAF7] p-5 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-gray-200 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#1B7F3B]" aria-hidden="true" />
            <h3 className="font-heading text-lg font-extrabold text-[#143D22]">
              Owner Orders Dashboard
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close owner dashboard"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-gray-600 shadow-xs"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!supabaseEnabled ? (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
            <p className="font-bold">Supabase is not connected yet.</p>
            <p className="mt-1">
              Add your Supabase <code>url</code> and <code>anonKey</code> in{' '}
              <code>src/config.js</code> and run <code>supabase-schema.sql</code> to enable
              live in-app orders.
            </p>
          </div>
        ) : !unlocked ? (
          <form onSubmit={handleUnlock} className="mt-5 space-y-3 rounded-2xl bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#143D22]">
              <Lock className="h-4 w-4 text-[#1B7F3B]" aria-hidden="true" />
              <span>Enter Store Owner PIN</span>
            </div>
            <input
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setPinError('');
              }}
              placeholder="Enter PIN (default: 1234)"
              className="min-h-[44px] w-full rounded-xl border border-gray-200 bg-[#FAFAF7] px-3.5 py-2 text-sm focus:border-[#1B7F3B] focus:bg-white focus:outline-none"
            />
            {pinError && <p className="text-xs font-semibold text-red-600">{pinError}</p>}
            <button
              type="submit"
              className="min-h-[44px] w-full rounded-xl bg-[#1B7F3B] px-4 py-2 text-sm font-bold text-white"
            >
              Unlock Orders
            </button>
          </form>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-gray-500">
                {orders.length} recent order(s)
              </p>
              <button
                type="button"
                onClick={loadOrders}
                disabled={loading}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-bold text-[#1B7F3B]"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Refresh</span>
              </button>
            </div>

            {fetchError && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                {fetchError}
              </p>
            )}

            {loading && orders.length === 0 ? (
              <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-xs font-semibold text-gray-500">
                Loading orders...
              </div>
            ) : orders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-xs text-gray-500">
                No in-app orders yet.
              </div>
            ) : (
              orders.map((order) => {
                const badge = ORDER_STATUS_BADGE[order.status] || ORDER_STATUS_BADGE.pending;
                return (
                  <div
                    key={order.order_id}
                    className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-heading text-sm font-extrabold text-[#143D22]">
                          {order.order_id} · {config.currencySymbol}
                          {order.estimated_total}
                        </p>
                        <p className="text-xs font-semibold text-gray-700">
                          {order.customer_name} · {order.fulfillment_type}
                        </p>
                        <p className="text-[11px] text-gray-500">{order.preferred_slot}</p>
                      </div>

                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${badge.bg} ${badge.text}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    {order.address_text && (
                      <p className="mt-2 text-xs text-gray-600">{order.address_text}</p>
                    )}

                    <div className="mt-2 flex flex-wrap gap-2">
                      <a
                        href={`tel:${order.customer_phone}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#E8F5EC] px-2.5 py-1 text-xs font-bold text-[#1B7F3B]"
                      >
                        <Phone className="h-3 w-3" aria-hidden="true" />
                        <span>{order.customer_phone}</span>
                      </a>
                      {order.map_pin && (
                        <a
                          href={order.map_pin}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900"
                        >
                          <MapPin className="h-3 w-3" aria-hidden="true" />
                          <span>Open GPS Pin</span>
                        </a>
                      )}
                    </div>

                    <div className="mt-3 rounded-xl bg-[#FAFAF7] p-2.5 text-xs text-gray-700">
                      {(Array.isArray(order.items) ? order.items : []).map((item, idx) => (
                        <div key={`${item?.id || idx}-${idx}`} className="flex justify-between py-0.5">
                          <span>
                            {item?.name} ({item?.unit}) × {item?.quantity}
                          </span>
                          <span className="font-semibold">
                            {config.currencySymbol}
                            {(Number(item?.price) || 0) * (Number(item?.quantity) || 0)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {order.notes && (
                      <p className="mt-2 text-xs text-amber-800">
                        <strong>Note:</strong> {order.notes}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {OWNER_ACTIONS.map((act) => {
                        const isCurrent = order.status === act.status;
                        return (
                          <button
                            key={act.status}
                            type="button"
                            disabled={isCurrent || updatingId === order.order_id}
                            onClick={() => handleStatusChange(order.order_id, act.status)}
                            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                              isCurrent
                                ? 'bg-[#143D22] text-white'
                                : 'border border-gray-200 bg-white text-gray-700 hover:border-[#1B7F3B]'
                            }`}
                          >
                            {act.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
