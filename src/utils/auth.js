import { getSupabase } from './orders';

/**
 * Formats a 10-digit Indian mobile number to E.164 (+91XXXXXXXXXX).
 */
export function normalizeIndianPhone(input) {
  const digits = String(input || '').replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (String(input || '').trim().startsWith('+')) return String(input).trim();
  return `+91${digits}`;
}

export async function checkPhoneRegistered(phoneInput) {
  const client = getSupabase();
  if (!client) return false;
  try {
    const normalized = normalizeIndianPhone(phoneInput);
    const { data, error } = await client.rpc('phone_exists', {
      phone_input: normalized,
    });
    if (error) return false;
    return Boolean(data);
  } catch {
    return false;
  }
}

export async function sendPhoneOtp(phoneInput) {
  const client = getSupabase();
  if (!client) throw new Error('Supabase is not configured.');

  const phone = normalizeIndianPhone(phoneInput);
  const { error } = await client.auth.signInWithOtp({ phone });
  if (error) throw error;
  return phone;
}

export function phoneToAuthEmail(phoneInput) {
  const normalized = normalizeIndianPhone(phoneInput).replace(/\D/g, '');
  return `${normalized}@customer.greenvegbasket.in`;
}

export async function signUpWithPhonePin(phoneInput, pin, fullName = '') {
  const client = getSupabase();
  if (!client) throw new Error('Supabase is not configured.');

  const phone = normalizeIndianPhone(phoneInput);
  const email = phoneToAuthEmail(phoneInput);
  const { data, error } = await client.auth.signUp({
    email,
    password: String(pin || '').trim(),
    options: {
      data: {
        phone,
        full_name: String(fullName || '').trim(),
      },
    },
  });
  if (error) {
    const msg = String(error.message || '').toLowerCase();
    if (msg.includes('already registered') || msg.includes('already been registered')) {
      throw new Error('An account already exists with this mobile number. Please Sign In.');
    }
    throw error;
  }
  if (!data?.session) {
    throw new Error(
      "Email confirmation is enabled in Supabase. Turn OFF 'Confirm email' under Authentication → Providers → Email."
    );
  }
  return data;
}

export async function signInWithPhonePin(phoneInput, pin) {
  const client = getSupabase();
  if (!client) throw new Error('Supabase is not configured.');

  const email = phoneToAuthEmail(phoneInput);
  const { data, error } = await client.auth.signInWithPassword({
    email,
    password: String(pin || '').trim(),
  });
  if (error) {
    const msg = String(error.message || '').toLowerCase();
    if (msg.includes('invalid login credentials')) {
      throw new Error('Incorrect mobile number or 6-digit PIN.');
    }
    throw error;
  }
  return data;
}

export async function verifyPhoneOtp(phoneInput, token) {
  const client = getSupabase();
  if (!client) throw new Error('Supabase is not configured.');

  const phone = normalizeIndianPhone(phoneInput);
  const { data, error } = await client.auth.verifyOtp({
    phone,
    token: String(token || '').trim(),
    type: 'sms',
  });
  if (error) throw error;
  return data;
}

export async function getCurrentSession() {
  const client = getSupabase();
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data?.session || null;
}

export function onAuthStateChange(callback) {
  const client = getSupabase();
  if (!client) return () => {};
  const { data } = client.auth.onAuthStateChange((_event, session) => {
    callback(session || null);
  });
  return () => data?.subscription?.unsubscribe?.();
}

export async function signOutCustomer() {
  const client = getSupabase();
  if (!client) return;
  await client.auth.signOut();
}

/**
 * Upserts the logged-in customer's name, phone, and optional FCM token in Supabase.
 */
export async function syncCustomerProfileToCloud(userId, { name, phone, fcmToken, wishlist }) {
  const client = getSupabase();
  if (!client || !userId) return;

  const updates = {
    id: userId,
    updated_at: new Date().toISOString(),
  };
  if (name !== undefined) updates.name = name;
  if (phone !== undefined) updates.phone = phone;
  if (fcmToken !== undefined) updates.fcm_token = fcmToken;
  if (wishlist !== undefined) updates.wishlist = wishlist;

  await client.from('customers').upsert(updates, { onConflict: 'id' });
}

/**
 * Fetches the logged-in customer's profile and saved addresses from Supabase.
 */
export async function fetchCloudCustomerData(userId) {
  const client = getSupabase();
  if (!client || !userId) return null;

  const [{ data: customer }, { data: addresses }] = await Promise.all([
    client.from('customers').select('*').eq('id', userId).maybeSingle(),
    client
      .from('customer_addresses')
      .select('*')
      .eq('customer_id', userId)
      .order('created_at', { ascending: true }),
  ]);

  const mappedAddresses = (addresses || []).map((a) => ({
    id: a.id,
    label: a.label,
    house: a.house,
    street: a.street,
    area: a.area,
    mapPin: a.map_pin,
    isDefault: a.is_default,
  }));

  const defaultAddr = mappedAddresses.find((a) => a.isDefault) || mappedAddresses[0];

  return {
    name: customer?.name || '',
    phone: customer?.phone || '',
    wishlist: Array.isArray(customer?.wishlist) ? customer.wishlist : [],
    addresses: mappedAddresses,
    defaultAddressId: defaultAddr?.id || null,
  };
}

/**
 * Saves or updates a customer address in Supabase.
 */
export async function upsertCloudAddress(userId, addr, isDefault = false) {
  const client = getSupabase();
  if (!client || !userId || !addr?.id) return;

  if (isDefault) {
    await client
      .from('customer_addresses')
      .update({ is_default: false })
      .eq('customer_id', userId);
  }

  await client.from('customer_addresses').upsert(
    {
      id: addr.id,
      customer_id: userId,
      label: addr.label || 'Home',
      house: addr.house || '',
      street: addr.street || '',
      area: addr.area || '',
      map_pin: addr.mapPin || '',
      is_default: isDefault,
    },
    { onConflict: 'id' }
  );
}

/**
 * Deletes a saved address from Supabase.
 */
export async function deleteCloudAddress(userId, addressId) {
  const client = getSupabase();
  if (!client || !userId || !addressId) return;

  await client
    .from('customer_addresses')
    .delete()
    .eq('id', addressId)
    .eq('customer_id', userId);
}

/**
 * Fetches past orders belonging to the logged-in customer.
 */
export async function fetchCustomerCloudOrders(userId) {
  const client = getSupabase();
  if (!client || !userId) return [];

  const { data, error } = await client
    .from('orders')
    .select('*')
    .eq('customer_id', userId)
    .order('created_at', { ascending: false })
    .limit(20);

  if (error || !data) return [];

  return data.map((row) => ({
    orderId: row.order_id,
    createdAt: row.created_at,
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: Number(row.subtotal) || 0,
    deliveryFee: Number(row.delivery_fee) || 0,
    estimatedTotal: Number(row.estimated_total) || 0,
    fulfillmentType: row.fulfillment_type,
    preferredSlot: row.preferred_slot || '',
    status: row.status || 'pending',
    addressText: row.address_text || '',
  }));
}
