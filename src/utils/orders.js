import { createClient } from '@supabase/supabase-js';
import config from '../config';

let supabaseClient = null;

export function isSupabaseConfigured() {
  return Boolean(config.supabase?.url?.trim() && config.supabase?.anonKey?.trim());
}

export function getSupabase() {
  if (!isSupabaseConfigured()) return null;
  if (!supabaseClient) {
    supabaseClient = createClient(config.supabase.url.trim(), config.supabase.anonKey.trim());
  }
  return supabaseClient;
}

export const ORDER_STATUS_STEPS = [
  { key: 'pending', label: 'Order Placed', desc: 'Waiting for store confirmation' },
  { key: 'confirmed', label: 'Confirmed', desc: 'Store accepted your order' },
  { key: 'packing', label: 'Packing Fresh', desc: 'Handpicking your items' },
  { key: 'out_for_delivery', label: 'Out for Delivery', desc: 'Rider is on the way' },
  { key: 'delivered', label: 'Delivered', desc: 'Enjoy your fresh produce!' },
];

export const PICKUP_STATUS_STEPS = [
  { key: 'pending', label: 'Order Placed', desc: 'Received at store' },
  { key: 'confirmed', label: 'Confirmed', desc: 'Store accepted your pickup' },
  { key: 'packing', label: 'Packing Fresh', desc: 'Handpicking your items' },
  { key: 'out_for_delivery', label: 'Ready at Counter', desc: 'Bag sealed & waiting for you' },
  { key: 'delivered', label: 'Picked Up', desc: 'Enjoy your fresh produce!' },
];

export const ORDER_STATUS_BADGE = {
  pending: { label: 'Order Placed', bg: 'bg-amber-100', text: 'text-amber-800' },
  confirmed: { label: 'Confirmed', bg: 'bg-blue-100', text: 'text-blue-800' },
  packing: { label: 'Packing Fresh', bg: 'bg-purple-100', text: 'text-purple-800' },
  out_for_delivery: { label: 'Out for Delivery', bg: 'bg-emerald-100', text: 'text-emerald-800' },
  delivered: { label: 'Delivered', bg: 'bg-[#E8F5EC]', text: 'text-[#1B7F3B]' },
  cancelled: { label: 'Cancelled', bg: 'bg-red-100', text: 'text-red-700' },
};

export const PAYMENT_STATUS_BADGE = {
  paid: { label: 'Paid Online ✓', bg: 'bg-[#E8F5EC]', text: 'text-[#1B7F3B]' },
  pending: { label: 'Pay on Delivery / Pickup', bg: 'bg-amber-100', text: 'text-amber-800' },
  failed: { label: 'Payment Failed', bg: 'bg-red-100', text: 'text-red-700' },
  refunded: { label: 'Refunded', bg: 'bg-gray-100', text: 'text-gray-700' },
};

/**
 * Inserts a new order into Supabase and returns the created row.
 */
