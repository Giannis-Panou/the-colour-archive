/*
 * What the app works out about paints: which you own, which are used and where, and what to buy.
 * Why: nothing here is saved. It's recalculated from the mixes, recipes and My paints, so the shopping list
 * and "not owned" marks can never be out of date.
 */

import type { Archive, Collection, Mix, OwnedPaint, Paint, PaintStatus, Project, Recipe } from "../types";
import { paintKey } from "./validation";

/** The wording for each saved status, in one place so every page matches. */
export const STATUS_LABELS: Record<PaintStatus, string> = { have: "On the shelf", low: "Running low", want: "Wishlist" };

/** Offered in the brand menus before you've added any of your own. */
export const DEFAULT_BRANDS = ["The Army Painter", "Citadel", "Vallejo", "AK Interactive", "Scale75", "Pro Acryl", "Other"];

/** A paint the archive uses: where it appears, and the swatch it was last saved with. */
export interface PaintUse {
  key: string;
  name: string;
  /** "" for a single paint in a recipe step, which only records its name. */
  brand: string;
  swatch: string;
  mixIds: string[];
  recipeIds: string[];
}

/** For comparing names: " Nuln  Oil" and "nuln oil" count as the same paint. */
const nameKey = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");

/** Looks up paints on "My paints" by brand and name, or by name alone when the brand isn't known. */
export class PaintShelf {
  // Maps rather than searching the list each time: every paint line of every card asks this question.
  private readonly byKey = new Map<string, OwnedPaint>();
  private readonly byName = new Map<string, OwnedPaint>();
  readonly isEmpty: boolean;

  constructor(paints: OwnedPaint[]) {
    for (const paint of paints) {
      this.byKey.set(paintKey(paint.brand, paint.name), paint);
      if (!this.byName.has(nameKey(paint.name))) this.byName.set(nameKey(paint.name), paint);
    }
    this.isEmpty = paints.length === 0;
  }

  /** The entry on the list for this paint, whatever its status. */
  find(brand: string, name: string): OwnedPaint | undefined {
    return (brand ? this.byKey.get(paintKey(brand, name)) : undefined) ?? (brand && brand !== "Other" ? undefined : this.byName.get(nameKey(name)));
  }

  /** On the shelf: listed as "have" or "low". Wishlist paints aren't owned yet. */
  owns(brand: string, name: string): boolean {
    const paint = this.find(brand, name);
    return Boolean(paint && paint.status !== "want");
  }
}

