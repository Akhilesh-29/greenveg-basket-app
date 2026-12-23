import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Clock,
  CreditCard,
  ExternalLink,
  FileText,
  Globe,
  Heart,
  HelpCircle,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  MessageSquarePlus,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  User,
  Zap,
} from 'lucide-react';
import config from '../config';
import { ORDER_STATUS_BADGE, PAYMENT_STATUS_BADGE } from '../utils/orders';
import { formatAddressText } from '../utils/profile';
import { createSupportTicket, fetchMySupportTickets } from '../utils/support';
import FaqSection from './FaqSection';
import ProductCard from './ProductCard';

const SUPPORT_TOPICS = [
  'Order / Replacement Issue',
  'Delivery Area Question',
  'Bulk / Function Order',
  'Account / App Feedback',
];

const SUBVIEW_HEADERS = {
  orders: ['Your Orders', 'Track active & past orders'],
  addresses: ['Saved Addresses', 'Manage delivery pins'],
  wishlist: ['My Wishlist', 'Your saved produce'],
  store: ['Store Pickup & Directions', 'Visit our store counter'],
  delivery: ['Delivery & Payment Info', 'Slots, fees & payment modes'],
  policy: ['Damage Replacement Policy', '2-hour freshness guarantee'],
  support: ['Contact Us & Support', 'Raise an issue or track requests'],
  faq: ['Help & FAQs', 'Quick answers'],
};

/**
 * Flagship Quick-Commerce Account Hub:
 * - Clean single-screen hub with Profile Header, 3-Tile Quick Strip, and Grouped Menus.
 * - Focused sub-views for Orders, Addresses, Wishlist, Store Pickup, Policy, Support & FAQs.
 */
