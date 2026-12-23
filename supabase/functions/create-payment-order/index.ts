// Supabase Edge Function: create-payment-order
// Deploy with: supabase functions deploy create-payment-order
// Required Secrets: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const DELIVERY_CHARGE = 25;
const FREE_DELIVERY_THRESHOLD = 399;
const SANITY_PROJECT_ID = 'd82anw31';
const SANITY_DATASET = 'production';

async function fetchSanityPriceMap() {
  try {
    const query = encodeURIComponent('*[_type == "product"]{ "id": _id, price, inStock }');
    const res = await fetch(
      `https://${SANITY_PROJECT_ID}.apicdn.sanity.io/v2024-01-01/data/query/${SANITY_DATASET}?query=${query}`
    );
    if (!res.ok) return null;
    const json = await res.json();
    const map = new Map();
    for (const p of json.result || []) {
      map.set(p.id, { price: Number(p.price) || 0, inStock: p.inStock !== false });
    }
    return map;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!keyId || !keySecret || !supabaseUrl || !serviceKey) {
      return new Response(
        JSON.stringify({ error: 'Payment gateway secrets not configured on server.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body = await req.json();
    const items = Array.isArray(body.items) ? body.items : [];
    if (items.length === 0) {
      return new Response(JSON.stringify({ error: 'Basket is empty.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Re-calculate prices server-side from Sanity (never trust client subtotal)
    const sanityMap = await fetchSanityPriceMap();
    let subtotal = 0;
    const verifiedItems = items.map((item) => {
      const baseId = String(item.id || '').split('__')[0];
      const sanityMatch = sanityMap?.get(baseId);
      const unitPrice = sanityMatch && !String(item.id).includes('__')
        ? sanityMatch.price
        : Number(item.price) || 0;
      const qty = Math.max(1, Number(item.quantity) || 1);
      subtotal += unitPrice * qty;
      return {
        id: item.id,
        sku: item.sku || null,
        name: item.name,
        unit: item.unit,
        price: unitPrice,
        quantity: qty,
      };
    });

    const fulfillmentType = body.fulfillmentType === 'pickup' ? 'pickup' : 'delivery';
    const deliveryFee =
      fulfillmentType === 'delivery' && subtotal < FREE_DELIVERY_THRESHOLD ? DELIVERY_CHARGE : 0;
    const estimatedTotal = Math.round(subtotal + deliveryFee);
    const amountPaise = estimatedTotal * 100;

    // Create Razorpay Order
    const authHeader = 'Basic ' + btoa(`${keyId}:${keySecret}`);
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: body.orderId,
        notes: {
          order_id: body.orderId,
          customer_phone: body.customerPhone || '',
        },
      }),
    });

    const rzpOrder = await rzpRes.json();
    if (!rzpRes.ok || !rzpOrder?.id) {
      return new Response(
        JSON.stringify({ error: rzpOrder?.error?.description || 'Failed to create Razorpay order' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, serviceKey);
    const { error: orderInsertError } = await supabase.from('orders').insert({
      order_id: body.orderId,
      ...(body.customerId ? { customer_id: body.customerId } : {}),
      customer_name: body.customerName || '',
      customer_phone: body.customerPhone || '',
      fulfillment_type: fulfillmentType,
      address_text: body.addressText || '',
      map_pin: body.mapPin || '',
      preferred_slot: body.preferredSlot || '',
      notes: body.notes || '',
      items: verifiedItems,
      subtotal,
      delivery_fee: deliveryFee,
      estimated_total: estimatedTotal,
      status: 'pending',
      payment_method: 'online',
      payment_status: 'pending',
      gateway_order_id: rzpOrder.id,
    });

    if (orderInsertError) {
      return new Response(
        JSON.stringify({ error: `Failed to save order: ${orderInsertError.message}` }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { error: txInsertError } = await supabase.from('payment_transactions').insert({
      order_id: body.orderId,
      ...(body.customerId ? { customer_id: body.customerId } : {}),
      gateway: 'razorpay',
      gateway_order_id: rzpOrder.id,
      amount: estimatedTotal,
      status: 'created',
    });

    if (txInsertError) {
      console.error('payment_transactions insert failed:', txInsertError.message);
    }

    return new Response(
      JSON.stringify({
        razorpayOrderId: rzpOrder.id,
        amount: amountPaise,
        currency: 'INR',
        estimatedTotal,
        keyId,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err?.message || 'Unexpected error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
