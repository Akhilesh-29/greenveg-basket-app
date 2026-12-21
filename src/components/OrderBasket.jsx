import { useEffect, useState } from 'react';
import {
  ShoppingBasket,
  Plus,
  Minus,
  Trash2,
  MessageCircle,
  Truck,
  Store,
  Info,
  Copy,
  Check,
  CheckCircle2,
  RotateCcw,
  Loader2,
  Sparkles,
} from 'lucide-react';
import config from '../config';
import {
  buildWhatsAppUrl,
  formatBasketWhatsAppMessage,
  generateOrderId,
  getQuickOrderMessage,
} from '../utils/whatsapp';
import {
  createInAppOrder,
  fetchOrdersByIds,
  isSupabaseConfigured,
  ORDER_STATUS_STEPS,
  subscribeToOrders,
} from '../utils/orders';
import { formatAddressText } from '../utils/profile';
import { trackEvent } from '../utils/analytics';

const STORAGE_KEY = 'greenveg_customer_details';

const PICKUP_SLOTS = [
  'Within 1 hour (Express Pickup)',
  'Morning Pickup: 8:00 AM – 11:00 AM',
  'Afternoon Pickup: 12:00 PM – 4:00 PM',
  'Evening Pickup: 5:00 PM – 8:30 PM',
];

