import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { PushNotifications } from '@capacitor/push-notifications';

const STATUS_MESSAGES = {
  confirmed: {
    title: 'Order Confirmed',
    body: 'Our store accepted your order {orderId}.',
  },
  packing: {
    title: 'Packing Fresh Produce',
    body: 'We are handpicking items for {orderId}.',
  },
  out_for_delivery: {
    title: 'Out for Delivery!',
    body: 'Your order {orderId} is on the way.',
  },
  delivered: {
    title: 'Order Delivered',
    body: 'Order {orderId} delivered. Enjoy your fresh produce!',
  },
  cancelled: {
    title: 'Order Cancelled',
    body: 'Order {orderId} has been cancelled.',
  },
};

/**
 * Registers for native Local + Push notifications (FCM on Android when google-services.json is added).
 * Invokes `onToken(token)` when an FCM device token is issued.
 */
export function initPushNotifications(onToken) {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  let regListener = null;

  (async () => {
    try {
      await LocalNotifications.requestPermissions().catch(() => {});
    } catch {
      // Ignore on unsupported devices
    }

    try {
      const perm = await PushNotifications.checkPermissions();
      let receive = perm.receive;
      if (receive === 'prompt') {
        const req = await PushNotifications.requestPermissions();
        receive = req.receive;
      }
      if (receive !== 'granted') return;

      regListener = await PushNotifications.addListener('registration', (token) => {
        if (token?.value) {
          onToken?.(token.value);
        }
      });

      await PushNotifications.register();
    } catch {
      // Ignore if Firebase google-services.json is not yet present
    }
  })();

  return () => {
    regListener?.remove?.();
  };
}

/**
 * Fires an immediate Android/iOS local notification when an active order status changes.
 */
export async function notifyOrderStatusChange(orderId, status) {
  if (!Capacitor.isNativePlatform()) return;
  const template = STATUS_MESSAGES[status];
  if (!template) return;

  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          id: Math.floor(Date.now() % 2147483647),
          title: template.title,
          body: template.body.replace('{orderId}', orderId),
          schedule: { at: new Date(Date.now() + 100) },
        },
      ],
    });
  } catch {
    // Ignore if notification permission is denied
  }
}