export async function createInAppOrder(order) {
  const client = getSupabase();
  if (!client) {
    throw new Error('Supabase is not configured yet.');
  }

  const payload = {
    order_id: order.orderId,
    ...(order.customerId ? { customer_id: order.customerId } : {}),
    customer_name: order.customerName,
    customer_phone: order.customerPhone,
    fulfillment_type: order.fulfillmentType,
    address_text: order.addressText || '',
    map_pin: order.mapPin || '',
    preferred_slot: order.preferredSlot || '',
    notes: order.notes || '',
    items: order.items.map((item) => ({
      id: item.id,
      sku: item.sku || null,
      name: item.name,
      unit: item.unit,
      price: item.price,
      quantity: item.quantity,
    })),
    subtotal: order.subtotal,
    delivery_fee: order.deliveryFee,
    estimated_total: order.estimatedTotal,
    status: 'pending',
    payment_method: order.paymentMethod || 'cod',
    payment_status: order.paymentStatus || 'pending',
    ...(order.gatewayOrderId ? { gateway_order_id: order.gatewayOrderId } : {}),
    ...(order.gatewayPaymentId ? { gateway_payment_id: order.gatewayPaymentId } : {}),
    ...(order.paidAt ? { paid_at: order.paidAt } : {}),
  };

  const { data, error } = await client
    .from('orders')
    .upsert(payload, { onConflict: 'order_id' })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Fetches live statuses for a list of local order IDs.
 */
export async function fetchOrdersByIds(orderIds) {
  const client = getSupabase();
  if (!client || !orderIds || orderIds.length === 0) return [];

  const { data, error } = await client
    .from('orders')
    .select('*')
    .in('order_id', orderIds)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/**
 * Maps a Supabase `orders` row into the local orderHistory shape.
 */
export function mapSupabaseOrderToHistory(row) {
  return {
    orderId: row.order_id,
    createdAt: row.created_at,
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: Number(row.subtotal) || 0,
    deliveryFee: Number(row.delivery_fee) || 0,
    estimatedTotal: Number(row.estimated_total) || 0,
    fulfillmentType: row.fulfillment_type || 'delivery',
    preferredSlot: row.preferred_slot || '',
    status: row.status || 'pending',
    paymentMethod: row.payment_method || 'cod',
    paymentStatus: row.payment_status || 'pending',
    addressText: row.address_text || '',
    mapPin: row.map_pin || '',
  };
}

/**
 * Fetches recent orders for the logged-in customer (by customer_id or phone)
 * so multi-day order history persists across app updates/reinstalls.
 */
export async function fetchCustomerOrders({ customerId, phone, limit = 30 }) {
  const client = getSupabase();
  if (!client) return [];

  const filters = [];
  if (customerId) {
    filters.push(`customer_id.eq.${customerId}`);
  }
  const digits = String(phone || '').replace(/\D/g, '').slice(-10);
  if (digits.length === 10) {
    filters.push(`customer_phone.eq.${digits}`);
    filters.push(`customer_phone.eq.+91${digits}`);
  }
  if (filters.length === 0) return [];

  const { data, error } = await client
    .from('orders')
    .select('*')
    .or(filters.join(','))
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data || []).map(mapSupabaseOrderToHistory);
}

/**
 * Fetches all recent orders for the Owner Dashboard.
 */
export async function fetchAllOrders(limit = 50) {
  const client = getSupabase();
  if (!client) return [];

  const { data, error } = await client
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data || [];
}

/**
 * Updates an order's status from the Owner Dashboard.
 */
export async function updateOrderStatus(orderId, status) {
  const client = getSupabase();
  if (!client) throw new Error('Supabase is not configured yet.');

  const { data, error } = await client
    .from('orders')
    .update({ status })
    .eq('order_id', orderId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Subscribes to real-time INSERT/UPDATE events on the orders table.
 * Returns an unsubscribe function.
 */
export function subscribeToOrders(onChange) {
  const client = getSupabase();
  if (!client) return () => {};

  try {
    const channel = client
      .channel(`orders-realtime-${Date.now()}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload) => onChange(payload)
      )
      .subscribe();

    return () => {
      try {
        client.removeChannel(channel);
      } catch {
        // Ignore cleanup errors
      }
    };
  } catch {
    return () => {};
  }
}

/**
 * Fetches assigned rider info, live GPS coordinates, and 4-digit delivery PIN
 * for an active out_for_delivery order via the scoped RPC.
 */
export async function fetchActiveOrderRider(orderId) {
  const client = getSupabase();
  if (!client || !orderId) return null;

  const { data, error } = await client.rpc('get_active_order_rider', {
    p_order_id: orderId,
  });

  if (error) return null;
  if (Array.isArray(data)) return data[0] || null;
  return data || null;
}

/**
 * Subscribes to live location updates for a specific rider (authenticated customers).
 */
export function subscribeToRiderLocation(riderId, onUpdate) {
  const client = getSupabase();
  if (!client || !riderId) return () => {};

  try {
    const channel = client
      .channel(`rider-track-${riderId}-${Date.now()}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'riders',
          filter: `id=eq.${riderId}`,
        },
        (payload) => {
          if (payload.new) onUpdate?.(payload.new);
        }
      )
      .subscribe();

    return () => {
      try {
        client.removeChannel(channel);
      } catch {
        // Ignore cleanup errors
      }
    };
  } catch {
    return () => {};
  }
}
