import { useState } from 'react';
import {
  Check,
  ChevronRight,
  Clock,
  ExternalLink,
  Heart,
  LogIn,
  LogOut,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  User,
} from 'lucide-react';
import config from '../config';
import { ORDER_STATUS_BADGE } from '../utils/orders';
import { formatAddressText } from '../utils/profile';
import { buildWhatsAppUrl, getQuickOrderMessage } from '../utils/whatsapp';
import { trackEvent } from '../utils/analytics';
import FaqSection from './FaqSection';
import ProductCard from './ProductCard';

/**
 * Account & Store Hub:
 * - Guest view: prompts Sign In / Sign Up to unlock Address Book, Orders & Wishlist,
 *   while still showing public Store Info, Contact, and FAQs.
 * - Signed-in view: Verified Profile, Address Book, Wishlist, Active & Past Orders.
 */
export default function AccountTab({
  profile,
  session,
  onOpenLogin,
  onSignOut,
  onUpdateProfile,
  onAddAddress,
  onEditAddress,
  onDeleteAddress,
  onSelectDefaultAddress,
  orderHistory,
  liveStatuses = {},
  onSelectOrder,
  onReorder,
  wishlistProducts = [],
  basket = [],
  onAddToBasket,
  onUpdateQty,
  onSelectProduct,
  onToggleWishlist,
  t,
}) {
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(profile.name || '');
  const [savedToast, setSavedToast] = useState(false);

  const getQty = (id) => basket.find((item) => item.id === id)?.quantity || 0;

  const activeOrders = orderHistory.filter((o) => {
    const status = liveStatuses[o.orderId] || o.status || 'pending';
    return ['pending', 'confirmed', 'packing', 'out_for_delivery'].includes(status);
  });

  const pastOrders = orderHistory.filter((o) => !activeOrders.includes(o));

  const handleSaveName = (e) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    onUpdateProfile({ name: nameInput.trim() });
    setEditingName(false);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4 px-3 pt-4 pb-32">
      {/* 1. Account Gate (Guest) OR Verified Profile (Signed In) */}
      {!session ? (
        <section
          aria-label="Sign in to your account"
          className="rounded-2xl border border-[#1B7F3B]/20 bg-white p-5 text-center shadow-[0_2px_10px_rgba(0,0,0,0.03)]"
        >
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8F5EC] text-[#1B7F3B]">
            <User className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-3 font-heading text-lg font-extrabold text-[#143D22]">
            Sign in to GREENVEG BASKET
          </h2>
          <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-gray-500">
            Verify your mobile number to unlock your Address Book, Active &amp; Past Orders,
            1-Tap Reorder, and Wishlist.
          </p>

          {onOpenLogin && (
            <button
              type="button"
              onClick={onOpenLogin}
              className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1B7F3B] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-[#1B7F3B]/20 transition active:scale-[0.99]"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Sign In / New Sign Up</span>
            </button>
          )}
        </section>
      ) : (
        <>
          {/* Verified Profile Card */}
          <section
            aria-label="Your Profile"
            className="rounded-2xl border border-gray-100 bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.03)]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E8F5EC] text-[#1B7F3B]">
                  <User className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-heading text-base font-extrabold text-[#143D22]">
                    {profile.name || 'GREENVEG Customer'}
                  </h2>
                  <p className="text-xs font-medium text-gray-500">
                    {profile.phone ? `+91 ${profile.phone.replace(/^\+?91/, '')}` : 'Verified Account'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {!editingName && (
                  <button
                    type="button"
                    onClick={() => {
                      setNameInput(profile.name || '');
                      setEditingName(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-bold text-[#143D22]"
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-bold text-red-700"
                >
                  <LogOut className="h-3 w-3" aria-hidden="true" />
                  <span>Logout</span>
                </button>
              </div>
            </div>

            <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#E8F5EC] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1B7F3B]">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              <span>Verified · Synced to cloud</span>
            </p>

            {savedToast && (
              <p className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#1B7F3B]">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Name updated</span>
              </p>
            )}

            {editingName && (
              <form onSubmit={handleSaveName} className="mt-3 space-y-2">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Your Full Name"
                  aria-label="Your Full Name"
                  className="min-h-[40px] w-full min-w-0 rounded-xl border border-gray-200 bg-[#FAFAF7] px-3 py-2 text-sm text-gray-900 focus:border-[#1B7F3B] focus:bg-white focus:outline-none"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="min-h-[38px] flex-1 rounded-xl bg-[#1B7F3B] px-4 py-2 text-xs font-bold text-white"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingName(false)}
                    className="min-h-[38px] rounded-xl border border-gray-200 px-4 py-2 text-xs font-bold text-gray-600"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* 2. Saved Delivery Addresses */}
          <section
            aria-label="Saved Addresses"
            className="rounded-2xl border border-gray-100 bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.03)]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-[#1B7F3B]" aria-hidden="true" />
                <h2 className="font-heading text-base font-extrabold text-[#143D22]">
                  {t?.app?.account?.savedAddresses || 'Address Book'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onAddAddress}
                className="inline-flex items-center gap-1 rounded-xl bg-[#E8F5EC] px-3 py-1.5 text-xs font-bold text-[#1B7F3B]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t?.app?.account?.addNew || 'Add New'}</span>
              </button>
            </div>

            {profile.addresses.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-gray-200 bg-[#FAFAF7] p-4 text-center text-xs text-gray-500">
                No saved address yet. Add your Home or Work address for 1-tap checkout!
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {profile.addresses.map((addr) => {
                  const isDefault = addr.id === profile.defaultAddressId;
                  return (
                    <div
                      key={addr.id}
                      onClick={() => onSelectDefaultAddress(addr.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectDefaultAddress(addr.id);
                        }
                      }}
                      className={`cursor-pointer rounded-xl border p-3 transition ${
                        isDefault
                          ? 'border-[#1B7F3B] bg-[#E8F5EC]/50'
                          : 'border-gray-200 bg-[#FAFAF7]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="rounded-md bg-[#143D22] px-2 py-0.5 text-[10px] font-extrabold text-white uppercase">
                              {addr.label}
                            </span>
                            {isDefault && (
                              <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#1B7F3B]">
                                <Check className="h-3 w-3" aria-hidden="true" />
                                Default
                              </span>
                            )}
                            {addr.mapPin && (
                              <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                GPS Pin
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-gray-700">
                            {formatAddressText(addr)}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditAddress(addr);
                            }}
                            aria-label={`Edit ${addr.label} address`}
                            className="rounded-lg p-1.5 text-gray-500 hover:bg-white hover:text-[#1B7F3B]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteAddress(addr.id);
                            }}
                            aria-label={`Delete ${addr.label} address`}
                            className="rounded-lg p-1.5 text-gray-400 hover:bg-white hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 3. My Wishlist */}
          <section
            aria-label="My Wishlist"
            className="rounded-2xl border border-gray-100 bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.03)]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-rose-500" aria-hidden="true" />
                <h2 className="font-heading text-base font-extrabold text-[#143D22]">
                  My Wishlist
                </h2>
              </div>
              {wishlistProducts.length > 0 && (
                <span className="text-xs font-semibold text-gray-500">
                  {wishlistProducts.length} saved
                </span>
              )}
            </div>

            {wishlistProducts.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-gray-200 bg-[#FAFAF7] p-4 text-center text-xs text-gray-500">
                Tap the heart icon on any product to save it to your Wishlist.
              </p>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {wishlistProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    qty={getQty(product.id)}
                    onAdd={onAddToBasket}
                    onUpdateQty={onUpdateQty}
                    onSelectProduct={onSelectProduct}
                    isWishlisted
                    onToggleWishlist={onToggleWishlist}
                    compact
                    outOfStockLabel={t?.products?.outOfStock || 'Out of Stock'}
                    addLabel={t?.app?.addBtn || 'ADD'}
                    soldOutLabel={t?.app?.soldOut || 'Sold out'}
                  />
                ))}
              </div>
            )}
          </section>

          {/* 4. Active Orders (Live Tracking) */}
          {activeOrders.length > 0 && (
            <section
              aria-label="Active Orders"
              className="rounded-2xl border border-[#1B7F3B]/25 bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.03)]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Truck className="h-5 w-5 text-[#1B7F3B]" aria-hidden="true" />
                  <h2 className="font-heading text-base font-extrabold text-[#143D22]">
                    Active Orders
                  </h2>
                </div>
                <span className="rounded-full bg-[#E8F5EC] px-2.5 py-0.5 text-[11px] font-bold text-[#1B7F3B]">
                  {activeOrders.length} live
                </span>
              </div>

              <div className="mt-3 space-y-2.5">
                {activeOrders.map((order) => {
                  const liveStatus = liveStatuses[order.orderId] || order.status || 'pending';
                  const badge = ORDER_STATUS_BADGE[liveStatus] || ORDER_STATUS_BADGE.pending;
                  return (
                    <div
                      key={order.orderId}
                      onClick={() => onSelectOrder?.(order)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectOrder?.(order);
                        }
                      }}
                      className="cursor-pointer rounded-xl border border-[#1B7F3B]/20 bg-[#E8F5EC]/35 p-3 transition active:scale-[0.99]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-xs font-extrabold text-[#143D22]">
                              {order.orderId} · {config.currencySymbol}
                              {order.estimatedTotal}
                            </p>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${badge.bg} ${badge.text}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-gray-600">
                            {order.items.length} item(s) · Tap to track &amp; view items
                          </p>
                        </div>

                        <ChevronRight className="h-4 w-4 shrink-0 text-[#1B7F3B]" aria-hidden="true" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 5. Past Orders & 1-Tap Reorder */}
          <section
            aria-label="Past Orders"
            className="rounded-2xl border border-gray-100 bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.03)]"
          >
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-[#1B7F3B]" aria-hidden="true" />
              <h2 className="font-heading text-base font-extrabold text-[#143D22]">
                {t?.app?.account?.pastOrders || 'Your Orders'}
              </h2>
            </div>

            {pastOrders.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-gray-200 bg-[#FAFAF7] p-4 text-center text-xs text-gray-500">
                Completed orders will appear here for 1-tap reordering.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {pastOrders.slice(0, 8).map((order) => {
                  const liveStatus = liveStatuses[order.orderId] || order.status;
                  const badge = liveStatus ? ORDER_STATUS_BADGE[liveStatus] : null;
                  return (
                    <div
                      key={order.orderId}
                      onClick={() => onSelectOrder?.(order)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectOrder?.(order);
                        }
                      }}
                      className="cursor-pointer rounded-xl border border-gray-200 bg-[#FAFAF7] p-3 transition active:scale-[0.99]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-xs font-extrabold text-[#143D22]">
                              {order.orderId} · {config.currencySymbol}
                              {order.estimatedTotal}
                            </p>
                            {badge && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${badge.bg} ${badge.text}`}
                              >
                                {badge.label}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-gray-500">
                            {new Date(order.createdAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}{' '}
                            · {order.items.length} item(s) · Tap to view items
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onReorder(order.items);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#1B7F3B] px-3 py-1.5 text-xs font-bold text-white shadow-xs active:scale-95"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t?.app?.account?.reorder || 'Reorder'}</span>
                        </button>
                      </div>

                      <p className="mt-1.5 line-clamp-1 text-[11px] text-gray-600">
                        {order.items.map((i) => `${i.name} × ${i.quantity}`).join(', ')}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {/* 4. Quick Store Actions */}
      <div className="grid grid-cols-3 gap-2.5">
        <a
          href={config.phoneHref}
          className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-gray-200 bg-white p-3.5 text-center shadow-xs active:scale-95"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#1B7F3B]">
            <Phone className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-xs font-bold text-[#143D22]">Call Store</span>
        </a>

        <a
          href={buildWhatsAppUrl(getQuickOrderMessage())}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent('whatsapp_click', { location: 'account_tab' })}
          className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-gray-200 bg-white p-3.5 text-center shadow-xs active:scale-95"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#1B7F3B]">
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-xs font-bold text-[#143D22]">WhatsApp</span>
        </a>

        <a
          href={config.googleMapsLink}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-gray-200 bg-white p-3.5 text-center shadow-xs active:scale-95"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#1B7F3B]">
            <MapPin className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-xs font-bold text-[#143D22]">Directions</span>
        </a>
      </div>

      {/* 5. Delivery & Pickup Info */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-2.5">
          <Truck className="h-5 w-5 text-[#1B7F3B]" aria-hidden="true" />
          <h2 className="font-heading text-base font-extrabold text-[#143D22]">
            Delivery &amp; Store Info
          </h2>
        </div>

        <div className="mt-3 space-y-2 text-xs text-gray-700">
          <p className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0 text-[#1B7F3B]" aria-hidden="true" />
            <span>
              <strong>Store Hours:</strong> {config.timings.storeHours}
            </span>
          </p>
          <p className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#1B7F3B]" aria-hidden="true" />
            <span>
              <strong>Free Delivery:</strong> Orders {config.currencySymbol}
              {config.freeDeliveryThreshold}+ (Min {config.currencySymbol}
              {config.minimumOrder}, else {config.currencySymbol}
              {config.deliveryCharge})
            </span>
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#143D22]">
            <Store className="h-4 w-4 text-[#1B7F3B]" aria-hidden="true" />
            <span>Pickup: {config.address.line1}</span>
          </div>
          <a
            href={config.googleMapsLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#1B7F3B]"
          >
            <span>Map</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* 6. FAQs */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <FaqSection />
      </div>
    </div>
  );
}
