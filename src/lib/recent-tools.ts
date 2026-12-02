/**
 * Recently-used tools, stored on the device only (localStorage, no account,
 * nothing uploaded). The homepage reads this to show the tools a visitor
 * actually used, so a returning visitor lands one click from their last job.
 * Slugs only — names and links resolve from tools-data at render time.
 */
const KEY = 'slatepdf_recent_tools';
const MAX = 6;

export function recordRecentTool(slug: string): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(KEY);
    const list: string[] = raw ? (JSON.parse(raw) as string[]) : [];
    const next = [slug, ...list.filter((s) => s !== slug)].slice(0, MAX);
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private mode / storage full: the strip just stays empty.
  }
}

export function readRecentTools(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const list: unknown = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((s): s is string => typeof s === 'string') : [];
  } catch {
    return [];
  }
}
