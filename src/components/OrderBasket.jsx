import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  Info,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Receipt,
  RotateCcw,
  ShoppingBasket,
  Sparkles,
  Store,
  Trash2,
  Truck,
  Wallet,
  Zap,
} from 'lucide-react';
import config from '../config';
import {
  createInAppOrder,
  isSupabaseConfigured,
  ORDER_STATUS_STEPS,
  PICKUP_STATUS_STEPS,
  subscribeToOrders,
} from '../utils/orders';
import { isOnlinePaymentConfigured, startRazorpayCheckout } from '../utils/payments';
import { formatAddressText } from '../utils/profile';
import { trackEvent } from '../utils/analytics';
import { generateOrderId } from '../utils/whatsapp';

const STORAGE_KEY = 'greenveg_customer_details';

const PICKUP_SLOTS = [
  'Within 1 hour (Express Pickup)',
  'Morning: 8:00 AM – 11:00 AM',
  'Afternoon: 12:00 PM – 4:00 PM',
  'Evening: 5:00 PM – 8:30 PM',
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
  const [preferredSlot, setPreferredSlot] = useState('Express (15–30 mins)');
  const [scheduleLater, setScheduleLater] = useState(false);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});
  const [orderId, setOrderId] = useState(() => generateOrderId());
  const [orderSubmitted, setOrderSubmitted] = useState(false);
  const [submittedSummary, setSubmittedSummary] = useState(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [liveStatus, setLiveStatus] = useState('pending');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [pickupMode, setPickupMode] = useState('Self Pickup');
  const supabaseEnabled = isSupabaseConfigured();
  const onlinePayReady = isOnlinePaymentConfigured();

  useEffect(() => {
    if (!orderSubmitted || !supabaseEnabled) return undefined;
    return subscribeToOrders((payload) => {
      if (payload.new?.order_id === orderId && payload.new?.status) {
        setLiveStatus(payload.new.status);
      }
    });
  }, [orderSubmitted, supabaseEnabled, orderId]);

  const [prevProfileSync, setPrevProfileSync] = useState({
    name: profile?.name,
    phone: profile?.phone,
  });
  const [prevActiveAddress, setPrevActiveAddress] = useState(activeAddress);

  if (
    profile?.name !== prevProfileSync.name ||
    profile?.phone !== prevProfileSync.phone
  ) {
    setPrevProfileSync({ name: profile?.name, phone: profile?.phone });
    if (profile?.name && !customerName) setCustomerName(profile.name);
    if (profile?.phone && !customerPhone) setCustomerPhone(profile.phone);
  }

  if (activeAddress !== prevActiveAddress) {
    setPrevActiveAddress(activeAddress);
    if (activeAddress) {
      setCustomerAddress(formatAddressText(activeAddress));
      setMapPin(activeAddress.mapPin || '');
      if (activeAddress.receiverName) setCustomerName(activeAddress.receiverName);
      if (activeAddress.receiverPhone) setCustomerPhone(activeAddress.receiverPhone);
      setErrors((prev) => ({ ...prev, address: undefined }));
    }
  }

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
  const deliveryProgress = Math.min(
    100,
    Math.round((subtotal / config.freeDeliveryThreshold) * 100)
  );
  const deliveryFee =
    fulfillmentType === 'delivery' && basket.length > 0 && !qualifiesFreeDelivery
      ? config.deliveryCharge
      : 0;
  const estimatedTotal = subtotal + deliveryFee;
  const belowMinDelivery =
    fulfillmentType === 'delivery' && basket.length > 0 && subtotal < config.minimumOrder;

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
    const firstError = Object.values(nextErrors)[0];
    if (firstError) {
      setSubmitError(firstError);
      return false;
    }
    return true;
  };

  const handlePlaceInAppOrder = async () => {
    if (!session && supabaseEnabled && onOpenLogin) {
      onOpenLogin(true);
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
      notes:
        fulfillmentType === 'pickup'
          ? `[Pickup: ${pickupMode}] ${notes.trim()}`.trim()
          : notes.trim(),
    };

    try {
      let finalPaymentStatus = 'pending';
      if (paymentMethod === 'online') {
        await startRazorpayCheckout(orderPayload);
        finalPaymentStatus = 'paid';
      } else {
        await createInAppOrder({
          ...orderPayload,
          paymentMethod: 'cod',
          paymentStatus: 'pending',
        });
      }

      setLiveStatus('pending');
      setSubmittedSummary({
        orderId,
        itemCount: basket.length,
        fulfillmentType,
        preferredSlot,
        estimatedTotal,
        paymentMethod,
        paymentStatus: finalPaymentStatus,
      });
      setOrderSubmitted(true);
      onOrderComplete?.({
        ...orderPayload,
        status: 'pending',
        paymentMethod,
        paymentStatus: finalPaymentStatus,
      });
      onClear();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      trackEvent('in_app_order_placed', {
        order_id: orderId,
        item_count: basket.length,
        estimated_total: estimatedTotal,
        fulfillment_type: fulfillmentType,
        payment_method: paymentMethod,
      });
    } catch (err) {
      setSubmitError(
        err?.message || 'Could not place order right now. Please check your internet connection and try again.'
      );
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleStartNewOrder = () => {
    onClear();
    setOrderSubmitted(false);
    setSubmittedSummary(null);
    setOrderId(generateOrderId());
    setNotes('');
    setErrors({});
  };

  if (orderSubmitted) {
    const isPickupOrder = (submittedSummary?.fulfillmentType || fulfillmentType) === 'pickup';
    const steps = isPickupOrder ? PICKUP_STATUS_STEPS : ORDER_STATUS_STEPS;
    return (
      <section id="order-basket" className="mx-auto max-w-4xl px-3 pt-4 pb-28">
        <div className="rounded-3xl border border-gray-100 bg-white p-6 text-center shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
          {isPickupOrder ? (
            <div className="rounded-2xl bg-gradient-to-br from-[#0D3B20] to-[#1B7F3B] p-5 text-white shadow-md">
              <p className="text-[10px] font-extrabold tracking-widest text-white/80 uppercase">
                Counter Pickup Pass
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold tracking-wider text-[#FDE68A]">
                {submittedSummary?.orderId || orderId}
              </p>
              <p className="mt-1 text-xs text-white/90">
                Show this code at the store counter · {submittedSummary?.preferredSlot || preferredSlot}
              </p>
            </div>
          ) : (
            <>
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F5EC] text-[#1B7F3B]">
                <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
              </span>
              <p className="mt-3 text-xs font-extrabold tracking-wider text-[#1B7F3B] uppercase">
                Order Reference: {submittedSummary?.orderId || orderId}
              </p>
              <h2 className="mt-1 font-heading text-xl font-extrabold text-[#143D22]">
                Order Placed Successfully!
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-gray-600">
                Your order has been sent directly to our store.
              </p>
            </>
          )}

          {supabaseEnabled && (
            <div className="mt-5 rounded-2xl border border-[#1B7F3B]/15 bg-[#FAFAF7] p-4 text-left">
              <p className="mb-3 text-xs font-extrabold tracking-wide text-[#143D22] uppercase">
                {isPickupOrder ? 'Live Pickup Status' : 'Live Order Status'}
              </p>
              <div className="space-y-2.5">
                {steps.map((step, idx) => {
                  const currentIdx = steps.findIndex(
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

          <div className="mt-4 rounded-2xl border border-gray-100 bg-[#FAFAF7] p-4 text-left text-xs text-gray-700">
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
            <div className="mt-1 flex justify-between border-t border-gray-200 pt-2 font-heading text-sm font-extrabold text-[#143D22]">
              <span>Estimated Total</span>
              <span>
                {config.currencySymbol}
                {submittedSummary?.estimatedTotal ?? estimatedTotal}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleStartNewOrder}
            className="mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1B7F3B] px-5 py-3 text-sm font-bold text-white shadow-sm active:scale-[0.99]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Start New Order</span>
          </button>
        </div>
      </section>
    );
  }

  if (basket.length === 0) {
    return (
      <section id="order-basket" className="mx-auto max-w-4xl px-3 pt-6 pb-28">
        <div className="rounded-3xl border border-gray-100 bg-white p-8 text-center shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F5EC] text-[#1B7F3B]">
            <ShoppingBasket className="h-7 w-7" aria-hidden="true" />
          </span>
          <h2 className="mt-3 font-heading text-lg font-extrabold text-[#143D22]">
            {t.basket.emptyTitle}
          </h2>
          <p className="mx-auto mt-1.5 max-w-xs text-xs text-gray-500">
            {t.basket.emptyDesc}
          </p>
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            {onBrowseProducts && (
              <button
                type="button"
                onClick={onBrowseProducts}
                className="inline-flex min-h-[44px] items-center justify-center rounded-2xl bg-[#1B7F3B] px-6 py-2.5 text-sm font-bold text-white shadow-xs active:scale-95"
              >
                Browse Fresh Produce
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="order-basket" className="mx-auto max-w-4xl space-y-3.5 px-3 pt-3 pb-28">
      {/* 1. Free Delivery Progress Bar */}
      {fulfillmentType === 'delivery' && (
        <div className="rounded-2xl border border-[#1B7F3B]/15 bg-white p-3.5 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between gap-2 text-xs">
            {belowMinDelivery ? (
              <span className="flex items-center gap-1.5 font-semibold text-amber-700">
                <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                Add {config.currencySymbol}
                {config.minimumOrder - subtotal} more (min {config.currencySymbol}
                {config.minimumOrder} for delivery)
              </span>
            ) : qualifiesFreeDelivery ? (
              <span className="font-bold text-[#1B7F3B]">
                Yay! You unlocked FREE home delivery
              </span>
            ) : (
              <span className="font-semibold text-[#143D22]">
                Add {config.currencySymbol}
                {config.freeDeliveryThreshold - subtotal} more for{' '}
                <strong className="text-[#1B7F3B]">FREE delivery</strong>
              </span>
            )}
            <span className="shrink-0 text-[11px] font-bold text-gray-400">
              {deliveryProgress}%
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full rounded-full bg-[#1B7F3B] transition-all duration-300"
              style={{ width: `${deliveryProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* 2. Items Card */}
      <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
        <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
          <h2 className="font-heading text-sm font-extrabold text-[#143D22]">
            {basket.length} {basket.length === 1 ? 'Item' : 'Items'} in Basket
          </h2>
          <div className="flex items-center gap-3">
            {onBrowseProducts && (
              <button
                type="button"
                onClick={onBrowseProducts}
                className="text-xs font-bold text-[#1B7F3B]"
              >
                + Add more
              </button>
            )}
            <button
              type="button"
              onClick={handleStartNewOrder}
              className="text-xs font-semibold text-gray-400 hover:text-red-600"
            >
              Clear
            </button>
          </div>
        </div>

        <div className="divide-y divide-gray-100">
          {basket.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-2.5 py-3">
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <img
                  src={item.image}
                  alt={item.name}
                  className="h-12 w-12 shrink-0 rounded-xl bg-[#F6F8F6] object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#143D22] sm:text-sm">
                    {item.name}
                  </p>
                  <p className="text-[11px] text-gray-500">
                    {item.unit} · {config.currencySymbol}
                    {item.price}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <div className="inline-flex items-center rounded-xl bg-[#E8F5EC] text-[#1B7F3B]">
                  <button
                    type="button"
                    onClick={() => onUpdateQty(item.id, item.quantity - 1)}
                    aria-label={`Decrease ${item.name}`}
                    className="flex h-8 w-7 items-center justify-center rounded-l-xl"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="min-w-[20px] text-center text-xs font-extrabold text-[#143D22]">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                    aria-label={`Increase ${item.name}`}
                    className="flex h-8 w-7 items-center justify-center rounded-r-xl"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>

                <span className="min-w-[46px] text-right text-xs font-extrabold text-[#143D22]">
                  {config.currencySymbol}
                  {item.price * item.quantity}
                </span>

                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label={`Remove ${item.name}`}
                  className="p-1 text-gray-400 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Delivery / Pickup & Address Card (gated behind Sign In when Supabase is active) */}
      {!session && supabaseEnabled && onOpenLogin ? (
        <div className="rounded-2xl border border-[#1B7F3B]/20 bg-white p-5 text-center shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
          <h3 className="font-heading text-base font-extrabold text-[#143D22]">
            Sign in to Complete Your Order
          </h3>
          <p className="mx-auto mt-1 max-w-xs text-xs text-gray-500">
            Verify your mobile number with OTP to select your delivery address and place your
            order.
          </p>
          <button
            type="button"
            onClick={() => onOpenLogin(true)}
            className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center rounded-2xl bg-[#1B7F3B] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-[#1B7F3B]/20 transition active:scale-[0.99]"
          >
            Sign In / New Sign Up
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.03)] space-y-3.5">

        {/* Fulfillment Toggle */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setFulfillmentType('delivery');
              setScheduleLater(false);
              setPreferredSlot('Express (15–30 mins)');
              setErrors((prev) => ({ ...prev, address: undefined, slot: undefined }));
            }}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition ${
              fulfillmentType === 'delivery'
                ? 'border-[#1B7F3B] bg-[#1B7F3B] text-white'
                : 'border-gray-200 bg-[#FAFAF7] text-gray-700'
            }`}
          >
            <Truck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.basket.homeDelivery}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFulfillmentType('pickup');
              setScheduleLater(false);
              setPreferredSlot('Express Pickup (10–15 mins)');
              setErrors((prev) => ({ ...prev, address: undefined, slot: undefined }));
            }}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition ${
              fulfillmentType === 'pickup'
                ? 'border-[#1B7F3B] bg-[#1B7F3B] text-white'
                : 'border-gray-200 bg-[#FAFAF7] text-gray-700'
            }`}
          >
            <Store className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.basket.storePickup}</span>
          </button>
        </div>

        {/* Name & Phone */}
        <div className="grid gap-2.5 sm:grid-cols-2">
          <div>
            <label htmlFor="customer-name" className="block text-[11px] font-bold text-gray-600">
              Your Name *
            </label>
            <input
              id="customer-name"
              type="text"
              value={customerName}
              onChange={(e) => {
                setCustomerName(e.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="e.g. Priya Sharma"
              className={`mt-1 min-h-[40px] w-full rounded-xl border bg-[#FAFAF7] px-3 py-2 text-xs font-medium focus:bg-white focus:outline-none ${
                errors.name ? 'border-red-500' : 'border-gray-200 focus:border-[#1B7F3B]'
              }`}
            />
            {errors.name && <p className="mt-1 text-[11px] text-red-600">{errors.name}</p>}
          </div>

          <div>
            <label htmlFor="customer-phone" className="block text-[11px] font-bold text-gray-600">
              Mobile Number *
            </label>
            <input
              id="customer-phone"
              type="tel"
              value={customerPhone}
              onChange={(e) => {
                setCustomerPhone(e.target.value);
                if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
              }}
              placeholder="10-digit mobile number"
              className={`mt-1 min-h-[40px] w-full rounded-xl border bg-[#FAFAF7] px-3 py-2 text-xs font-medium focus:bg-white focus:outline-none ${
                errors.phone ? 'border-red-500' : 'border-gray-200 focus:border-[#1B7F3B]'
              }`}
            />
            {errors.phone && <p className="mt-1 text-[11px] text-red-600">{errors.phone}</p>}
          </div>
        </div>

        {/* Saved Address or Pickup */}
        {fulfillmentType === 'delivery' ? (
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1 text-[11px] font-bold text-gray-600">
                <MapPin className="h-3.5 w-3.5 text-[#1B7F3B]" aria-hidden="true" />
                Delivery Address *
              </span>
              {onOpenAddressModal && (
                <button
                  type="button"
                  onClick={onOpenAddressModal}
                  className="text-[11px] font-bold text-[#1B7F3B]"
                >
                  + Add / Pin GPS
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
                          : 'border border-gray-200 bg-[#FAFAF7] text-gray-700'
                      }`}
                    >
                      {addr.label}
                      {addr.mapPin ? ' · GPS' : ''}
                    </button>
                  );
                })}
              </div>
            )}

            <textarea
              id="customer-address"
              rows={2}
              value={customerAddress}
              onChange={(e) => {
                setCustomerAddress(e.target.value);
                if (errors.address) setErrors((prev) => ({ ...prev, address: undefined }));
              }}
              placeholder="Flat / House No., Street, Area"
              className={`mt-2 w-full rounded-xl border bg-[#FAFAF7] px-3 py-2 text-xs font-medium focus:bg-white focus:outline-none ${
                errors.address ? 'border-red-500' : 'border-gray-200 focus:border-[#1B7F3B]'
              }`}
            />
            {errors.address && <p className="mt-1 text-[11px] text-red-600">{errors.address}</p>}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-2xl border border-[#1B7F3B]/30 bg-gradient-to-br from-[#F0FDF4] to-white p-3.5 text-xs text-gray-700">
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-[#1B7F3B] px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                  ● OPEN · Ready in 10–15m
                </span>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-900">
                  ₹0 Fee · No Min Order
                </span>
              </div>
              <p className="font-heading text-sm font-extrabold text-[#143D22]">
                {config.businessName} Store
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-gray-600">
                {config.address.full}
              </p>
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#1B7F3B]">
                  {config.timings?.storeHours || '6:30 AM – 9:30 PM'}
                </span>
                <a
                  href={config.googleMapsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#1B7F3B] bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#1B7F3B]"
                >
                  <span>Directions</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-[11px] font-bold text-gray-600">Who Is Picking Up?</p>
              <div className="flex flex-wrap gap-1.5">
                {['Self Pickup', 'Someone Else', 'Curbside / Wait Outside'].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPickupMode(mode)}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                      pickupMode === mode
                        ? 'bg-[#1B7F3B] text-white'
                        : 'border border-gray-200 bg-[#FAFAF7] text-gray-700'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Quick-Commerce Delivery Speed / Optional Schedule */}
        <div>
          <span className="flex items-center gap-1 text-[11px] font-bold text-gray-600">
            <Zap className="h-3.5 w-3.5 text-[#1B7F3B]" aria-hidden="true" />
            {fulfillmentType === 'delivery' ? 'Delivery Speed' : 'Pickup Timing'}
          </span>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setScheduleLater(false);
                setPreferredSlot(
                  fulfillmentType === 'delivery'
                    ? 'Express (15–30 mins)'
                    : 'Express Pickup (10–15 mins)'
                );
                if (errors.slot) setErrors((prev) => ({ ...prev, slot: undefined }));
              }}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition ${
                !scheduleLater
                  ? 'border-[#1B7F3B] bg-[#E8F5EC] text-[#143D22] ring-1 ring-[#1B7F3B]'
                  : 'border-gray-200 bg-[#FAFAF7] text-gray-700'
              }`}
            >
              <Zap className="h-4 w-4 shrink-0 text-[#1B7F3B]" aria-hidden="true" />
              <div>
                <p className="text-xs font-extrabold">
                  {fulfillmentType === 'delivery' ? 'Express' : 'Ready Now'}
                </p>
                <p className="text-[10px] text-gray-600">
                  {fulfillmentType === 'delivery' ? '15–30 mins' : '10–15 mins'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setScheduleLater(true);
                if (!slotOptions.includes(preferredSlot)) {
                  setPreferredSlot(slotOptions[0] || '');
                }
                if (errors.slot) setErrors((prev) => ({ ...prev, slot: undefined }));
              }}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition ${
                scheduleLater
                  ? 'border-[#1B7F3B] bg-[#E8F5EC] text-[#143D22] ring-1 ring-[#1B7F3B]'
                  : 'border-gray-200 bg-[#FAFAF7] text-gray-700'
              }`}
            >
              <Clock className="h-4 w-4 shrink-0 text-[#1B7F3B]" aria-hidden="true" />
              <div>
                <p className="text-xs font-extrabold">Schedule</p>
                <p className="text-[10px] text-gray-600">Pick a slot</p>
              </div>
            </button>
          </div>

          {scheduleLater && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {slotOptions.map((slot) => {
                const selected = preferredSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => {
                      setPreferredSlot(slot);
                      if (errors.slot) setErrors((prev) => ({ ...prev, slot: undefined }));
                    }}
                    className={`rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition ${
                      selected
                        ? 'border-[#1B7F3B] bg-[#E8F5EC] text-[#1B7F3B] font-bold'
                        : 'border-gray-200 bg-[#FAFAF7] text-gray-700'
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          )}
          {errors.slot && <p className="mt-1 text-[11px] text-red-600">{errors.slot}</p>}
        </div>

        {/* Optional Notes */}
        <input
          id="order-notes"
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Delivery note (optional, e.g. Call at gate)"
          aria-label="Order notes"
          className="min-h-[38px] w-full rounded-xl border border-gray-200 bg-[#FAFAF7] px-3 py-2 text-xs focus:border-[#1B7F3B] focus:bg-white focus:outline-none"
        />
        </div>
      )}

      {/* 4. Bill Details & Place Order Card */}
      <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
        {/* Payment Method Selector */}
        <div className="mb-3 space-y-2">
          <span className="block text-[11px] font-bold text-gray-600 uppercase">
            Payment Method
          </span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setPaymentMethod('cod')}
              className={`flex items-center justify-between rounded-xl border p-2.5 text-left transition ${
                paymentMethod === 'cod'
                  ? 'border-[#1B7F3B] bg-[#E8F5EC]/60 ring-1 ring-[#1B7F3B]'
                  : 'border-gray-200 bg-[#FAFAF7]'
              }`}
            >
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-[#1B7F3B]" aria-hidden="true" />
                <div>
                  <div className="text-xs font-extrabold text-[#143D22]">
                    Pay on Delivery / Pickup
                  </div>
                  <div className="text-[10px] text-gray-500">Cash or UPI at doorstep</div>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod('online')}
              className={`flex items-center justify-between rounded-xl border p-2.5 text-left transition ${
                paymentMethod === 'online'
                  ? 'border-[#1B7F3B] bg-[#E8F5EC]/60 ring-1 ring-[#1B7F3B]'
                  : 'border-gray-200 bg-[#FAFAF7]'
              }`}
            >
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-[#1B7F3B]" aria-hidden="true" />
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#143D22]">
                    <span>Pay Online Now</span>
                    <span className="rounded bg-[#1B7F3B] px-1.5 py-0.5 text-[9px] font-bold text-white">
                      {onlinePayReady ? 'Instant UPI' : 'Setup Key'}
                    </span>
                  </div>
                  <div className="text-[10px] text-gray-500">GPay, PhonePe, Cards</div>
                </div>
              </div>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 border-t border-b border-gray-100 py-2">
          <Receipt className="h-4 w-4 text-[#1B7F3B]" aria-hidden="true" />
          <h3 className="font-heading text-sm font-extrabold text-[#143D22]">Bill Details</h3>
        </div>

        <div className="mt-2.5 space-y-1.5 text-xs">
          <div className="flex justify-between text-gray-600">
            <span>Items Total</span>
            <span className="font-semibold text-[#143D22]">
              {config.currencySymbol}
              {subtotal}
            </span>
          </div>
          <div className="flex justify-between text-gray-600">
            <span>{fulfillmentType === 'delivery' ? 'Delivery Fee' : 'Store Pickup'}</span>
            <span className={`font-semibold ${deliveryFee === 0 ? 'text-[#1B7F3B]' : 'text-[#143D22]'}`}>
              {deliveryFee === 0 ? 'FREE' : `${config.currencySymbol}${deliveryFee}`}
            </span>
          </div>
          <div className="flex justify-between border-t border-gray-100 pt-2 font-heading text-sm font-extrabold text-[#143D22]">
            <span>
              {paymentMethod === 'online'
                ? 'Total Payable Online'
                : 'To Pay (Cash / UPI on Delivery)'}
            </span>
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

        <button
          type="button"
          onClick={handlePlaceInAppOrder}
          disabled={placingOrder || !supabaseEnabled}
          className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1B7F3B] px-5 py-3 text-sm font-extrabold text-white shadow-md shadow-[#1B7F3B]/25 transition active:scale-[0.99] disabled:opacity-60"
        >
          {placingOrder ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>
                {paymentMethod === 'online' ? 'Opening Secure Payment...' : 'Placing Order...'}
              </span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>
                {paymentMethod === 'online' ? 'Pay Now' : 'Place Order'} · {config.currencySymbol}
                {estimatedTotal}
              </span>
            </>
          )}
        </button>
      </div>
    </section>
  );
}
