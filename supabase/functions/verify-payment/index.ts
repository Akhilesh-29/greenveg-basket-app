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

    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = await req.json();
    const expected = await hmacSha256Hex(keySecret, `${razorpayOrderId}|${razorpayPaymentId}`);

    if (expected !== razorpaySignature) {
      return new Response(JSON.stringify({ verified: false, error: 'Invalid payment signature' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(supabaseUrl, serviceKey);
    const now = new Date().toISOString();

    const { error: orderUpdateError } = await supabase
      .from('orders')
      .update({
        payment_status: 'paid',
        gateway_payment_id: razorpayPaymentId,
        paid_at: now,
      })
      .eq('order_id', orderId);

    if (orderUpdateError) {
      return new Response(
        JSON.stringify({ verified: false, error: `Failed to update order: ${orderUpdateError.message}` }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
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
