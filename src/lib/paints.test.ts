// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { Mix, OwnedPaint, Recipe } from "../types";
import { PaintShelf, paintsInUse, paintUsage, shoppingList, shoppingListText } from "./paints";

const paint = (name: string, brand: string, status: OwnedPaint["status"] = "have"): OwnedPaint => ({
  id: `${brand}-${name}`, name, brand, swatch: "#445566", status, createdAt: "2026-11-01T10:00:00.000Z",
});
const mix = (id: string, paints: [string, string][]): Mix => ({
  id, name: id, color: "#556677", notes: "", image: "", createdAt: "2026-11-01T10:00:00.000Z",
  paints: paints.map(([name, brand]) => ({ name, brand, drops: "1", swatch: "#112233" })),
});
const recipe = (id: string, paints: string[], mixIds: string[] = []): Recipe => ({
  id, name: id, notes: "", createdAt: "2026-11-01T10:00:00.000Z",
  steps: [...paints.map((name) => ({ role: "Base", mixId: null, paint: name, note: "" })), ...mixIds.map((mixId) => ({ role: "Layer", mixId, paint: "", note: "" }))],
});

describe("PaintShelf", () => {
  const shelf = new PaintShelf([paint("Abaddon Black", "Citadel"), paint("Kraken Ink", "The Army Painter", "want")]);

  it("matches brand and name, ignoring case and spacing", () => {
    expect(shelf.owns("citadel", "  abaddon   black ")).toBe(true);
    expect(shelf.owns("Vallejo", "Abaddon Black")).toBe(false);
  });

  it("counts wishlist paints as not owned", () => {
    expect(shelf.find("The Army Painter", "Kraken Ink")?.status).toBe("want");
    expect(shelf.owns("The Army Painter", "Kraken Ink")).toBe(false);
  });

  it("matches by name alone when the brand isn't known", () => {
    expect(shelf.owns("", "Abaddon Black")).toBe(true);
    expect(shelf.owns("Other", "Abaddon black")).toBe(true);
  });
});

describe("paintsInUse", () => {
  it("merges mix paints by brand and name and joins recipe paints by name", () => {
    const uses = paintsInUse(
      [mix("m1", [["Abaddon Black", "Citadel"], ["Wraithbone", "Citadel"]]), mix("m2", [["abaddon black", "Citadel"]])],
      [recipe("r1", ["Abaddon Black", "Nuln Oil"], ["m1"])],
    );
    expect(uses.map((use) => use.name)).toEqual(["Abaddon Black", "Nuln Oil", "Wraithbone"]);
    expect(uses[0]).toMatchObject({ mixIds: ["m1", "m2"], recipeIds: ["r1"] });
    expect(uses[1]).toMatchObject({ brand: "", mixIds: [], recipeIds: ["r1"] });
  });
});

describe("shoppingList", () => {
  it("lists low, then wishlist, then paints used but not on the list", () => {
    const paints = [paint("Wraithbone", "Citadel", "low"), paint("Kraken Ink", "The Army Painter", "want"), paint("Abaddon Black", "Citadel")];
    const uses = paintsInUse([mix("m1", [["Abaddon Black", "Citadel"], ["Wraithbone", "Citadel"], ["Retributor Armour", "Citadel"]])], []);
    const items = shoppingList(paints, uses);
    expect(items.map((item) => item.kind)).toEqual(["low", "want", "missing"]);
    expect(items[0]).toMatchObject({ use: { mixIds: ["m1"] } });
    expect(shoppingListText(items)).toBe([
      "Paint shopping list",
      "- Wraithbone (Citadel) – running low",
      "- Kraken Ink (The Army Painter) – wishlist",
      "- Retributor Armour (Citadel) – not on my shelf",
    ].join("\n"));
  });

  it("leaves out missing paints until My paints has something on it", () => {
    const uses = paintsInUse([mix("m1", [["Abaddon Black", "Citadel"]])], []);
    expect(shoppingList([], uses)).toEqual([]);
  });
});

describe("paintUsage", () => {
  const mixes = [mix("m1", [["Nuln Oil", "Citadel"], ["Leadbelcher", "Citadel"]]), mix("m2", [["nuln  oil", "Citadel"]]), mix("m3", [["Nuln Oil", "Vallejo"]])];
  const recipes = [recipe("r1", ["Nuln Oil"]), recipe("r2", [], ["m1"]), recipe("r3", ["Wraithbone"])];
  const archive = {
    mixes,
    recipes,
    collections: [{ id: "c1", name: "Metals", mixIds: ["m2"] }, { id: "c2", name: "Other", mixIds: ["m3"] }],
    projects: [
      { id: "p1", name: "Via recipe", notes: "", createdAt: "2026-11-01T10:00:00.000Z", recipeIds: ["r1"], mixIds: [], photos: [] },
      { id: "p2", name: "Unrelated", notes: "", createdAt: "2026-11-01T10:00:00.000Z", recipeIds: ["r3"], mixIds: [], photos: [] },
    ],
  };

  it("finds mixes by brand and name, recipes directly and through a mix, and the collections and projects around them", () => {
    const usage = paintUsage({ brand: "Citadel", name: "Nuln Oil" }, archive);
    expect(usage.mixes.map(({ mix: found, drops }) => [found.id, drops])).toEqual([["m1", "1"], ["m2", "1"]]);
    expect(usage.recipes.map(({ recipe: found, how }) => [found.id, how])).toEqual([["r1", ["Base"]], ["r2", ["Layer · in m1"]]]);
    expect(usage.collections.map((collection) => collection.id)).toEqual(["c1"]);
    expect(usage.projects.map((project) => project.id)).toEqual(["p1"]);
  });

  it("matches by name alone when the brand isn't known, as for a recipe step", () => {
    expect(paintUsage({ brand: "", name: "Nuln Oil" }, archive).mixes.map(({ mix: found }) => found.id)).toEqual(["m1", "m2", "m3"]);
  });

  it("reports nothing for a paint no mix or recipe uses", () => {
    expect(paintUsage({ brand: "Citadel", name: "Mephiston Red" }, archive)).toEqual({ mixes: [], recipes: [], collections: [], projects: [] });
  });
});