/** Every paint used by a mix or a recipe step, merged by brand and name. */
export function paintsInUse(mixes: Mix[], recipes: Recipe[]): PaintUse[] {
  const uses = new Map<string, PaintUse>();
  for (const mix of mixes) {
    for (const paint of mix.paints) {
      if (!paint.name.trim()) continue;
      const key = paintKey(paint.brand, paint.name);
      const use = uses.get(key) ?? { key, name: paint.name.trim(), brand: paint.brand, swatch: paint.swatch, mixIds: [], recipeIds: [] };
      if (!use.mixIds.includes(mix.id)) use.mixIds.push(mix.id);
      uses.set(key, use);
    }
  }
  // Recipe steps name a single paint without a brand; they join a mix paint with the same name.
  const byName = new Map([...uses.values()].map((use) => [nameKey(use.name), use]));
  for (const recipe of recipes) {
    for (const step of recipe.steps) {
      if (step.mixId || !step.paint.trim()) continue;
      let use = byName.get(nameKey(step.paint));
      if (!use) {
        use = { key: paintKey("", step.paint), name: step.paint.trim(), brand: "", swatch: "", mixIds: [], recipeIds: [] };
        uses.set(use.key, use);
        byName.set(nameKey(step.paint), use);
      }
      if (!use.recipeIds.includes(recipe.id)) use.recipeIds.push(recipe.id);
    }
  }
  return [...uses.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** One line of the shopping list. "missing" is a paint the archive uses that isn't on My paints at all. */
export type ShoppingItem =
  | { kind: "low" | "want"; paint: OwnedPaint; use?: PaintUse }
  | { kind: "missing"; use: PaintUse };

/**
 * What to buy: paints marked as running low, wishlist paints, and paints the archive uses that
 * aren't on "My paints" at all. Missing paints only count once My paints has something on it,
 * so someone who doesn't keep a paint list isn't told they own nothing.
 */
export function shoppingList(paints: OwnedPaint[], uses: PaintUse[]): ShoppingItem[] {
  const shelf = new PaintShelf(paints);
  // Links a listed paint to where it's used, so the list can say what it's needed for.
  const useFor = (paint: OwnedPaint) => uses.find((use) => (use.brand ? use.key === paintKey(paint.brand, paint.name) : nameKey(use.name) === nameKey(paint.name)));
  const listed: ShoppingItem[] = paints
    .filter((paint) => paint.status !== "have")
    .map((paint) => ({ kind: paint.status as "low" | "want", paint, use: useFor(paint) }));
  const missing: ShoppingItem[] = shelf.isEmpty ? [] : uses
    .filter((use) => !shelf.find(use.brand, use.name))
    .map((use) => ({ kind: "missing", use }));
  // Running low first: those are paints already in use.
  const order = { low: 0, want: 1, missing: 2 };
  return [...listed, ...missing].sort((a, b) => order[a.kind] - order[b.kind]);
}

/** The shopping list as plain text, for pasting into a note or a message. */
export function shoppingListText(items: ShoppingItem[]): string {
  const line = (name: string, brand: string, note: string) => `- ${name}${brand ? ` (${brand})` : ""}${note ? ` – ${note}` : ""}`;
  return ["Paint shopping list", ...items.map((item) => (item.kind === "missing"
    ? line(item.use.name, item.use.brand, "not on my shelf")
    : line(item.paint.name, item.paint.brand, item.kind === "low" ? "running low" : "wishlist")))].join("\n");
}

/** A paint to show, by brand and name. The brand is "" for a single paint in a recipe step. */
export interface PaintRef {
  brand: string;
  name: string;
}

/** Everywhere a paint is used, directly or through a mix. */
export interface PaintUsage {
  /** Mixes with the paint in their recipe, and how many drops. */
  mixes: { mix: Mix; drops: string }[];
  /** Recipes that use the paint, and how: a step painted with it, or a step using a mix that contains it. */
  recipes: { recipe: Recipe; how: string[] }[];
  /** Collections holding one of those mixes. */
  collections: Collection[];
  /** Projects linked to one of those mixes or recipes. */
  projects: Project[];
}

/**
 * Where a paint is used. Mix paints match by brand and name (by name alone when the brand isn't
 * known); recipe steps only record a paint's name, so they match by name.
 */
export function paintUsage(ref: PaintRef, archive: Pick<Archive, "mixes" | "recipes" | "collections" | "projects">): PaintUsage {
  const byName = nameKey(ref.name);
  // With a brand, only that brand's paint counts; without one, any paint with the name does.
  const key = ref.brand.trim() ? paintKey(ref.brand, ref.name) : null;
  const matches = (paint: Paint) => (key ? paintKey(paint.brand, paint.name) === key : nameKey(paint.name) === byName);

  const mixes = archive.mixes.flatMap((mix) => {
    const paint = mix.paints.find(matches);
    return paint ? [{ mix, drops: paint.drops }] : [];
  });
  const mixNames = new Map(mixes.map(({ mix }) => [mix.id, mix.name]));

  const recipes = archive.recipes.flatMap((recipe) => {
    const how = recipe.steps.flatMap((step) => {
      if (step.mixId) return mixNames.has(step.mixId) ? [`${step.role} · in ${mixNames.get(step.mixId)}`] : [];
      return nameKey(step.paint) === byName ? [step.role] : [];
    });
    return how.length ? [{ recipe, how }] : [];
  });
  const recipeIds = new Set(recipes.map(({ recipe }) => recipe.id));

  return {
    mixes,
    recipes,
    collections: archive.collections.filter((collection) => collection.mixIds.some((id) => mixNames.has(id))),
    projects: archive.projects.filter((project) => project.mixIds.some((id) => mixNames.has(id)) || project.recipeIds.some((id) => recipeIds.has(id))),
  };
}
