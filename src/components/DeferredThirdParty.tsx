'use client';

import { useEffect } from 'react';

/**
 * Loads GTM and AdSense late: on first interaction, or when the browser is
 * idle, whichever comes first, with a hard cap so they always load.
 *
 * Why: audit H4 (19 Dec 2026) measured about 398 KB of GTM plus AdSense on
 * every page before any ad serves, and next/script afterInteractive also
 * emitted a preload for gtm.js. Neither script is needed for first paint.
 *
 * What stays eager, in the layouts: the google-adsense-account meta tag
 * (publisher verification, with /ads.txt) and the tiny dataLayer/gtag stub,
 * which queues events fired before GTM arrives.
 *
 * Tradeoff, accepted knowingly: a visit that ends before idle/interaction
 * (at most IDLE_TIMEOUT_MS) is not counted in GA4, and the GTM pageview
 * timestamp can lag real arrival by up to that cap. Events queued in
 * dataLayer before GTM loads are delivered when it loads, as long as the
 * visitor is still on the page. Once AdSense is approved and auto ads
 * serve, ads will also appear later than with an eager script, which can
 * cost viewability and add layout shift. Revisit the AdSense timing then;
 * during review the short idle cap keeps the script present for real
 * browsers and JS-executing crawlers without blocking first paint.
 */
const GTM_ID = 'GTM-WNBP3XSD';
const ADSENSE_CLIENT = 'ca-pub-9961398183326941';
const IDLE_TIMEOUT_MS = 2500;

declare global {
  interface Window {
    __slateThirdPartyLoaded?: boolean;
  }
}

function loadScripts() {
  if (window.__slateThirdPartyLoaded) return;
  window.__slateThirdPartyLoaded = true;

  const gtm = document.createElement('script');
  gtm.async = true;
  gtm.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  document.head.appendChild(gtm);

  const adsense = document.createElement('script');
  adsense.async = true;
  adsense.crossOrigin = 'anonymous';
  adsense.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
  document.head.appendChild(adsense);
}

export default function DeferredThirdParty() {
  useEffect(() => {
    if (window.__slateThirdPartyLoaded) return;

    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'touchstart', 'scroll'];
    let idleId: number | undefined;
    let timerId: ReturnType<typeof setTimeout> | undefined;

    const cleanup = () => {
      events.forEach((event) => window.removeEventListener(event, trigger));
      if (idleId !== undefined && 'cancelIdleCallback' in window) {
        window.cancelIdleCallback(idleId);
      }
      if (timerId !== undefined) clearTimeout(timerId);
    };
    const trigger = () => {
      cleanup();
      loadScripts();
    };

    events.forEach((event) =>
      window.addEventListener(event, trigger, { passive: true, once: true }),
    );
    if ('requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(trigger, { timeout: IDLE_TIMEOUT_MS });
    } else {
      timerId = setTimeout(trigger, IDLE_TIMEOUT_MS);
    }

    return cleanup;
  }, []);

  return null;
}
