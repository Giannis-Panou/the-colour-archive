// @vitest-environment node
import { describe, expect, it } from "vitest";
import catalogFile from "../data/paint-catalog.json";
import { PaintCatalog } from "./paintCatalog";

const catalog = new PaintCatalog(catalogFile);

describe("the built-in paint list", () => {
  it("has the six brands, with hundreds of paints each", () => {
    expect(catalog.brands).toEqual(["The Army Painter", "Citadel", "Vallejo", "AK Interactive", "Scale75", "Pro Acryl"]);
    for (const brand of catalog.brands) expect(catalog.paints.filter((paint) => paint.brand === brand).length, brand).toBeGreaterThan(100);
    expect(catalog.paints.every((paint) => /^#[0-9a-f]{6}$/.test(paint.swatch) && paint.name.trim() !== "")).toBe(true);
  });

  it("finds a paint by brand and exact name, ignoring case and spacing", () => {
    expect(catalog.find("the army painter", "  hexed   violet ")).toMatchObject({ name: "Hexed Violet", range: "Warpaints Fanatic", swatch: "#8d81be" });
    expect(catalog.find("Citadel", "Hexed Violet")).toBeUndefined();
    expect(catalog.find("Citadel", "")).toBeUndefined();
  });

  it("prefers the brush paint over airbrush and spray versions of the same name", () => {
    expect(catalog.find("Citadel", "Leadbelcher")?.range).toBe("Base");
    expect(catalog.find("Citadel", "Abaddon Black")?.range).toBe("Base");
  });

  it("prefers the newer range when a name is in an old and a new one", () => {
    expect(catalog.find("The Army Painter", "Absolution Green")?.range).toBe("Speedpaint Set 2.0");
  });

  it("searches by the start of a name first, with the chosen brand leading", () => {
    const results = catalog.search("abad", "Citadel");
    expect(results[0]).toMatchObject({ name: "Abaddon Black", brand: "Citadel" });
    expect(catalog.search("ardcoat")[0].name).toBe("'Ardcoat");
    expect(catalog.search("a")).toEqual([]);
    expect(catalog.search("violet", "", 5)).toHaveLength(5);
    // Among names that start with what was typed, current paints come before discontinued ones.
    const startsDark = catalog.search("dark", "Citadel", 20).filter((paint) => paint.brand === "Citadel" && /^dark/i.test(paint.name)).map((paint) => /discontinued/i.test(paint.range));
    expect(startsDark[0]).toBe(false);
    expect(startsDark.indexOf(true)).toBeGreaterThan(startsDark.lastIndexOf(false));
  });

  it("lists a brand's ranges, and finds a paint in a given range", () => {
    expect(catalog.rangesFor("Citadel")).toEqual(expect.arrayContaining(["Base", "Layer", "Shade", "Contrast"]));
    expect(catalog.rangesFor("Army Painter")[0]).toBeTruthy();
    expect(catalog.rangesFor("Two Thin Coats")).toEqual([]);
    expect(catalog.rangesOf("The Army Painter", "Absolution Green")).toEqual(expect.arrayContaining(["Speedpaint Set", "Speedpaint Set 2.0"]));
    expect(catalog.find("The Army Painter", "Absolution Green", "Speedpaint Set")?.swatch).toBe("#22311f");
    expect(catalog.find("The Army Painter", "Absolution Green", "Speedpaint Set 2.0")?.swatch).toBe("#214a28");
    expect(catalog.find("Citadel", "Nuln Oil", "Layer")).toBeUndefined();
  });
});
