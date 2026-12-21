import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';

/**
 * Registers for native push notifications (FCM on Android) and invokes
 * `onToken(token)` when a device token is issued.
 * Fails silently if Firebase (google-services.json) is not configured yet.
 */
export function initPushNotifications(onToken) {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  let regListener = null;

  (async () => {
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
