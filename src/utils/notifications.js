import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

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
  rider_arrived: {
    title: 'Rider Has Arrived!',
    body: 'Your delivery partner is at your gate for {orderId}. Share your 4-digit PIN.',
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
 * Requests Android/iOS Local Notification permission safely.
 * Note: Remote FCM push notifications will be enabled once Firebase google-services.json is added.
 */
export function initPushNotifications() {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  (async () => {
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display === 'prompt') {
        await LocalNotifications.requestPermissions();
      }
    } catch {
      // Ignore on unsupported devices
    }
  })();

  return () => {};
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
