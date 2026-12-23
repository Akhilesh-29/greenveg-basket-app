// Supabase Edge Function: razorpay-webhook
// Deploy with: supabase functions deploy razorpay-webhook --no-verify-jwt
// Handles server-to-server payment.captured & payment.failed events from Razorpay.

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
  try {
    const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!webhookSecret || !supabaseUrl || !serviceKey) {
      return new Response('Missing secrets', { status: 500 });
    }

    const rawBody = await req.text();
    const sig = req.headers.get('x-razorpay-signature') || '';
    const expected = await hmacSha256Hex(webhookSecret, rawBody);

    if (expected !== sig) {
      return new Response('Invalid signature', { status: 401 });
    }

    const event = JSON.parse(rawBody);
    const payment = event?.payload?.payment?.entity;
    const gatewayOrderId = payment?.order_id;
    const gatewayPaymentId = payment?.id;

    if (!gatewayOrderId) {
      return new Response('Ignored', { status: 200 });
    }

    const supabase = createClient(supabaseUrl, serviceKey);

    if (event.event === 'payment.captured') {
      await supabase
        .from('orders')
        .update({
          payment_status: 'paid',
          gateway_payment_id: gatewayPaymentId || '',
          paid_at: new Date().toISOString(),
        })
        .eq('gateway_order_id', gatewayOrderId);

      await supabase
        .from('payment_transactions')
        .update({
          gateway_payment_id: gatewayPaymentId || '',
          status: 'captured',
          method: payment?.method || '',
          raw_event: event,
        })
        .eq('gateway_order_id', gatewayOrderId);
    } else if (event.event === 'payment.failed') {
      await supabase
        .from('orders')
        .update({ payment_status: 'failed' })
        .eq('gateway_order_id', gatewayOrderId);

      await supabase
        .from('payment_transactions')
        .update({
          gateway_payment_id: gatewayPaymentId || '',
          status: 'failed',
          method: payment?.method || '',
          raw_event: event,
        })
        .eq('gateway_order_id', gatewayOrderId);
    }

    return new Response('OK', { status: 200 });
  } catch (err) {
    return new Response(err?.message || 'Webhook error', { status: 500 });
  }
});
