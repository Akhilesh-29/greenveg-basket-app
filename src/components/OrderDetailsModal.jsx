import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Package,
  RotateCcw,
  ShieldAlert,
  Store,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import config from '../config';
import {
  isSupabaseConfigured,
  ORDER_STATUS_BADGE,
  ORDER_STATUS_STEPS,
  PAYMENT_STATUS_BADGE,
  PICKUP_STATUS_STEPS,
} from '../utils/orders';
import { createSupportTicket } from '../utils/support';
import LiveRiderMap from './LiveRiderMap';

const ISSUE_TYPES = [
  'Damaged / Spoiled Item',
  'Missing Item',
  'Wrong Item Delivered',
  'Delivery Delay',
];

/**
 * Informative, user-friendly order receipt & live status tracker modal.
 */
export default function OrderDetailsModal({
  order,
  liveStatus,
  customerId = null,
  onReorder,
  onCancelOrder,
  onClose,
}) {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [showIssueForm, setShowIssueForm] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState(ISSUE_TYPES[0]);
  const [issueNote, setIssueNote] = useState('');
  const [submittingIssue, setSubmittingIssue] = useState(false);
  const [issueTicketCode, setIssueTicketCode] = useState('');
  const issueFormRef = useRef(null);

  if (!order) return null;

  const status = liveStatus || order.status || 'pending';
  const badge = ORDER_STATUS_BADGE[status] || ORDER_STATUS_BADGE.pending;
  const isActive = ['pending', 'confirmed', 'packing', 'out_for_delivery'].includes(status);
  const canCancel = status === 'pending' && isSupabaseConfigured() && Boolean(onCancelOrder);
  const statusSteps =
    order.fulfillmentType === 'pickup' ? PICKUP_STATUS_STEPS : ORDER_STATUS_STEPS;
  const currentStepIdx = statusSteps.findIndex((s) => s.key === status);

  const handleConfirmCancel = async () => {
    setCancelling(true);
    setCancelError('');
    try {
      await onCancelOrder(order.orderId);
      setConfirmCancel(false);
    } catch {
      setCancelError('Could not cancel right now. Please try again.');
    } finally {
      setCancelling(false);
    }
  };

  const items = Array.isArray(order.items) ? order.items : [];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Order ${order.orderId} details`}
    >
      <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[#FAFAF7] p-5 pb-12 shadow-2xl sm:rounded-3xl sm:pb-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 border-b border-gray-200 pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-heading text-lg font-extrabold text-[#143D22]">
                {order.orderId}
              </h3>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${badge.bg} ${badge.text}`}
              >
                {badge.label}
              </span>
              {(() => {
                const pBadge =
                  PAYMENT_STATUS_BADGE[order.paymentStatus || 'pending'] ||
                  PAYMENT_STATUS_BADGE.pending;
                return (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${pBadge.bg} ${pBadge.text}`}
                  >
                    {pBadge.label}
                  </span>
                );
              })()}
            </div>
            <p className="mt-0.5 text-xs text-gray-500">
              {new Date(order.createdAt).toLocaleString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-gray-600 shadow-xs"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Rider Map & 4-Digit Delivery PIN */}
        {status === 'out_for_delivery' && order.fulfillmentType === 'delivery' && (
          <LiveRiderMap orderId={order.orderId} mapPin={order.mapPin} />
        )}

        {/* Counter Pickup Pass (for active Store Pickup orders) */}
        {isActive && order.fulfillmentType === 'pickup' && (
          <div className="mt-4 rounded-2xl bg-gradient-to-r from-[#0D3B20] to-[#1B7F3B] p-4 text-center text-white shadow-sm">
            <p className="text-[10px] font-extrabold tracking-widest text-white/80 uppercase">
              Counter Pickup Pass
            </p>
            <p className="mt-1 font-heading text-lg font-extrabold tracking-wider text-[#FDE68A]">
              {order.orderId}
            </p>
            <p className="mt-0.5 text-[11px] text-white/90">
              Show this code at the pickup counter
            </p>
          </div>
        )}

        {/* Live Status Stepper (for active orders) */}
        {isActive && (
          <div className="mt-4 rounded-2xl border border-[#1B7F3B]/20 bg-white p-4 shadow-xs">
            <p className="mb-3 text-xs font-extrabold tracking-wide text-[#143D22] uppercase">
              {order.fulfillmentType === 'pickup' ? 'Live Pickup Progress' : 'Live Order Progress'}
            </p>
            <div className="space-y-2.5">
              {statusSteps.map((step, idx) => {
                const isDone = currentStepIdx >= idx;
                const isCurrent = step.key === status;
                return (
                  <div key={step.key} className="flex items-center gap-3">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        isDone
                          ? 'bg-[#1B7F3B] text-white'
                          : 'border border-gray-300 bg-[#FAFAF7] text-gray-400'
                      }`}
                    >
                      {isDone ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs font-bold ${
                          isCurrent ? 'text-[#1B7F3B]' : isDone ? 'text-[#143D22]' : 'text-gray-400'
                        }`}
                      >
                        {step.label}
                      </p>
                      {isCurrent && (
                        <p className="text-[11px] text-gray-600">{step.desc}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Itemized Receipt */}
        <div className="mt-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-2.5">
            <Package className="h-4 w-4 text-[#1B7F3B]" aria-hidden="true" />
            <h4 className="font-heading text-sm font-extrabold text-[#143D22]">
              Items Ordered ({items.length})
            </h4>
          </div>

          <div className="mt-2.5 divide-y divide-gray-100">
            {items.map((item, idx) => {
              const qty = Number(item.quantity) || 1;
              const price = Number(item.price) || 0;
              return (
                <div
                  key={`${item.id || idx}-${idx}`}
                  className="flex items-center justify-between gap-3 py-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-[#143D22]">{item.name}</p>
                    <p className="text-[11px] text-gray-500">
                      {item.unit} · {config.currencySymbol}
                      {price} × {qty}
                    </p>
                  </div>
                  <span className="shrink-0 font-bold text-[#143D22]">
                    {config.currencySymbol}
                    {price * qty}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-3 space-y-1 border-t border-gray-200 pt-3 text-xs">
            <div className="flex justify-between text-gray-600">
              <span>Items Subtotal</span>
              <span>
                {config.currencySymbol}
                {order.subtotal}
              </span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>
                {order.fulfillmentType === 'delivery' ? 'Delivery Charge' : 'Store Pickup'}
              </span>
              <span>
                {order.deliveryFee === 0
                  ? 'FREE'
                  : `${config.currencySymbol}${order.deliveryFee}`}
              </span>
            </div>
            <div className="flex justify-between pt-1 font-heading text-sm font-extrabold text-[#143D22]">
              <span>
                {order.paymentStatus === 'paid'
                  ? 'Total Paid Online'
                  : order.fulfillmentType === 'pickup'
                  ? 'Total (Pay at Pickup)'
                  : 'Total (Pay on Delivery)'}
              </span>
              <span>
                {config.currencySymbol}
                {order.estimatedTotal}
              </span>
            </div>
          </div>
        </div>

        {/* Delivery / Pickup Details */}
        <div className="mt-4 space-y-2 rounded-2xl border border-gray-200 bg-white p-4 text-xs text-gray-700 shadow-xs">
          <p className="flex items-center gap-2 font-semibold text-[#143D22]">
            {order.fulfillmentType === 'delivery' ? (
              <Truck className="h-4 w-4 text-[#1B7F3B]" aria-hidden="true" />
            ) : (
              <Store className="h-4 w-4 text-[#1B7F3B]" aria-hidden="true" />
            )}
            <span>
              {order.fulfillmentType === 'delivery' ? 'Home Delivery' : 'Store Pickup'}
            </span>
          </p>

          {order.preferredSlot && (
            <p className="flex items-center gap-2 text-gray-600">
              <Clock className="h-4 w-4 shrink-0 text-[#1B7F3B]" aria-hidden="true" />
              <span>{order.preferredSlot}</span>
            </p>
          )}

          {order.addressText && (
            <p className="flex items-start gap-2 text-gray-600">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#1B7F3B]" aria-hidden="true" />
              <span>{order.addressText}</span>
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="mt-4 space-y-2.5">
          {cancelError && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              {cancelError}
            </p>
          )}

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                onReorder(items);
                onClose();
              }}
              className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#1B7F3B] px-4 py-2.5 text-sm font-bold text-white shadow-sm active:scale-[0.99]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reorder Items</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowIssueForm((prev) => {
                  const next = !prev;
                  if (next) {
                    setTimeout(() => {
                      issueFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }, 80);
                  }
                  return next;
                });
              }}
              className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border border-[#1B7F3B]/30 bg-white px-4 py-2.5 text-xs font-bold text-[#1B7F3B]"
            >
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              <span>Replacement / Help</span>
            </button>
          </div>

          {order.fulfillmentType === 'pickup' && (
            <a
              href={config.googleMapsLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-2xl border border-[#1B7F3B]/25 bg-[#E8F5EC]/60 px-4 py-2 text-xs font-bold text-[#1B7F3B]"
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
              <span>Directions to Store</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}

          {showIssueForm && (
            <div ref={issueFormRef} className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs">
              {issueTicketCode ? (
                <p className="font-bold text-[#1B7F3B]">
                  ✓ Request {issueTicketCode} logged for {order.orderId} ({selectedIssue}). You can track it under Account → Contact Us / Support.
                </p>
              ) : (
                <div className="space-y-2.5">
                  <p className="font-extrabold text-[#143D22]">
                    Report Issue / Request Replacement
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {ISSUE_TYPES.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setSelectedIssue(type)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                          selectedIssue === type
                            ? 'bg-[#1B7F3B] text-white'
                            : 'border border-amber-200 bg-white text-gray-700'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={2}
                    value={issueNote}
                    onChange={(e) => setIssueNote(e.target.value)}
                    placeholder="Optional: mention item name or details..."
                    className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs focus:border-[#1B7F3B] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={submittingIssue}
                    onClick={async () => {
                      setSubmittingIssue(true);
                      try {
                        const created = await createSupportTicket({
                          customerId,
                          customerName: order.customerName || '',
                          customerPhone: order.customerPhone || '',
                          orderId: order.orderId,
                          category: selectedIssue,
                          message: issueNote.trim() || `${selectedIssue} for order ${order.orderId}`,
                        });
                        setIssueTicketCode(created?.ticket_code || 'TKT');
                      } finally {
                        setSubmittingIssue(false);
                      }
                    }}
                    className="w-full rounded-xl bg-[#1B7F3B] py-2 text-xs font-extrabold text-white active:scale-95 disabled:opacity-60"
                  >
                    {submittingIssue ? 'Submitting...' : 'Submit Request'}
                  </button>
                </div>
              )}
            </div>
          )}

          {canCancel && (
            !confirmCancel ? (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-2xl border border-red-200 bg-white px-4 py-2 text-xs font-bold text-red-600 transition hover:bg-red-50"
              >
                <XCircle className="h-4 w-4" aria-hidden="true" />
                <span>Cancel Order</span>
              </button>
            ) : (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-red-200 bg-red-50 p-3">
                <span className="text-xs font-bold text-red-800">Cancel this order?</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmCancel(false)}
                    disabled={cancelling}
                    className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-gray-700"
                  >
                    Keep
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmCancel}
                    disabled={cancelling}
                    className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-60"
                  >
                    {cancelling && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
                    <span>Yes, Cancel</span>
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
