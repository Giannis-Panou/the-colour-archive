import { beforeEach, describe, expect, it, vi } from "vitest";
import { markMixUsed, markPaintUsed, markProjectUsed, markRecipeUsed, mixLastUsed, paintLastUsed, projectLastUsed, recipeLastUsed, RECENT_KEY, resetRecentCache } from "./recent";

// What was saved, as the sorted lists would read it.
const snapshot = () => JSON.parse(localStorage.getItem(RECENT_KEY) || "{}") as Record<string, number>;

beforeEach(() => {
  localStorage.clear();
  resetRecentCache();
  vi.useRealTimers();
});

describe("recently used", () => {
  it("falls back to when a mix was made, and moves it forward once it's used", () => {
    const mix = { id: "a", createdAt: "2026-01-01T00:00:00.000Z" };
    expect(mixLastUsed(mix, snapshot())).toBe(Date.parse(mix.createdAt));
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-01T00:00:00.000Z"));
    markMixUsed("a");
    expect(mixLastUsed(mix, snapshot())).toBe(Date.parse("2026-06-01T00:00:00.000Z"));
  });

  it("matches paints by brand and name, ignoring capitals and spacing", () => {
    markPaintUsed({ brand: "Citadel", name: "Kantor  Blue" });
    expect(paintLastUsed({ brand: "citadel", name: "kantor blue" }, snapshot())).toBeGreaterThan(0);
    expect(paintLastUsed({ brand: "Vallejo", name: "Kantor Blue" }, snapshot())).toBe(0);
  });

  it("ignores damaged storage and keeps working", () => {
    localStorage.setItem(RECENT_KEY, "not json");
    resetRecentCache();
    markMixUsed("b");
    expect(Object.keys(snapshot())).toEqual(["mix:b"]);
    localStorage.setItem(RECENT_KEY, JSON.stringify({ "mix:c": "yesterday", "mix:d": 5 }));
    resetRecentCache();
    markMixUsed("e");
    expect(Object.keys(snapshot()).sort()).toEqual(["mix:d", "mix:e"]);
  });

  it("keeps only the most recent 400 entries", () => {
    for (let index = 0; index < 405; index += 1) {
      vi.useFakeTimers();
      vi.setSystemTime(1_000_000 + index);
      markMixUsed(`m${index}`);
    }
    const kept = snapshot();
    expect(Object.keys(kept)).toHaveLength(400);
    expect(kept["mix:m0"]).toBeUndefined();
    expect(kept["mix:m404"]).toBe(1_000_404);
  });
});

describe("recently worked on, for the home page", () => {
  it("a project counts its newest photo, and opening it moves it forward", () => {
    const project = { id: "p", createdAt: "2026-10-01T00:00:00.000Z", photos: [{ addedAt: "2026-10-20T00:00:00.000Z" }, { addedAt: "2026-10-10T00:00:00.000Z" }] };
    expect(projectLastUsed(project, snapshot())).toBe(Date.parse("2026-10-20T00:00:00.000Z"));
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-01T00:00:00.000Z"));
    markProjectUsed("p");
    expect(projectLastUsed(project, snapshot())).toBe(Date.parse("2026-11-01T00:00:00.000Z"));
  });

  it("a recipe falls back to when it was written until it's used", () => {
    const recipe = { id: "r", createdAt: "2026-09-01T00:00:00.000Z" };
    expect(recipeLastUsed(recipe, snapshot())).toBe(Date.parse(recipe.createdAt));
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T00:00:00.000Z"));
    markRecipeUsed("r");
    expect(recipeLastUsed(recipe, snapshot())).toBe(Date.parse("2026-12-01T00:00:00.000Z"));
  });
});
