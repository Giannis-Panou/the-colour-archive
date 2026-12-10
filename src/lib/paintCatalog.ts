// The built-in list of paint names and swatch colours (src/data/paint-catalog.json, built by
// scripts/build-paint-catalog.mjs from the MIT-licensed Arcturus5404/miniature-paints dataset).
// The colours were estimated from product photos; no brand publishes official values, so the app
// calls them approximate and always lets the person change them.

/** One paint from the built-in list. */
export interface CatalogPaint {
  name: string;
  brand: string;
  /** The brand's range, e.g. "Warpaints Fanatic" or "Base". "" when unknown. */
  range: string;
  swatch: string;
}

/** The JSON as written by the build script: each paint is [name, range, hex]. */
export interface CatalogFile {
  brands: Record<string, string[][]>;
}

/** Shown wherever a listed colour appears: the licence asks for credit, and people should know it's approximate. */
export const CATALOG_CREDIT = "Paint colours from the Miniature Painter Pro paint list (MIT). Approximate.";

/** For comparing names: ignores capitals, extra spaces and curly or straight apostrophes. */
const normalise = (text: string) => text.toLowerCase().replace(/[’'`]/g, "'").replace(/\s+/g, " ").trim();
/** Looser form for searching: punctuation ignored, so "ardcoat" finds "'Ardcoat". */
const searchable = (text: string) => normalise(text).replace(/[^a-z0-9 ]/g, "");

/** Other ways people write the six brands, mapped to the names the list uses. */
const BRAND_ALIASES: Record<string, string> = {
  "army painter": "the army painter",
  "tap": "the army painter",
  "games workshop": "citadel",
  "gw": "citadel",
  "citadel colour": "citadel",
  "ak": "ak interactive",
  "ak-interactive": "ak interactive",
  "scale 75": "scale75",
  "scale color": "scale75",
  "pro acryl": "pro acryl",
  "proacryl": "pro acryl",
  "monument": "pro acryl",
  "monument hobbies": "pro acryl",
};
/** A brand's name for comparing, after the aliases above. */
const brandKey = (brand: string) => {
  const key = normalise(brand);
  return BRAND_ALIASES[key] ?? key;
};

/**
 * When a name is in several of a brand's ranges, the brush paint is the one people mean:
 * airbrush, spray, primer and discontinued versions rank lower, and newer ranges rank higher.
 */
function rangeRank(range: string): number {
  const text = range.toLowerCase();
  let rank = 0;
  if (/\bair\b|airbrush|spray|primer/.test(text)) rank += 10;
  if (/discontinued/.test(text)) rank += 20;
  if (/fanatic|2\.0|3rd gen/.test(text)) rank -= 1;
  return rank;
}

/**
 * The list, arranged for looking things up.
 * Why: it has thousands of paints and is searched on every key press, so the work is done once here.
 */
export class PaintCatalog {
  readonly paints: CatalogPaint[];
  readonly brands: string[];
  /** The preferred entry for each brand and name. */
  private readonly preferred = new Map<string, CatalogPaint>();
  /** Every entry, by brand, name and range. */
  private readonly exact = new Map<string, CatalogPaint>();
  /** Each brand's ranges, biggest first. */
  private readonly ranges = new Map<string, string[]>();
  /** The preferred entries, each with its searchable name, for search. */
  private readonly index: { paint: CatalogPaint; text: string }[] = [];

  constructor(file: CatalogFile) {
    this.brands = Object.keys(file.brands);
    this.paints = Object.entries(file.brands).flatMap(([brand, rows]) => rows.map(([name = "", range = "", swatch = ""]) => ({ name, brand, range, swatch })));
    for (const paint of this.paints) {
      const key = `${brandKey(paint.brand)}|${normalise(paint.name)}`;
      const current = this.preferred.get(key);
      if (!current || rangeRank(paint.range) < rangeRank(current.range)) this.preferred.set(key, paint);
    }
    for (const paint of this.preferred.values()) this.index.push({ paint, text: searchable(paint.name) });
    // Count each brand's ranges, so the menus can list the biggest (most likely) first.
    const counts = new Map<string, Map<string, number>>();
    for (const paint of this.paints) {
      this.exact.set(`${brandKey(paint.brand)}|${normalise(paint.name)}|${normalise(paint.range)}`, paint);
      if (!paint.range) continue;
      const brandCounts = counts.get(brandKey(paint.brand)) ?? new Map<string, number>();
      brandCounts.set(paint.range, (brandCounts.get(paint.range) ?? 0) + 1);
      counts.set(brandKey(paint.brand), brandCounts);
    }
    for (const [brand, brandCounts] of counts) this.ranges.set(brand, [...brandCounts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([range]) => range));
  }

  /**
   * The paint with exactly this brand and name (ignoring case and spacing), if the list has it. With a
   * range, that range's version of the paint; otherwise the one people usually mean (see rangeRank).
   */
  find(brand: string, name: string, range = ""): CatalogPaint | undefined {
    if (!name.trim()) return undefined;
    if (range.trim()) return this.exact.get(`${brandKey(brand)}|${normalise(name)}|${normalise(range)}`);
    return this.preferred.get(`${brandKey(brand)}|${normalise(name)}`);
  }

  /** A brand's ranges in the list, biggest first; [] for a brand the list doesn't have. */
  rangesFor(brand: string): string[] {
    return this.ranges.get(brandKey(brand)) ?? [];
  }

  /** The ranges a brand's paint with this name is in, e.g. both Speedpaint ranges for Absolution Green. */
  rangesOf(brand: string, name: string): string[] {
    return this.rangesFor(brand).filter((range) => this.find(brand, name, range));
  }

  /** Every brand's paint with exactly this name; used when the brand isn't known yet. */
  findByName(name: string): CatalogPaint[] {
    if (!name.trim()) return [];
    return this.brands.flatMap((brand) => this.find(brand, name) ?? []);
  }

  /** The brand name the list uses for a brand written another way, e.g. "Army Painter". */
  brandFor(brand: string): string | undefined {
    const key = brandKey(brand);
    return this.brands.find((name) => normalise(name) === key);
  }

  /**
   * Paints whose name matches what's been typed: names starting with it first, then names with a
   * word starting with it, then any match. Paints of `brand` come first in each group.
   */
  search(query: string, brand = "", limit = 8): CatalogPaint[] {
    const text = searchable(query);
    // One letter would match hundreds of paints.
    if (text.length < 2) return [];
    const preferredBrand = brand.trim() ? brandKey(brand) : "";
    const scored: { paint: CatalogPaint; score: number }[] = [];
    for (const { paint, text: name } of this.index) {
      const at = name.indexOf(text);
      if (at === -1) continue;
      // Lower scores come first: where the match is, then whether it's another brand, then how common the range is.
      const place = at === 0 ? 0 : name[at - 1] === " " ? 1 : 2;
      const otherBrand = preferredBrand && brandKey(paint.brand) !== preferredBrand ? 3 : 0;
      // Discontinued and airbrush-only paints follow current brush paints that match as well.
      scored.push({ paint, score: place + otherBrand + Math.min(rangeRank(paint.range), 20) / 40 });
    }
    return scored
      .sort((a, b) => a.score - b.score || a.paint.name.length - b.paint.name.length || a.paint.name.localeCompare(b.paint.name))
      .slice(0, limit)
      .map(({ paint }) => paint);
  }
}

/** The one download, shared by every form that asks for it. */
let loading: Promise<PaintCatalog> | null = null;

/** Loads the list once, on first use; it's a separate download so pages that don't need it stay small. */
export function loadPaintCatalog(): Promise<PaintCatalog> {
  loading ??= import("../data/paint-catalog.json").then((module) => new PaintCatalog(module.default));
  // A failed download (offline) can be tried again next time.
  loading.catch(() => { loading = null; });
  return loading;
}
