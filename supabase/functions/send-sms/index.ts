import { Webhook } from 'https://esm.sh/standardwebhooks@1.0.0';

/**
 * Supabase Auth "Send SMS" Hook Edge Function.
 * Handles Phone OTP delivery without requiring Twilio credentials during testing.
 * Plug in an Indian SMS gateway (MSG91 / Fast2SMS) here when launching to production.
 */
Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const rawBody = await req.text();
    const hookSecret = Deno.env.get('SEND_SMS_HOOK_SECRET');

    let payload: { user?: { phone?: string }; sms?: { otp?: string } };
    if (hookSecret) {
      const cleanSecret = hookSecret.replace('v1,whsec_', '');
      const wh = new Webhook(cleanSecret);
      const headers = Object.fromEntries(req.headers);
      payload = wh.verify(rawBody, headers) as typeof payload;
    } else {
      payload = JSON.parse(rawBody);
    }

    const phone = String(payload?.user?.phone || '');
    const maskedPhone = phone.length > 4 ? `***${phone.slice(-4)}` : '***';
    const otp = String(payload?.sms?.otp || '');
    if (Deno.env.get('DEV_LOG_OTP') === 'true' && otp) {
      console.log(`[send-sms][DEV] OTP for ${maskedPhone}: ${otp}`);
    } else {
      console.log(`[send-sms] Handled OTP request for ${maskedPhone}`);
    }

    // Note: For production public launch, send `payload.sms.otp` via MSG91 / Fast2SMS here.
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[send-sms] Error:', err instanceof Error ? err.message : String(err));
    return new Response(
      JSON.stringify({
        error: {
          http_code: 400,
          message: 'Invalid Send SMS hook payload',
        },
      }),
      {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
});
