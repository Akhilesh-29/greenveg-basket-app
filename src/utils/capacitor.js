import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';

/**
 * Triggers a subtle native tactile tap on Android/iOS (no-op on web).
 */
export function triggerLightHaptic() {
  if (!Capacitor.isNativePlatform()) return;
  Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
}

const NATIVE_SCHEME_PREFIXES = ['tel:', 'mailto:', 'sms:', 'geo:', 'whatsapp:'];

/**
 * Determines whether a URL should be handed off to a native app / system browser
 * rather than loaded inside the Capacitor WebView.
 */
function isExternalNativeUrl(href) {
  if (!href || href.startsWith('#')) return false;

  const lower = href.toLowerCase();
  if (NATIVE_SCHEME_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
    return true;
  }

  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    try {
      const targetUrl = new URL(href);
      return targetUrl.origin !== window.location.origin;
    } catch {
      return false;
    }
  }

  return false;
}

/**
 * Opens an external URL in the native Android/iOS app (WhatsApp, Phone, Maps, or Browser).
 */
export function openExternalUrl(href) {
  if (!href) return;
  const lower = href.toLowerCase();

  if (NATIVE_SCHEME_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
    window.location.href = href;
    return;
  }

  window.open(href, '_system', 'noopener,noreferrer');
}

function applyStatusBarTheme() {
  const isDarkMode = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  StatusBar.setStyle({ style: isDarkMode ? Style.Dark : Style.Light }).catch(() => {});
  if (isDarkMode) {
    StatusBar.setBackgroundColor({ color: '#062315' }).catch(() => {});
  }
}

/**
 * Initializes Capacitor native integrations (StatusBar, SplashScreen, external link routing).
 * Safe to call on web — no-ops when not running inside a native container.
 * Returns a cleanup function.
 */
export function initCapacitor({ onResume, onBackButton } = {}) {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  applyStatusBarTheme();
  SplashScreen.hide().catch(() => {});

  const colorSchemeQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
  const handleColorSchemeChange = () => applyStatusBarTheme();
  colorSchemeQuery?.addEventListener?.('change', handleColorSchemeChange);

  const handleDocumentClick = (event) => {
    const anchor = event.target?.closest?.('a[href]');
    if (!anchor) return;

    const href = anchor.getAttribute('href');
    if (!isExternalNativeUrl(href)) return;

    event.preventDefault();
    openExternalUrl(href);
  };

  document.addEventListener('click', handleDocumentClick, true);

  let stateHandle = null;
  CapApp.addListener('appStateChange', ({ isActive }) => {
    if (isActive) {
      applyStatusBarTheme();
      onResume?.();
    }
  }).then((handle) => {
    stateHandle = handle;
  });

  let backListenerHandle = null;
  if (onBackButton) {
    CapApp.addListener('backButton', () => {
      const handled = onBackButton();
      if (!handled) {
        CapApp.exitApp();
      }
    }).then((handle) => {
      backListenerHandle = handle;
    });
  }

  return () => {
    document.removeEventListener('click', handleDocumentClick, true);
    colorSchemeQuery?.removeEventListener?.('change', handleColorSchemeChange);
    stateHandle?.remove?.();
    backListenerHandle?.remove?.();
  };
}
