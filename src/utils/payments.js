import config from '../config';
import { getSupabase, isSupabaseConfigured } from './orders';

const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

export function isOnlinePaymentConfigured() {
  return Boolean(isSupabaseConfigured() && config.razorpay?.keyId?.trim());
}

function loadRazorpayScript() {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

/**
 * Runs the 3-step secure Razorpay checkout flow:
 * 1. Server creates Razorpay order & calculates verified total (`create-payment-order`)
 * 2. Opens Razorpay Checkout (UPI / Cards / Netbanking)
 * 3. Server verifies HMAC-SHA256 signature (`verify-payment`)
 */
export async function startRazorpayCheckout(orderPayload) {
  const client = getSupabase();
  if (!client) {
    throw new Error('Supabase is not configured yet.');
  }

  const { data: orderData, error: createErr } = await client.functions.invoke(
    'create-payment-order',
    { body: orderPayload }
  );

  if (createErr || !orderData?.razorpayOrderId) {
    throw new Error(
      orderData?.error ||
        createErr?.message ||
        'Could not initialize online payment. Please use Pay on Delivery.'
    );
  }

  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    throw new Error('Could not load Razorpay checkout. Check your internet connection.');
  }

  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay({
      key: orderData.keyId || config.razorpay.keyId,
      amount: orderData.amount,
      currency: orderData.currency || 'INR',
      name: config.businessName,
      description: `Order ${orderPayload.orderId}`,
      order_id: orderData.razorpayOrderId,
      prefill: {
        name: orderPayload.customerName || '',
        contact: orderPayload.customerPhone ? `+91${orderPayload.customerPhone}` : '',
      },
      theme: { color: '#1B7F3B' },
      modal: {
        ondismiss: () => reject(new Error('Payment cancelled.')),
      },
      handler: async (response) => {
        try {
          const { data: verifyData, error: verifyErr } = await client.functions.invoke(
            'verify-payment',
            {
              body: {
                orderId: orderPayload.orderId,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              },
            }
          );

          if (verifyErr || !verifyData?.verified) {
            reject(
              new Error(
                verifyData?.error ||
                  'Payment verification pending. Check Your Orders in a moment.'
              )
            );
            return;
          }

          resolve({
            paymentId: response.razorpay_payment_id,
            razorpayOrderId: response.razorpay_order_id,
            estimatedTotal: orderData.estimatedTotal,
          });
        } catch (err) {
          reject(err);
        }
      },
    });

    rzp.on('payment.failed', (resp) => {
      reject(new Error(resp?.error?.description || 'Payment failed. Please try again.'));
    });

    try {
      rzp.open();
    } catch (openErr) {
      reject(new Error(openErr?.message || 'Could not open Razorpay checkout.'));
    }
  });
}
