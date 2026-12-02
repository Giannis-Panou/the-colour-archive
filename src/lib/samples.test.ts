// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { Archive } from "../types";
import { parseBackup } from "./backup";
import { paintsInUse, shoppingList } from "./paints";
import catalog from "../data/paint-catalog.json";

const read = (...parts: string[]) => fs.readFileSync(path.join(import.meta.dirname, "..", "..", ...parts), "utf8");

/** Every collection, recipe step and project points at something that exists. */
function expectConsistent(archive: Archive) {
  const mixIds = new Set(archive.mixes.map((mix) => mix.id));
  const recipeIds = new Set(archive.recipes.map((recipe) => recipe.id));
  for (const collection of archive.collections) expect(collection.mixIds.every((id) => mixIds.has(id)), collection.name).toBe(true);
  for (const recipe of archive.recipes) {
    expect(recipe.steps.every((step) => step.mixId === null ? step.paint.trim() !== "" : mixIds.has(step.mixId)), recipe.name).toBe(true);
  }
  for (const project of archive.projects) {
    expect(project.recipeIds.every((id) => recipeIds.has(id)), project.name).toBe(true);
    expect(project.mixIds.every((id) => mixIds.has(id)), project.name).toBe(true);
    expect(project.photos.length).toBeLessThanOrEqual(12);
  }
}

describe("sample-archive.json, the example archive to import", () => {
  const archive = parseBackup(read("sample-archive.json"));

  it("has a little of everything, and every reference points at something real", () => {
    expect(archive.mixes.filter((mix) => mix.favorite).length).toBeGreaterThan(0);
    expect(archive.collections.length).toBeGreaterThan(1);
    expect(archive.recipes.length).toBeGreaterThan(1);
    expect(archive.projects.some((project) => project.photos.length > 0)).toBe(true);
    expect(new Set(archive.paints.map((paint) => paint.status))).toEqual(new Set(["have", "low", "want"]));
    expect(archive.paints.every((paint) => paint.range)).toBe(true);
    expectConsistent(archive);
  });

  it("fills every part of the shopping list: low, wishlist and missing from the shelf", () => {
    const kinds = new Set(shoppingList(archive.paints, paintsInUse(archive.mixes, archive.recipes)).map((item) => item.kind));
    expect(kinds).toEqual(new Set(["low", "want", "missing"]));
  });

  it("uses real paints from the built-in list, with their colours and ranges", () => {
    const brands: Record<string, string[][]> = catalog.brands;
    const known = (brand: string, name: string, swatch: string, range?: string) => (brands[brand] ?? [])
      .some(([n, r, s]) => n === name && s === swatch && (range === undefined || r === range));
    for (const paint of archive.paints) expect(known(paint.brand, paint.name, paint.swatch, paint.range), `${paint.brand} ${paint.name}`).toBe(true);
    for (const mix of archive.mixes) {
      for (const paint of mix.paints) expect(known(paint.brand, paint.name, paint.swatch), `${mix.name}: ${paint.name}`).toBe(true);
    }
  });

  it("has no duplicate names or ids", () => {
    for (const list of [archive.mixes, archive.collections, archive.recipes, archive.projects]) {
      expect(new Set(list.map((item) => item.name.toLowerCase())).size).toBe(list.length);
    }
    const ids = [archive.mixes, archive.collections, archive.recipes, archive.projects, archive.paints].flat().map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("test fixtures", () => {
  it("e2e/fixtures/archive.json is a valid version 1 backup", () => {
    const archive = parseBackup(read("e2e", "fixtures", "archive.json"));
    expect(archive.mixes).toHaveLength(14);
    expect(archive.collections).toHaveLength(3);
  });

  it("e2e/fixtures/workshop.json is consistent and fills the shopping list", () => {
    const archive = parseBackup(read("e2e", "fixtures", "workshop.json"));
    expectConsistent(archive);
    const kinds = new Set(shoppingList(archive.paints, paintsInUse(archive.mixes, archive.recipes)).map((item) => item.kind));
    expect(kinds).toEqual(new Set(["low", "want", "missing"]));
  });
});
