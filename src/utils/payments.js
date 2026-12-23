import { Capacitor } from '@capacitor/core';
import { Checkout } from 'capacitor-razorpay';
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

async function extractFunctionError(data, error, fallback) {
  if (data?.error) return data.error;
  if (error?.context && typeof error.context.json === 'function') {
    try {
      const errBody = await error.context.json();
      if (errBody?.error) return errBody.error;
    } catch {
      // Ignore parse failure
    }
  }
  return error?.message || fallback;
}

async function verifyRazorpayPayment(client, orderPayload, rzpResponse) {
  const { data: verifyData, error: verifyErr } = await client.functions.invoke('verify-payment', {
    body: {
      orderId: orderPayload.orderId,
      orderPayload,
      razorpayOrderId: rzpResponse.razorpay_order_id,
      razorpayPaymentId: rzpResponse.razorpay_payment_id,
      razorpaySignature: rzpResponse.razorpay_signature,
    },
  });

  if (verifyErr || !verifyData?.verified) {
    throw new Error(
      await extractFunctionError(
        verifyData,
        verifyErr,
        'Payment verification pending. Check Your Orders in a moment.'
      )
    );
  }
}

/**
 * Runs the 3-step secure Razorpay checkout flow:
 * 1. Server creates Razorpay order & calculates verified total (`create-payment-order`)
 * 2. Opens native Razorpay Android SDK on device (or checkout.js on web)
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
      await extractFunctionError(
        orderData,
        createErr,
        'Could not initialize online payment. Please use Pay on Delivery.'
      )
    );
  }

  const checkoutKey = orderData.keyId || config.razorpay.keyId;
  const prefill = {
    name: orderPayload.customerName || '',
    contact: orderPayload.customerPhone ? `+91${orderPayload.customerPhone}` : '',
  };

  // Native Android / iOS SDK (supports GPay, PhonePe, Paytm UPI Intent & bank OTPs natively)
  if (Capacitor.isNativePlatform()) {
    let rawResult;
    try {
      rawResult = await Checkout.open({
        key: checkoutKey,
        amount: String(orderData.amount),
        currency: orderData.currency || 'INR',
        name: config.businessName,
        description: `Order ${orderPayload.orderId}`,
        order_id: orderData.razorpayOrderId,
        prefill,
        theme: { color: '#1B7F3B' },
      });
    } catch (err) {
      let msg = err?.message || 'Payment cancelled or failed.';
      try {
        const parsedErr = typeof err?.message === 'string' ? JSON.parse(err.message) : null;
        if (parsedErr?.description) msg = parsedErr.description;
      } catch {
        // Keep original message
      }
      throw new Error(msg);
    }

    const parsedResponse =
      typeof rawResult?.response === 'string'
        ? JSON.parse(rawResult.response)
        : rawResult?.response || {};

    await verifyRazorpayPayment(client, orderPayload, parsedResponse);
    return {
      paymentId: parsedResponse.razorpay_payment_id,
      razorpayOrderId: parsedResponse.razorpay_order_id,
      estimatedTotal: orderData.estimatedTotal,
    };
  }

  // Web fallback
  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    throw new Error('Could not load Razorpay checkout. Check your internet connection.');
  }

  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay({
      key: checkoutKey,
      amount: orderData.amount,
      currency: orderData.currency || 'INR',
      name: config.businessName,
      description: `Order ${orderPayload.orderId}`,
      order_id: orderData.razorpayOrderId,
      prefill,
      theme: { color: '#1B7F3B' },
      modal: {
        ondismiss: () => reject(new Error('Payment cancelled.')),
      },
      handler: async (response) => {
        try {
          await verifyRazorpayPayment(client, orderPayload, response);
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
