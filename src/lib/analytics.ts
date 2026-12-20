/**
 * GA4 event helper.
 *
 * The layouts define window.gtag eagerly as a dataLayer push, and GTM
 * itself loads late (see src/components/DeferredThirdParty.tsx), so events
 * fired before GTM arrives queue in dataLayer and are delivered when it
 * loads. There is no standalone GA4 snippet. Guarded so analytics can
 * never break a tool (ad blockers, GTM not loaded, gtag missing).
 *
 * Note: firing an event makes tool use VISIBLE in GA4. It does not by itself
 * raise the engagement rate — a session only counts as engaged if it lasts
 * 10+ seconds, has 2+ pageviews, or fires a key event. To move the rate,
 * mark tool_complete as a key event in the GA4 UI as well.
 */
type GtagFn = (command: string, eventName: string, params?: Record<string, string | number>) => void;

function getGtag(): GtagFn | null {
  if (typeof window === 'undefined') return null;
  const g = (window as unknown as { gtag?: unknown }).gtag;
  return typeof g === 'function' ? (g as GtagFn) : null;
}

export function trackGaEvent(eventName: string, params?: Record<string, string | number>): void {
  try {
    getGtag()?.('event', eventName, params);
  } catch {
    // Analytics must never break the tool.
  }
}
