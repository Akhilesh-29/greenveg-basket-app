// Supabase Edge Function: verify-payment
// Deploy with: supabase functions deploy verify-payment
// Verifies HMAC-SHA256 signature from Razorpay before marking an order as paid.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function hmacSha256Hex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!keySecret || !supabaseUrl || !serviceKey) {
      return new Response(JSON.stringify({ error: 'Server secrets missing.' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { orderId, orderPayload, razorpayOrderId, razorpayPaymentId, razorpaySignature } =
      await req.json();
    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return new Response(
        JSON.stringify({ verified: false, error: 'Missing required payment verification fields.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const expected = await hmacSha256Hex(keySecret, `${razorpayOrderId}|${razorpayPaymentId}`);

    if (expected !== razorpaySignature) {
      return new Response(JSON.stringify({ verified: false, error: 'Invalid payment signature' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(supabaseUrl, serviceKey);
    const now = new Date().toISOString();

    // Look up server-recorded payment_transactions row so total matches server calculation
    const { data: txRow } = await supabase
      .from('payment_transactions')
      .select('amount, customer_id')
      .eq('gateway_order_id', razorpayOrderId)
      .maybeSingle();

    if (orderPayload && typeof orderPayload === 'object') {
      const items = Array.isArray(orderPayload.items)
        ? orderPayload.items.map((item) => ({
            id: item.id,
            sku: item.sku || null,
            name: item.name,
            unit: item.unit,
            price: Number(item.price) || 0,
            quantity: Math.max(1, Number(item.quantity) || 1),
          }))
        : [];

      const { error: orderUpsertError } = await supabase.from('orders').upsert(
        {
          order_id: orderId,
          ...((txRow?.customer_id || orderPayload.customerId)
            ? { customer_id: txRow?.customer_id || orderPayload.customerId }
            : {}),
          customer_name: orderPayload.customerName || '',
          customer_phone: orderPayload.customerPhone || '',
          fulfillment_type: orderPayload.fulfillmentType === 'pickup' ? 'pickup' : 'delivery',
          address_text: orderPayload.addressText || '',
          map_pin: orderPayload.mapPin || '',
          preferred_slot: orderPayload.preferredSlot || '',
          notes: orderPayload.notes || '',
          items,
          subtotal: Number(orderPayload.subtotal) || 0,
          delivery_fee: Number(orderPayload.deliveryFee) || 0,
          estimated_total: Number(txRow?.amount) || Number(orderPayload.estimatedTotal) || 0,
          status: 'pending',
          payment_method: 'online',
          payment_status: 'paid',
          gateway_order_id: razorpayOrderId,
          gateway_payment_id: razorpayPaymentId,
          paid_at: now,
        },
        { onConflict: 'order_id' }
      );

      if (orderUpsertError) {
        return new Response(
          JSON.stringify({
            verified: false,
            error: `Payment verified, but failed to save order: ${orderUpsertError.message}`,
          }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    } else {
      const { error: orderUpdateError } = await supabase
        .from('orders')
        .update({
          payment_status: 'paid',
          gateway_payment_id: razorpayPaymentId,
          paid_at: now,
        })
        .eq('order_id', orderId);

      if (orderUpdateError) {
        console.error('orders update skipped/failed:', orderUpdateError.message);
      }
    }

    const { error: txUpdateError } = await supabase
      .from('payment_transactions')
      .update({
        gateway_payment_id: razorpayPaymentId,
        status: 'captured',
      })
      .eq('gateway_order_id', razorpayOrderId);

    if (txUpdateError) {
      console.error('payment_transactions update failed:', txUpdateError.message);
    }

    return new Response(JSON.stringify({ verified: true, paidAt: now }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err?.message || 'Verification failed' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
