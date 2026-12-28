import { describe, expect, it, vi } from "vitest";
import {
  FAVORITES_KEY,
  PREFERENCES_EVENT,
  RECENT_KEY,
  RECENT_LIMIT,
  addRecent,
  getFavorites,
  getRecent,
  parseIds,
  toggleFavorite,
} from "@/features/tools/preferences";

describe("favorites", () => {
  it("toggles a tool on and off", () => {
    toggleFavorite("base64");
    toggleFavorite("uuid");
    expect(getFavorites()).toEqual(["base64", "uuid"]);
    toggleFavorite("base64");
    expect(getFavorites()).toEqual(["uuid"]);
  });

  it("notifies listeners in the same tab", () => {
    const listener = vi.fn();
    window.addEventListener(PREFERENCES_EVENT, listener);
    toggleFavorite("base64");
    window.removeEventListener(PREFERENCES_EVENT, listener);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe("recent tools", () => {
  it("keeps the most recent first without duplicates", () => {
    addRecent("base64");
    addRecent("uuid");
    addRecent("base64");
    expect(getRecent()).toEqual(["base64", "uuid"]);
  });

  it(`keeps at most ${RECENT_LIMIT} entries`, () => {
    for (let i = 0; i < RECENT_LIMIT + 3; i++) addRecent(`tool-${i}`);
    expect(getRecent()).toHaveLength(RECENT_LIMIT);
    expect(getRecent()[0]).toBe(`tool-${RECENT_LIMIT + 2}`);
  });
});

describe("stored data", () => {
  it("contains only tool ids under the two preference keys", () => {
    toggleFavorite("json-formatter");
    addRecent("regex-tester");
    expect(Object.keys(localStorage).sort()).toEqual([FAVORITES_KEY, RECENT_KEY].sort());
    expect(JSON.parse(localStorage.getItem(FAVORITES_KEY)!)).toEqual(["json-formatter"]);
    expect(JSON.parse(localStorage.getItem(RECENT_KEY)!)).toEqual(["regex-tester"]);
  });

  it("ignores corrupted or unexpected values", () => {
    expect(parseIds(null)).toEqual([]);
    expect(parseIds("not json")).toEqual([]);
    expect(parseIds('{"a":1}')).toEqual([]);
    expect(parseIds(JSON.stringify(["ok", 42, null, "", "x".repeat(65)]))).toEqual(["ok"]);
  });

  it("keeps working when storage is unavailable", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    expect(() => toggleFavorite("base64")).not.toThrow();
    expect(() => addRecent("base64")).not.toThrow();
  });
});
