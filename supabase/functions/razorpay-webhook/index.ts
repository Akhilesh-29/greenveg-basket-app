// Supabase Edge Function: razorpay-webhook
// Deploy with: npx supabase functions deploy razorpay-webhook --no-verify-jwt
// Secret required: RAZORPAY_WEBHOOK_SECRET (plus built-in SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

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
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  try {
    const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!webhookSecret || !supabaseUrl || !serviceKey) {
      return new Response(JSON.stringify({ error: 'Webhook secrets missing.' }), { status: 500 });
    }

    const signature = req.headers.get('x-razorpay-signature') || '';
    const rawBody = await req.text();
    const expected = await hmacSha256Hex(webhookSecret, rawBody);

    if (!signature || expected !== signature) {
      return new Response(JSON.stringify({ error: 'Invalid webhook signature' }), { status: 401 });
    }

    const event = JSON.parse(rawBody);
    const eventType = event?.event;
    if (
      eventType !== 'payment.captured' &&
      eventType !== 'order.paid' &&
      eventType !== 'payment_link.paid'
    ) {
      return new Response(JSON.stringify({ ok: true, ignored: eventType }), { status: 200 });
    }

    const paymentEntity = event?.payload?.payment?.entity;
    const paymentLinkEntity = event?.payload?.payment_link?.entity;
    const razorpayOrderId = paymentEntity?.order_id;
    const razorpayPaymentId = paymentEntity?.id;
    const orderId = paymentLinkEntity?.notes?.order_id || paymentEntity?.notes?.order_id;
    const isPodQr = paymentLinkEntity?.notes?.pod_mode === 'upi_qr';

    if (!razorpayPaymentId || (!razorpayOrderId && !orderId)) {
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }

    const supabase = createClient(supabaseUrl, serviceKey);
    const now = new Date().toISOString();

    if (razorpayOrderId) {
      await supabase
        .from('payment_transactions')
        .update({
          gateway_payment_id: razorpayPaymentId,
          status: 'captured',
        })
        .eq('gateway_order_id', razorpayOrderId);
    }

    if (orderId) {
      await supabase
        .from('orders')
        .update({
          payment_status: 'paid',
          gateway_payment_id: razorpayPaymentId,
          paid_at: now,
          ...(isPodQr
            ? {
                pod_collection_mode: 'upi_qr',
                pod_upi_ref: razorpayPaymentId,
                cod_collected_amount: 0,
                cod_settled: true,
                cod_settled_at: now,
              }
            : {}),
        })
        .eq('order_id', orderId);
    }

    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err?.message || 'Webhook error' }), {
      status: 500,
    });
  }
});
