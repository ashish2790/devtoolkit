/**
 * Favorites and recently used tools, stored locally for anonymous users.
 * Only tool IDs are stored. Never tool input or output.
 */

export const FAVORITES_KEY = "devtoolkit-favorites";
export const RECENT_KEY = "devtoolkit-recent";
export const RECENT_LIMIT = 6;
export const PREFERENCES_EVENT = "devtoolkit:preferences";

const MAX_ID_LENGTH = 64;
const MAX_STORED = 50;

export function parseIds(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value
      .filter((v): v is string => typeof v === "string" && v.length > 0 && v.length <= MAX_ID_LENGTH)
      .slice(0, MAX_STORED);
  } catch {
    return [];
  }
}

export function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, ids: string[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(ids.slice(0, MAX_STORED)));
  } catch {
    // Storage unavailable. Preference applies to nothing; the UI keeps working.
  }
  window.dispatchEvent(new Event(PREFERENCES_EVENT));
}

export function getFavorites(): string[] {
  return parseIds(readRaw(FAVORITES_KEY));
}

export function toggleFavorite(id: string) {
  const current = getFavorites();
  write(FAVORITES_KEY, current.includes(id) ? current.filter((x) => x !== id) : [...current, id]);
}

export function getRecent(): string[] {
  return parseIds(readRaw(RECENT_KEY));
}

export function addRecent(id: string) {
  write(RECENT_KEY, [id, ...getRecent().filter((x) => x !== id)].slice(0, RECENT_LIMIT));
}