function loadSavedCustomer() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function OrderBasket({
  basket,
  onUpdateQty,
  onRemove,
  onClear,
  onBrowseProducts,
  profile,
  session,
  onOpenLogin,
  activeAddress,
  onSelectAddress,
  onOpenAddressModal,
  onOrderComplete,
  t,
}) {
  const saved = loadSavedCustomer();
  const [fulfillmentType, setFulfillmentType] = useState('delivery');
  const [customerName, setCustomerName] = useState(profile?.name || saved.name || '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || saved.phone || '');
  const [customerAddress, setCustomerAddress] = useState(
    formatAddressText(activeAddress) || saved.address || ''
  );
  const [mapPin, setMapPin] = useState(activeAddress?.mapPin || '');
  const [preferredSlot, setPreferredSlot] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});
  const [copied, setCopied] = useState(false);
  const [orderId, setOrderId] = useState(() => generateOrderId());
  const [orderSubmitted, setOrderSubmitted] = useState(false);
  const [submittedSummary, setSubmittedSummary] = useState(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [guestCheckoutConfirmed, setGuestCheckoutConfirmed] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [liveStatus, setLiveStatus] = useState('pending');
  const supabaseEnabled = isSupabaseConfigured();

  useEffect(() => {
    if (!orderSubmitted || !supabaseEnabled) return undefined;

    const syncStatus = () => {
      fetchOrdersByIds([orderId])
        .then((rows) => {
          if (rows?.[0]?.status) {
            setLiveStatus(rows[0].status);
          }
        })
        .catch(() => {});
    };

    const unsubscribe = subscribeToOrders((payload) => {
      if (payload.new?.order_id === orderId && payload.new?.status) {
        setLiveStatus(payload.new.status);
      }
    });

    const handleVisible = () => {
      if (document.visibilityState === 'visible') syncStatus();
    };
    document.addEventListener('visibilitychange', handleVisible);
    const intervalId = window.setInterval(handleVisible, 10000);

    return () => {
      unsubscribe();
      document.removeEventListener('visibilitychange', handleVisible);
      window.clearInterval(intervalId);
    };
  }, [orderSubmitted, supabaseEnabled, orderId]);

  useEffect(() => {
    if (profile?.name && !customerName) setCustomerName(profile.name);
    if (profile?.phone && !customerPhone) setCustomerPhone(profile.phone);
  }, [profile?.name, profile?.phone]);

  useEffect(() => {
    if (activeAddress) {
      setCustomerAddress(formatAddressText(activeAddress));
      setMapPin(activeAddress.mapPin || '');
      setErrors((prev) => ({ ...prev, address: undefined }));
    }
  }, [activeAddress]);

  const slotOptions =
    fulfillmentType === 'delivery' ? config.timings.deliverySlots : PICKUP_SLOTS;

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          name: customerName,
          phone: customerPhone,
          address: customerAddress,
        })
      );
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [customerName, customerPhone, customerAddress]);

  const subtotal = basket.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const qualifiesFreeDelivery = subtotal >= config.freeDeliveryThreshold;
  const deliveryFee =
    fulfillmentType === 'delivery' && basket.length > 0 && !qualifiesFreeDelivery
      ? config.deliveryCharge
      : 0;
  const estimatedTotal = subtotal + deliveryFee;
  const belowMinDelivery =
    fulfillmentType === 'delivery' && basket.length > 0 && subtotal < config.minimumOrder;

  const whatsappMessage = formatBasketWhatsAppMessage({
    orderId,
    items: basket,
    subtotal,
    deliveryFee,
    estimatedTotal,
    fulfillmentType,
    customerName,
    customerPhone,
    customerAddress,
    mapPin,
    preferredSlot,
    notes,
  });

  const validateFields = () => {
    const nextErrors = {};
    if (!customerName.trim()) {
      nextErrors.name = 'Please enter your name.';
    }
    const digitsOnly = customerPhone.replace(/\D/g, '');
    if (digitsOnly.length < 10) {
      nextErrors.phone = 'Please enter a valid 10-digit phone number.';
    }
    if (fulfillmentType === 'delivery' && !customerAddress.trim()) {
      nextErrors.address = 'Please enter your delivery address.';
    }
    if (!preferredSlot) {
      nextErrors.slot = 'Please select a preferred time slot.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handlePlaceInAppOrder = async () => {
    if (!session && supabaseEnabled && onOpenLogin && !guestCheckoutConfirmed) {
      setGuestCheckoutConfirmed(true);
      onOpenLogin();
      return;
    }

    if (fulfillmentType === 'delivery' && !customerAddress.trim() && onOpenAddressModal) {
      onOpenAddressModal();
      return;
    }

    if (!validateFields()) return;
    setPlacingOrder(true);
    setSubmitError('');

    const orderPayload = {
      orderId,
      customerId: session?.user?.id || null,
      createdAt: new Date().toISOString(),
      items: basket,
      subtotal,
      deliveryFee,
      estimatedTotal,
      fulfillmentType,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      addressText: customerAddress.trim(),
      mapPin,
      preferredSlot,
      notes: notes.trim(),
    };

    try {
      await createInAppOrder(orderPayload);
      setLiveStatus('pending');
      setSubmittedSummary({
        orderId,
        itemCount: basket.length,
        fulfillmentType,
        preferredSlot,
        estimatedTotal,
      });
      setOrderSubmitted(true);
      onOrderComplete?.(orderPayload);
      onClear();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      trackEvent('in_app_order_placed', {
        order_id: orderId,
        item_count: basket.length,
        estimated_total: estimatedTotal,
        fulfillment_type: fulfillmentType,
      });
    } catch {
      setSubmitError('Could not place order right now. Please check your internet or use WhatsApp below.');
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleSendWhatsApp = (e) => {
    if (!validateFields()) {
      e.preventDefault();
      return;
    }
    setOrderSubmitted(true);
    onOrderComplete?.({
      orderId,
      createdAt: new Date().toISOString(),
      items: basket,
      subtotal,
      deliveryFee,
      estimatedTotal,
      fulfillmentType,
      preferredSlot,
      status: 'pending',
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      addressText: customerAddress.trim(),
    });
    trackEvent('whatsapp_order_send', {
      order_id: orderId,
      item_count: basket.length,
      estimated_total: estimatedTotal,
      fulfillment_type: fulfillmentType,
    });
  };

  const handleStartNewOrder = () => {
    onClear();
    setOrderSubmitted(false);
    setSubmittedSummary(null);
    setOrderId(generateOrderId());
    setNotes('');
    setErrors({});
  };

  const handleCopyOrder = async () => {
    if (!validateFields()) return;
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setCopied(true);
      trackEvent('copy_order_summary', {
        item_count: basket.length,
        estimated_total: estimatedTotal,
      });
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="order-basket" className="bg-[#FAFAF7] py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="rounded-3xl border border-[#1B7F3B]/20 bg-white p-5 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#1B7F3B]">
                <ShoppingBasket className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-heading text-xl font-bold text-[#143D22] sm:text-2xl">
                  {t.basket.title}
                </h2>
                <p className="text-xs text-gray-500 sm:text-sm">
                  No online payment needed — pay via UPI or Cash on delivery/pickup
                </p>
              </div>
            </div>

            {basket.length > 0 && !orderSubmitted && (
              <button
                type="button"
                onClick={handleStartNewOrder}
                className="text-xs font-semibold text-gray-500 underline-offset-2 hover:text-red-600 hover:underline"
              >
                Clear basket
              </button>
            )}
          </div>

          {orderSubmitted ? (
            <div className="mx-auto max-w-xl py-8 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F5EC] text-[#1B7F3B]">
                <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
              </span>
              <p className="mt-4 text-xs font-bold tracking-wider text-[#1B7F3B] uppercase">
                Order Reference: {orderId}
              </p>
              <h3 className="mt-1 font-heading text-2xl font-bold text-[#143D22]">
                {supabaseEnabled ? 'Order Placed Successfully!' : 'Order Ready in WhatsApp!'}
              </h3>
              <p className="mt-2 text-sm text-[#4B5563]">
                {supabaseEnabled
                  ? 'Your order has been sent directly to our store. Pay via Cash or UPI on delivery/pickup.'
                  : 'Please tap Send inside WhatsApp to confirm your order. Our team will check fresh stock and reply shortly.'}
              </p>

              {supabaseEnabled && (
                <div className="mt-5 rounded-2xl border border-[#1B7F3B]/20 bg-[#E8F5EC]/40 p-4 text-left">
                  <p className="mb-3 text-xs font-extrabold tracking-wide text-[#143D22] uppercase">
                    Live Order Status
                  </p>
                  <div className="space-y-2.5">
                    {ORDER_STATUS_STEPS.map((step, idx) => {
                      const currentIdx = ORDER_STATUS_STEPS.findIndex(
                        (s) => s.key === liveStatus
                      );
                      const isDone = currentIdx >= idx;
                      const isCurrent = step.key === liveStatus;
                      return (
                        <div key={step.key} className="flex items-center gap-3">
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                              isDone
                                ? 'bg-[#1B7F3B] text-white'
                                : 'border border-gray-300 bg-white text-gray-400'
                            }`}
                          >
                            {isDone ? '✓' : idx + 1}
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

              <div className="mt-5 rounded-2xl border border-[#1B7F3B]/15 bg-[#FAFAF7] p-4 text-left text-xs text-gray-700 sm:text-sm">
                <div className="flex justify-between py-1">
                  <span className="text-gray-500">Order ID</span>
                  <span className="font-bold text-[#143D22]">
                    {submittedSummary?.orderId || orderId}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-gray-500">Items</span>
                  <span className="font-semibold">
                    {submittedSummary?.itemCount ?? basket.length} item(s)
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-gray-500">Order Type</span>
                  <span className="font-semibold">
                    {(submittedSummary?.fulfillmentType || fulfillmentType) === 'delivery'
                      ? 'Home Delivery'
                      : 'Store Pickup'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-gray-500">Preferred Slot</span>
                  <span className="font-semibold">
                    {submittedSummary?.preferredSlot || preferredSlot}
                  </span>
                </div>
                <div className="flex justify-between border-t border-gray-200 pt-2 mt-1 font-heading font-extrabold text-[#143D22]">
                  <span>Estimated Total</span>
                  <span>
                    {config.currencySymbol}
                    {submittedSummary?.estimatedTotal ?? estimatedTotal}
                  </span>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                <a
                  href={buildWhatsAppUrl(whatsappMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#1B7F3B] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#14632D]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Re-open WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopyOrder}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#1B7F3B]/30 bg-white px-5 py-2.5 text-sm font-semibold text-[#1B7F3B] transition hover:bg-[#E8F5EC]/60"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>Copy Order</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleStartNewOrder}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-gray-200 bg-[#FAFAF7] px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Start New Order</span>
                </button>
              </div>

              {!supabaseEnabled && (
                <button
                  type="button"
                  onClick={() => setOrderSubmitted(false)}
                  className="mt-4 text-xs font-semibold text-gray-500 underline-offset-2 hover:text-[#1B7F3B] hover:underline"
                >
                  &larr; Edit items or delivery details
                </button>
              )}
            </div>
          ) : basket.length === 0 ? (
            <div className="py-10 text-center">
              <p className="font-heading text-lg font-bold text-[#143D22]">
                {t.basket.emptyTitle}
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                {t.basket.emptyDesc}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {onBrowseProducts ? (
                  <button
                    type="button"
                    onClick={onBrowseProducts}
                    className="inline-flex min-h-[44px] items-center rounded-xl border border-[#1B7F3B]/30 bg-[#E8F5EC] px-5 py-2.5 text-sm font-semibold text-[#1B7F3B] hover:bg-[#1B7F3B]/15"
                  >
                    Browse Products
                  </button>
                ) : (
                  <a
                    href="#products"
                    className="inline-flex min-h-[44px] items-center rounded-xl border border-[#1B7F3B]/30 bg-[#E8F5EC] px-5 py-2.5 text-sm font-semibold text-[#1B7F3B] hover:bg-[#1B7F3B]/15"
                  >
                    Browse Products
                  </a>
                )}
                <a
                  href={buildWhatsAppUrl(getQuickOrderMessage())}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('whatsapp_click', { location: 'empty_basket' })}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1B7F3B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14632D]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Chat on WhatsApp</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="mt-6 grid gap-8 lg:grid-cols-12">
              {/* Items List */}
              <div className="space-y-3 lg:col-span-7">
                {basket.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-[#FAFAF7] p-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-14 w-14 rounded-xl bg-white object-cover"
                        loading="lazy"
                      />
                      <div>
                        <h3 className="font-heading text-sm font-bold text-[#143D22] sm:text-base">
                          {item.name}
                        </h3>
                        <p className="text-xs text-gray-500">
                          {config.currencySymbol}
                          {item.price} / {item.unit}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="inline-flex items-center rounded-xl border border-[#1B7F3B]/30 bg-white">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, item.quantity - 1)}
                          aria-label={`Decrease ${item.name}`}
                          className="flex h-9 w-8 items-center justify-center text-[#1B7F3B] hover:bg-[#E8F5EC]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[26px] text-center text-xs font-bold text-[#143D22]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                          aria-label={`Increase ${item.name}`}
                          className="flex h-9 w-8 items-center justify-center text-[#1B7F3B] hover:bg-[#E8F5EC]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="min-w-[56px] text-right font-heading text-sm font-bold text-[#143D22]">
                        {config.currencySymbol}
                        {item.price * item.quantity}
                      </span>

                      <button
                        type="button"
                        onClick={() => onRemove(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}

                {/* Free delivery progress / minimum order notice */}
                {fulfillmentType === 'delivery' && (
                  <div className="rounded-2xl border border-[#1B7F3B]/15 bg-[#E8F5EC]/60 p-3.5 text-xs text-[#143D22] sm:text-sm">
                    {belowMinDelivery ? (
                      <p className="flex items-center gap-2 font-medium text-[#B45309]">
                        <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                        Minimum order for home delivery is {config.currencySymbol}
                        {config.minimumOrder} (add {config.currencySymbol}
                        {config.minimumOrder - subtotal} more, or choose Store Pickup).
                      </p>
                    ) : qualifiesFreeDelivery ? (
                      <p className="font-semibold text-[#1B7F3B]">
                        You unlocked FREE home delivery!
                      </p>
                    ) : (
                      <p>
                        Add {config.currencySymbol}
                        {config.freeDeliveryThreshold - subtotal} more for{' '}
                        <span className="font-semibold">FREE delivery</span> (otherwise{' '}
                        {config.currencySymbol}
                        {config.deliveryCharge}).
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Customer Details & Send WhatsApp */}
              <div className="rounded-2xl border border-gray-200 bg-[#FAFAF7] p-5 lg:col-span-5">
                <h3 className="font-heading text-base font-bold text-[#143D22]">
                  Delivery or Pickup Details
                </h3>

                {!session && supabaseEnabled && onOpenLogin && (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#1B7F3B]/25 bg-[#E8F5EC]/60 px-3 py-2.5 text-xs">
                    <span className="font-medium text-[#143D22]">
                      Sign up / Login with mobile OTP to save addresses
                    </span>
                    <button
                      type="button"
                      onClick={onOpenLogin}
                      className="shrink-0 rounded-lg bg-[#1B7F3B] px-3 py-1.5 text-[11px] font-bold text-white"
                    >
                      Login
                    </button>
                  </div>
                )}

                {/* Delivery vs Store Pickup */}
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setFulfillmentType('delivery');
                      setPreferredSlot('');
                      setErrors((prev) => ({ ...prev, address: undefined, slot: undefined }));
                    }}
                    className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                      fulfillmentType === 'delivery'
                        ? 'border-[#1B7F3B] bg-[#1B7F3B] text-white'
                        : 'border-gray-200 bg-white text-gray-700 hover:border-[#1B7F3B]/40'
                    }`}
                  >
                    <Truck className="h-4 w-4" aria-hidden="true" />
                    <span>{t.basket.homeDelivery}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFulfillmentType('pickup');
                      setPreferredSlot('');
                      setErrors((prev) => ({ ...prev, address: undefined, slot: undefined }));
                    }}
                    className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                      fulfillmentType === 'pickup'
                        ? 'border-[#1B7F3B] bg-[#1B7F3B] text-white'
                        : 'border-gray-200 bg-white text-gray-700 hover:border-[#1B7F3B]/40'
                    }`}
                  >
                    <Store className="h-4 w-4" aria-hidden="true" />
                    <span>{t.basket.storePickup}</span>
                  </button>
                </div>

                {/* Fields */}
                <div className="mt-4 space-y-3">
                  <div>
                    <label
                      htmlFor="customer-name"
                      className="block text-xs font-semibold text-gray-700"
                    >
                      Your Name <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="customer-name"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      placeholder="e.g. Priya Sharma"
                      className={`mt-1 min-h-[42px] w-full rounded-xl border bg-white px-3.5 py-2 text-sm focus:outline-none ${
                        errors.name
                          ? 'border-red-500 focus:border-red-500'
                          : 'border-gray-200 focus:border-[#1B7F3B]'
                      }`}
                    />
                    {errors.name && (
                      <p className="mt-1 text-xs font-medium text-red-600">{errors.name}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="customer-phone"
                      className="block text-xs font-semibold text-gray-700"
                    >
                      Contact / Phone Number <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="customer-phone"
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => {
                        setCustomerPhone(e.target.value);
                        if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                      }}
                      placeholder="e.g. 9876543210"
                      className={`mt-1 min-h-[42px] w-full rounded-xl border bg-white px-3.5 py-2 text-sm focus:outline-none ${
                        errors.phone
                          ? 'border-red-500 focus:border-red-500'
                          : 'border-gray-200 focus:border-[#1B7F3B]'
                      }`}
                    />
                    {errors.phone && (
                      <p className="mt-1 text-xs font-medium text-red-600">{errors.phone}</p>
                    )}
                  </div>

                  {fulfillmentType === 'delivery' ? (
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="customer-address"
                          className="block text-xs font-semibold text-gray-700"
                        >
                          Delivery Address &amp; Landmark <span className="text-red-600">*</span>
                        </label>
                        {onOpenAddressModal && (
                          <button
                            type="button"
                            onClick={onOpenAddressModal}
                            className="text-[11px] font-bold text-[#1B7F3B] hover:underline"
                          >
                            + Add New
                          </button>
                        )}
                      </div>

                      {profile?.addresses?.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {profile.addresses.map((addr) => {
                            const selected = activeAddress?.id === addr.id;
                            return (
                              <button
                                key={addr.id}
                                type="button"
                                onClick={() => onSelectAddress?.(addr.id)}
                                className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                                  selected
                                    ? 'bg-[#1B7F3B] text-white'
                                    : 'border border-gray-200 bg-white text-gray-700'
                                }`}
                              >
                                {addr.label}
                                {addr.mapPin ? ' 📍' : ''}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <textarea
                        id="customer-address"
                        rows={2}
                        required
                        value={customerAddress}
                        onChange={(e) => {
                          setCustomerAddress(e.target.value);
                          if (errors.address)
                            setErrors((prev) => ({ ...prev, address: undefined }));
                        }}
                        placeholder="Flat / House No., Street, Area"
                        className={`mt-1 w-full rounded-xl border bg-white px-3.5 py-2 text-sm focus:outline-none ${
                          errors.address
                            ? 'border-red-500 focus:border-red-500'
                            : 'border-gray-200 focus:border-[#1B7F3B]'
                        }`}
                      />
                      {errors.address && (
                        <p className="mt-1 text-xs font-medium text-red-600">{errors.address}</p>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[#1B7F3B]/15 bg-white p-3 text-xs text-gray-600">
                      <span className="font-semibold text-[#143D22]">Pickup from: </span>
                      {config.address.full}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="preferred-slot"
                      className="block text-xs font-semibold text-gray-700"
                    >
                      Preferred Slot <span className="text-red-600">*</span>
                    </label>
                    <select
                      id="preferred-slot"
                      required
                      value={preferredSlot}
                      onChange={(e) => {
                        setPreferredSlot(e.target.value);
                        if (errors.slot) setErrors((prev) => ({ ...prev, slot: undefined }));
                      }}
                      className={`mt-1 min-h-[42px] w-full rounded-xl border bg-white px-3 py-2 text-sm focus:outline-none ${
                        errors.slot
                          ? 'border-red-500 focus:border-red-500'
                          : 'border-gray-200 focus:border-[#1B7F3B]'
                      }`}
                    >
                      <option value="">Select a time slot...</option>
                      {slotOptions.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                    {errors.slot && (
                      <p className="mt-1 text-xs font-medium text-red-600">{errors.slot}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="order-notes"
                      className="block text-xs font-semibold text-gray-700"
                    >
                      Notes (optional)
                    </label>
                    <input
                      id="order-notes"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Raw bananas preferred, call at gate"
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm focus:border-[#1B7F3B] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Totals */}
                <div className="mt-5 space-y-1.5 border-t border-gray-200 pt-4 text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>Items Subtotal</span>
                    <span>
                      {config.currencySymbol}
                      {subtotal}
                    </span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>
                      {fulfillmentType === 'delivery' ? 'Delivery Charge' : 'Store Pickup'}
                    </span>
                    <span>
                      {deliveryFee === 0 ? 'FREE' : `${config.currencySymbol}${deliveryFee}`}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 font-heading text-base font-extrabold text-[#143D22]">
                    <span>{t.basket.estimatedTotal}</span>
                    <span>
                      {config.currencySymbol}
                      {estimatedTotal}
                    </span>
                  </div>
                </div>

                {submitError && (
                  <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                    {submitError}
                  </p>
                )}

                {supabaseEnabled ? (
                  <>
                    <button
                      type="button"
                      onClick={handlePlaceInAppOrder}
                      disabled={placingOrder}
                      className="mt-5 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1B7F3B] px-5 py-3.5 text-base font-semibold text-white shadow-md shadow-[#1B7F3B]/20 transition hover:bg-[#14632D] disabled:opacity-60"
                    >
                      {placingOrder ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                          <span>Placing Order...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-5 w-5" aria-hidden="true" />
                          <span>Place Order (Pay on Delivery)</span>
                        </>
                      )}
                    </button>

                    <a
                      href={buildWhatsAppUrl(whatsappMessage)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={handleSendWhatsApp}
                      className="mt-2.5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl border border-[#1B7F3B]/25 bg-white px-4 py-2 text-xs font-semibold text-[#1B7F3B] transition hover:bg-[#E8F5EC]/60"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>Or send via WhatsApp</span>
                    </a>
                  </>
                ) : (
                  <a
                    href={buildWhatsAppUrl(whatsappMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleSendWhatsApp}
                    className="mt-5 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1B7F3B] px-5 py-3.5 text-base font-semibold text-white shadow-md shadow-[#1B7F3B]/20 transition hover:bg-[#14632D]"
                  >
                    <MessageCircle className="h-5 w-5" aria-hidden="true" />
                    <span>{t.basket.sendOrder}</span>
                  </a>
                )}

                {/* Desktop / Alternate Fallback: Copy Order Summary */}
                <button
                  type="button"
                  onClick={handleCopyOrder}
                  className="mt-2.5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-[#1B7F3B]/30 bg-white px-4 py-2.5 text-sm font-semibold text-[#1B7F3B] transition hover:border-[#1B7F3B] hover:bg-[#E8F5EC]/60"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>Copied! Paste in WhatsApp or SMS</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>Copy Order Summary</span>
                    </>
                  )}
                </button>

                <p className="mt-2.5 text-center text-[11px] leading-relaxed text-gray-500">
                  On desktop? Opens WhatsApp Web — or copy your order summary to send from your phone.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