export default function AccountTab({
  profile,
  session,
  lang = 'en',
  setLang,
  accountSubView = null,
  setAccountSubView,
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

  // Support / Raise an Issue state
  const [tickets, setTickets] = useState([]);
  const [topic, setTopic] = useState(SUPPORT_TOPICS[0]);
  const [ticketOrderId, setTicketOrderId] = useState('');
  const [ticketMsg, setTicketMsg] = useState('');
  const [submittingTicket, setSubmittingTicket] = useState(false);
  const [ticketSuccess, setTicketSuccess] = useState('');

  useEffect(() => {
    if (accountSubView === 'support') {
      fetchMySupportTickets(session?.user?.id || null).then(setTickets);
    }
  }, [accountSubView, session?.user?.id]);

  const getQty = (id) => basket.find((item) => item.id === id)?.quantity || 0;

  const activeOrders = orderHistory.filter((o) => {
    const status = liveStatuses[o.orderId] || o.status || 'pending';
    return ['pending', 'confirmed', 'packing', 'out_for_delivery'].includes(status);
  });
  const pastOrders = orderHistory.filter((o) => !activeOrders.includes(o));

  const openSubView = (view) => {
    if (!session && ['orders', 'addresses', 'wishlist'].includes(view)) {
      onOpenLogin?.(false);
      return;
    }
    setAccountSubView?.(view);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleSaveName = (e) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    onUpdateProfile({ name: nameInput.trim() });
    setEditingName(false);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    if (!ticketMsg.trim()) return;
    setSubmittingTicket(true);
    setTicketSuccess('');
    try {
      const created = await createSupportTicket({
        customerId: session?.user?.id || null,
        customerName: profile.name || '',
        customerPhone: profile.phone || '',
        orderId: ticketOrderId.trim(),
        category: topic,
        message: ticketMsg.trim(),
      });
      setTickets((prev) => [created, ...prev]);
      setTicketMsg('');
      setTicketOrderId('');
      setTicketSuccess(`Request ${created.ticket_code} submitted! We will update it shortly.`);
    } finally {
      setSubmittingTicket(false);
    }
  };

  const subHeader = accountSubView ? SUBVIEW_HEADERS[accountSubView] : null;
  const initialLetter = (profile.name || 'G').trim().charAt(0).toUpperCase();

  return (
    <div className="mx-auto max-w-4xl px-3 pt-3 pb-32">
      {/* Sub-view Top Bar */}
      {accountSubView && subHeader && (
        <div className="mb-3 flex items-center gap-2.5 rounded-2xl border border-gray-100 bg-white px-3 py-2.5 shadow-xs">
          <button
            type="button"
            onClick={() => setAccountSubView?.(null)}
            aria-label="Back to Account"
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F5F7F5] text-[#143D22] active:scale-90"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h2 className="font-heading text-sm font-extrabold text-[#143D22]">
              {subHeader[0]}
            </h2>
            <p className="text-[11px] text-gray-500">{subHeader[1]}</p>
          </div>
        </div>
      )}

      {/* MAIN ACCOUNT HUB */}
      {!accountSubView && (
        <div className="space-y-4">
          {/* 1. Profile Header Card */}
          {!session ? (
            <section
              aria-label="Sign in to your account"
              className="rounded-2xl border border-[#1B7F3B]/20 bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.03)]"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E8F5EC] text-[#1B7F3B]">
                  <User className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-heading text-base font-extrabold text-[#143D22]">
                    Welcome to GREENVEG BASKET
                  </h2>
                  <p className="mt-0.5 text-xs text-gray-500">
                    Sign in to save addresses, track orders &amp; reorder in 1 tap.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenLogin?.(false)}
                className="mt-3.5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B7F3B] px-5 py-2 text-xs font-extrabold text-white shadow-sm active:scale-[0.99]"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Sign In / New Sign Up</span>
              </button>
            </section>
          ) : (
            <section
              aria-label="Your Profile"
              className="rounded-2xl border border-gray-100 bg-white p-3.5 shadow-[0_2px_10px_rgba(0,0,0,0.03)]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#1B7F3B] font-heading text-lg font-extrabold text-white">
                    {initialLetter}
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate font-heading text-base font-extrabold text-[#143D22]">
                      {profile.name || 'GREENVEG Customer'}
                    </h2>
                    <p className="text-xs font-medium text-gray-500">
                      {profile.phone ? `+91 ${profile.phone}` : 'Verified Account'}
                    </p>
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#E8F5EC] px-2 py-0.5 text-[10px] font-bold text-[#1B7F3B]">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      Verified · Cloud Synced
                    </span>
                  </div>
                </div>

                {!editingName && (
                  <button
                    type="button"
                    onClick={() => {
                      setNameInput(profile.name || '');
                      setEditingName(true);
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-bold text-[#143D22]"
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                )}
              </div>

              {editingName && (
                <form onSubmit={handleSaveName} className="mt-3 flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Your Full Name"
                    className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-[#FAFAF7] px-3 py-2 text-xs font-medium focus:border-[#1B7F3B] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#1B7F3B] px-3.5 py-2 text-xs font-extrabold text-white"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingName(false)}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-xs font-bold text-gray-500"
                  >
                    Cancel
                  </button>
                </form>
              )}
              {savedToast && (
                <p className="mt-2 text-xs font-bold text-[#1B7F3B]">✓ Profile updated!</p>
              )}
            </section>
          )}

          {/* 2. 3-Tile Quick Action Strip */}
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => openSubView('orders')}
              className="relative flex flex-col items-center rounded-2xl border border-gray-100 bg-white p-3 text-center shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition active:scale-95"
            >
              {session && activeOrders.length > 0 && (
                <span className="absolute top-2 right-2 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-800">
                  {activeOrders.length} Live
                </span>
              )}
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#1B7F3B]">
                <ShoppingBag className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="mt-2 font-heading text-xs font-extrabold text-[#143D22]">
                Your Orders
              </span>
              <span className="text-[10px] text-gray-400">
                {session ? `${orderHistory.length} total` : 'Sign in'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => openSubView('addresses')}
              className="flex flex-col items-center rounded-2xl border border-gray-100 bg-white p-3 text-center shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition active:scale-95"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#1B7F3B]">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="mt-2 font-heading text-xs font-extrabold text-[#143D22]">
                Addresses
              </span>
              <span className="text-[10px] text-gray-400">
                {session ? `${profile.addresses.length} saved` : 'Sign in'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => openSubView('wishlist')}
              className="flex flex-col items-center rounded-2xl border border-gray-100 bg-white p-3 text-center shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition active:scale-95"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
                <Heart className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="mt-2 font-heading text-xs font-extrabold text-[#143D22]">
                Wishlist
              </span>
              <span className="text-[10px] text-gray-400">
                {session ? `${wishlistProducts.length} saved` : 'Sign in'}
              </span>
            </button>
          </div>

          {/* 3. Preferences Group */}
          <div>
            <p className="mb-1.5 px-1 text-[11px] font-extrabold tracking-wider text-gray-400 uppercase">
              Preferences
            </p>
            <div className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
              {setLang && (
                <div className="flex items-center justify-between px-3.5 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F5F7F5] text-[#1B7F3B]">
                      <Globe className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[#143D22]">App Language</p>
                      <p className="text-[10px] text-gray-400">
                        Switch between English &amp; ಕನ್ನಡ
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLang(lang === 'en' ? 'kn' : 'en')}
                    className="rounded-full bg-[#E8F5EC] px-3 py-1 text-[11px] font-extrabold text-[#1B7F3B] active:scale-95"
                  >
                    {lang === 'en' ? 'English' : 'ಕನ್ನಡ'}
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => openSubView('delivery')}
                className="flex w-full items-center justify-between px-3.5 py-3 text-left active:bg-gray-50"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F5F7F5] text-[#1B7F3B]">
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#143D22]">Delivery &amp; Payment Info</p>
                    <p className="text-[10px] text-gray-400">
                      UPI / Cash on Delivery · Free above {config.currencySymbol}
                      {config.freeDeliveryThreshold}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-gray-400" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* 4. Store & Support Group */}
          <div>
            <p className="mb-1.5 px-1 text-[11px] font-extrabold tracking-wider text-gray-400 uppercase">
              Store &amp; Support
            </p>
            <div className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
              <button
                type="button"
                onClick={() => openSubView('store')}
                className="flex w-full items-center justify-between px-3.5 py-3 text-left active:bg-gray-50"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#1B7F3B]">
                    <Store className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#143D22]">
                      Store Pickup &amp; Directions
                    </p>
                    <p className="text-[10px] text-gray-400">
                      {config.timings.pickupHours} · Open in Google Maps
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-gray-400" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => openSubView('support')}
                className="flex w-full items-center justify-between px-3.5 py-3 text-left active:bg-gray-50"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#1B7F3B]">
                    <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#143D22]">
                      Contact Us / Raise an Issue
                    </p>
                    <p className="text-[10px] text-gray-400">
                      Order issues, bulk inquiries &amp; ticket status
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-gray-400" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => openSubView('policy')}
                className="flex w-full items-center justify-between px-3.5 py-3 text-left active:bg-gray-50"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#143D22]">Damage Replacement Policy</p>
                    <p className="text-[10px] text-gray-400">
                      Non-returnable · 2-hour free replacement
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-gray-400" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => openSubView('faq')}
                className="flex w-full items-center justify-between px-3.5 py-3 text-left active:bg-gray-50"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F5F7F5] text-gray-600">
                    <HelpCircle className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#143D22]">Help &amp; FAQs</p>
                    <p className="text-[10px] text-gray-400">
                      Delivery slots, cancellations &amp; pickup
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-gray-400" aria-hidden="true" />
              </button>

              <a
                href="/privacy.html"
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-between px-3.5 py-3 text-left active:bg-gray-50"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F5F7F5] text-gray-600">
                    <FileText className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#143D22]">Privacy Policy</p>
                    <p className="text-[10px] text-gray-400">
                      How we protect your phone &amp; address
                    </p>
                  </div>
                </div>
                <ExternalLink className="h-3.5 w-3.5 text-gray-400" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* 5. Logout & Version */}
          {session && onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-200 bg-white px-4 py-3 text-xs font-extrabold text-red-600 shadow-xs active:scale-[0.99]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Log Out</span>
            </button>
          )}

          <p className="pt-1 text-center text-[10px] font-semibold text-gray-400">
            {config.businessName} · v1.0
          </p>
        </div>
      )}

      {/* SUB-VIEW: YOUR ORDERS */}
      {accountSubView === 'orders' && (
        <div className="space-y-4">
          {activeOrders.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <p className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#1B7F3B] uppercase">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1B7F3B] opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#1B7F3B]" />
                  </span>
                  <span>Live Orders ({activeOrders.length})</span>
                </p>
              </div>
              {activeOrders.map((order) => {
                const statusKey = liveStatuses[order.orderId] || order.status || 'pending';
                const badge = ORDER_STATUS_BADGE[statusKey] || ORDER_STATUS_BADGE.pending;
                const payBadge =
                  PAYMENT_STATUS_BADGE[order.paymentStatus || 'pending'] ||
                  PAYMENT_STATUS_BADGE.pending;
                const itemPreview = (order.items || [])
                  .slice(0, 2)
                  .map((i) => `${i.name} × ${i.quantity}`)
                  .join(', ');
                const extraCount =
                  (order.items || []).length > 2 ? ` +${order.items.length - 2} more` : '';
                const isExpress = String(order.preferredSlot || '').includes('Express');

                return (
                  <button
                    key={order.orderId}
                    type="button"
                    onClick={() => onSelectOrder?.(order)}
                    className="w-full rounded-2xl border border-[#1B7F3B]/30 bg-white p-4 text-left shadow-sm transition active:scale-[0.99]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${badge.bg} ${badge.text}`}
                          >
                            {badge.label}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${payBadge.bg} ${payBadge.text}`}
                          >
                            {order.paymentStatus === 'paid' ? 'Paid Online ✓' : 'COD'}
                          </span>
                        </div>
                        <p className="mt-1.5 font-heading text-xs font-extrabold text-[#143D22]">
                          {order.orderId}
                          {isExpress && (
                            <span className="ml-1.5 inline-flex items-center gap-0.5 text-[10px] font-bold text-[#1B7F3B]">
                              <Zap className="h-3 w-3" aria-hidden="true" />
                              Express
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-heading text-sm font-extrabold text-[#143D22]">
                          {config.currencySymbol}
                          {order.estimatedTotal}
                        </p>
                        <p className="text-[10px] font-semibold text-gray-400">
                          {(order.items || []).length} item(s)
                        </p>
                      </div>
                    </div>

                    {itemPreview && (
                      <p className="mt-2 truncate text-[11px] text-gray-600">
                        {itemPreview}
                        {extraCount}
                      </p>
                    )}

                    <div className="mt-2.5 flex items-center justify-between border-t border-gray-100 pt-2 text-[11px] font-bold text-[#1B7F3B]">
                      <span>Track live status &amp; bill</span>
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="space-y-2.5">
            <p className="px-1 text-[11px] font-extrabold tracking-wider text-gray-400 uppercase">
              Past Orders ({pastOrders.length})
            </p>
            {pastOrders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-6 text-center">
                <ShoppingBag className="mx-auto h-8 w-8 text-gray-300" aria-hidden="true" />
                <p className="mt-2 text-xs font-bold text-gray-600">No past orders yet</p>
                <p className="mt-0.5 text-[11px] text-gray-400">
                  Your delivered orders will appear here for 1-tap reordering.
                </p>
              </div>
            ) : (
              pastOrders.map((order) => {
                const statusKey = liveStatuses[order.orderId] || order.status || 'pending';
                const badge = ORDER_STATUS_BADGE[statusKey] || ORDER_STATUS_BADGE.pending;
                const payBadge =
                  PAYMENT_STATUS_BADGE[order.paymentStatus || 'pending'] ||
                  PAYMENT_STATUS_BADGE.pending;
                const itemPreview = (order.items || [])
                  .slice(0, 2)
                  .map((i) => `${i.name} × ${i.quantity}`)
                  .join(', ');
                const extraCount =
                  (order.items || []).length > 2 ? ` +${order.items.length - 2} more` : '';
                const dateStr = order.createdAt
                  ? new Date(order.createdAt).toLocaleString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      hour: 'numeric',
                      minute: '2-digit',
                    })
                  : '';

                return (
                  <div
                    key={order.orderId}
                    onClick={() => onSelectOrder?.(order)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') onSelectOrder?.(order);
                    }}
                    className="cursor-pointer rounded-2xl border border-gray-100 bg-white p-4 shadow-xs transition active:scale-[0.99]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badge.bg} ${badge.text}`}
                          >
                            {badge.label}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${payBadge.bg} ${payBadge.text}`}
                          >
                            {order.paymentStatus === 'paid' ? 'Paid Online ✓' : 'COD'}
                          </span>
                        </div>
                        <p className="mt-1.5 font-heading text-xs font-extrabold text-[#143D22]">
                          {order.orderId}
                        </p>
                        <p className="mt-0.5 text-[11px] text-gray-400">
                          {dateStr} · {(order.items || []).length} item(s)
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="font-heading text-sm font-extrabold text-[#143D22]">
                          {config.currencySymbol}
                          {order.estimatedTotal}
                        </p>
                      </div>
                    </div>

                    {itemPreview && (
                      <p className="mt-2 truncate rounded-xl bg-[#FAFAF7] px-2.5 py-1.5 text-[11px] text-gray-600">
                        {itemPreview}
                        {extraCount}
                      </p>
                    )}

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-2.5">
                      <span className="text-[11px] font-bold text-gray-500">
                        Tap for bill &amp; support
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onReorder(order.items);
                        }}
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#1B7F3B] px-3 py-1.5 text-xs font-bold text-white shadow-xs active:scale-95"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        <span>Reorder</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* SUB-VIEW: SAVED ADDRESSES */}
      {accountSubView === 'addresses' && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={onAddAddress}
            className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-[#1B7F3B]/25 bg-[#E8F5EC] py-3 text-xs font-extrabold text-[#1B7F3B] active:scale-[0.99]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add New Address</span>
          </button>

          {profile.addresses.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-gray-200 bg-white p-6 text-center text-xs text-gray-500">
              No saved address yet. Add your Home or Work address for 1-tap checkout!
            </p>
          ) : (
            <div className="space-y-2.5">
              {profile.addresses.map((addr) => {
                const isDefault = profile.defaultAddressId === addr.id;
                return (
                  <div
                    key={addr.id}
                    className={`rounded-2xl border p-3.5 transition ${
                      isDefault ? 'border-[#1B7F3B] bg-white' : 'border-gray-100 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectDefaultAddress(addr.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-[#143D22] px-2 py-0.5 text-[10px] font-extrabold text-white uppercase">
                            {addr.label}
                          </span>
                          {isDefault && (
                            <span className="text-[11px] font-bold text-[#1B7F3B]">✓ Default</span>
                          )}
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-gray-700">
                          {formatAddressText(addr)}
                        </p>
                      </button>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditAddress(addr)}
                          aria-label={`Edit ${addr.label} address`}
                          className="rounded-lg p-1.5 text-gray-400 hover:text-[#1B7F3B]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteAddress(addr.id)}
                          aria-label={`Delete ${addr.label} address`}
                          className="rounded-lg p-1.5 text-gray-400 hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-VIEW: WISHLIST */}
      {accountSubView === 'wishlist' && (
        <div>
          {wishlistProducts.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-gray-200 bg-white p-6 text-center text-xs text-gray-500">
              Tap the heart icon on any product to save it to your Wishlist.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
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
        </div>
      )}

      {/* SUB-VIEW: STORE PICKUP & DIRECTIONS */}
      {accountSubView === 'store' && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-xs">
            <h3 className="font-heading text-sm font-extrabold text-[#143D22]">
              {config.businessName} Store
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-gray-600">{config.address.full}</p>

            <div className="mt-3 space-y-1.5 text-xs text-gray-700">
              <p className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#1B7F3B]" aria-hidden="true" />
                <span>
                  <strong>Store Hours:</strong> {config.timings.storeHours}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Store className="h-4 w-4 text-[#1B7F3B]" aria-hidden="true" />
                <span>
                  <strong>Pickup Hours:</strong> {config.timings.pickupHours}
                </span>
              </p>
            </div>

            <a
              href={config.googleMapsLink}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B7F3B] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm active:scale-95"
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
              <span>Directions to Store</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-xs">
            <h3 className="font-heading text-xs font-extrabold text-[#143D22] uppercase">
              Delivery Areas
            </h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {config.deliveryAreas.map((area) => (
                <span
                  key={area}
                  className="rounded-full bg-[#F5F7F5] px-2.5 py-1 text-[11px] font-semibold text-gray-700"
                >
                  {area}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-VIEW: DELIVERY & PAYMENT INFO */}
      {accountSubView === 'delivery' && (
        <div className="space-y-2.5 rounded-2xl border border-gray-100 bg-white p-4 text-xs text-gray-700 shadow-xs">
          <p className="flex items-start gap-2">
            <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-[#1B7F3B]" />
            <span>
              <strong>Payment Modes:</strong> Pay via UPI (GPay, PhonePe, Paytm) or Cash on
              Delivery / Store Pickup.
            </span>
          </p>
          <p className="flex items-start gap-2">
            <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#1B7F3B]" />
            <span>
              <strong>Delivery Charges:</strong> {config.currencySymbol}
              {config.deliveryCharge} flat fee (FREE on orders {config.currencySymbol}
              {config.freeDeliveryThreshold}+). Minimum order {config.currencySymbol}
              {config.minimumOrder}.
            </span>
          </p>
          <p className="flex items-start gap-2">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#1B7F3B]" />
            <span>
              <strong>Daily Delivery Slots:</strong> {config.timings.deliverySlots.join(' · ')}
            </span>
          </p>
        </div>
      )}

      {/* SUB-VIEW: DAMAGE REPLACEMENT POLICY */}
      {accountSubView === 'policy' && (
        <div className="space-y-2.5 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950">
          <p className="font-extrabold">🛡️ Non-Returnable · Damage Replacement</p>
          <p className="leading-relaxed">
            {config.pdpDefaults?.returnPolicy ||
              'Fresh fruits & vegetables are non-returnable. If an item arrives damaged, bruised, or spoiled, apply for a free replacement from Your Orders within 2 hours of delivery.'}
          </p>
        </div>
      )}

      {/* SUB-VIEW: CONTACT US & RAISE AN ISSUE */}
      {accountSubView === 'support' && (
        <div className="space-y-4">
          <form
            onSubmit={handleSubmitTicket}
            className="space-y-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-xs"
          >
            <h3 className="font-heading text-sm font-extrabold text-[#143D22]">
              Raise an Issue / Message Store
            </h3>

            <div className="flex flex-wrap gap-1.5">
              {SUPPORT_TOPICS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTopic(item)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    topic === item
                      ? 'bg-[#1B7F3B] text-white'
                      : 'border border-gray-200 bg-[#FAFAF7] text-gray-700'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={ticketOrderId}
              onChange={(e) => setTicketOrderId(e.target.value)}
              placeholder="Order ID (optional — e.g. GVB-1223-4012)"
              className="w-full rounded-xl border border-gray-200 bg-[#FAFAF7] px-3 py-2 text-xs focus:border-[#1B7F3B] focus:bg-white focus:outline-none"
            />

            <textarea
              rows={3}
              required
              value={ticketMsg}
              onChange={(e) => setTicketMsg(e.target.value)}
              placeholder="Describe your issue, damaged item, or bulk inquiry..."
              className="w-full rounded-xl border border-gray-200 bg-[#FAFAF7] px-3 py-2 text-xs focus:border-[#1B7F3B] focus:bg-white focus:outline-none"
            />

            {ticketSuccess && (
              <p className="rounded-xl bg-[#E8F5EC] px-3 py-2 text-xs font-bold text-[#1B7F3B]">
                ✓ {ticketSuccess}
              </p>
            )}

            <button
              type="submit"
              disabled={submittingTicket}
              className="w-full rounded-xl bg-[#1B7F3B] py-2.5 text-xs font-extrabold text-white shadow-sm active:scale-95 disabled:opacity-60"
            >
              {submittingTicket ? 'Submitting...' : 'Submit Request'}
            </button>

            {config.email && (
              <p className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-gray-500">
                <Mail className="h-3.5 w-3.5 text-[#1B7F3B]" aria-hidden="true" />
                <span>Email: {config.email}</span>
              </p>
            )}
          </form>

          {/* My Requests */}
          <div className="space-y-2">
            <p className="px-1 text-[11px] font-extrabold tracking-wider text-gray-400 uppercase">
              My Requests ({tickets.length})
            </p>
            {tickets.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-gray-200 bg-white p-5 text-center text-xs text-gray-500">
                No support requests submitted yet.
              </p>
            ) : (
              tickets.map((tk) => (
                <div
                  key={tk.id || tk.ticket_code}
                  className="rounded-2xl border border-gray-100 bg-white p-3.5 text-xs shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-[#143D22]">
                      {tk.ticket_code} · {tk.category}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                        tk.status === 'resolved'
                          ? 'bg-[#E8F5EC] text-[#1B7F3B]'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {tk.status || 'open'}
                    </span>
                  </div>
                  <p className="mt-1 text-gray-600">{tk.message}</p>
                  {tk.owner_reply && (
                    <p className="mt-2 rounded-xl bg-[#F5F7F5] px-2.5 py-1.5 font-semibold text-[#143D22]">
                      Store Reply: {tk.owner_reply}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* SUB-VIEW: FAQs */}
      {accountSubView === 'faq' && (
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white">
          <FaqSection />
        </div>
      )}
    </div>
  );
}
