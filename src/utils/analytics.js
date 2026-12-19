import config from '../config';

/**
 * Basic Google Analytics (GA4) placeholder hook.
 * Set `config.googleAnalyticsId` in src/config.js (e.g. 'G-XXXXXXXXXX')
 * to enable live event tracking.
 */
export function initAnalytics() {
  const gaId = config.googleAnalyticsId;
  if (!gaId || typeof window === 'undefined') return;
  if (typeof window.gtag === 'function') return;

  if (!document.getElementById('ga-gtag-script')) {
    const script = document.createElement('script');
    script.id = 'ga-gtag-script';
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
    document.head.appendChild(script);
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', gaId);
}

/**
 * Track custom conversion / interaction events (e.g., whatsapp_click, add_to_basket).
 */
export function trackEvent(eventName, params = {}) {
  if (typeof window === 'undefined') return;
  if (typeof window.gtag === 'function' && config.googleAnalyticsId) {
    window.gtag('event', eventName, params);
  }
}
