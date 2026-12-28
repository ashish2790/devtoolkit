"use client";

import { useSyncExternalStore } from "react";
import { FAVORITES_KEY, PREFERENCES_EVENT, RECENT_KEY, parseIds, readRaw } from "./preferences";

const EMPTY: string[] = [];

function subscribe(onChange: () => void) {
  window.addEventListener(PREFERENCES_EVENT, onChange);
  window.addEventListener("storage", onChange); // other tabs
  return () => {
    window.removeEventListener(PREFERENCES_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Returns a referentially stable snapshot until the stored value changes. */
function createSnapshot(key: string) {
  let lastRaw: string | null = null;
  let lastValue: string[] = EMPTY;
  return () => {
    const raw = readRaw(key);
    if (raw !== lastRaw) {
      lastRaw = raw;
      const parsed = parseIds(raw);
      lastValue = parsed.length ? parsed : EMPTY;
    }
    return lastValue;
  };
}

const getFavoritesSnapshot = createSnapshot(FAVORITES_KEY);
const getRecentSnapshot = createSnapshot(RECENT_KEY);
const getServerSnapshot = () => EMPTY;

export function useFavoriteIds(): string[] {
  return useSyncExternalStore(subscribe, getFavoritesSnapshot, getServerSnapshot);
}

export function useRecentIds(): string[] {
  return useSyncExternalStore(subscribe, getRecentSnapshot, getServerSnapshot);
}
