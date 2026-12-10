import { useSyncExternalStore } from "react";
import { paintKey } from "./validation";

/**
 * When each mix, paint, project and recipe was last used on this device: opened, saved, starred or changed.
 * It backs the "Recently used" sort and "Pick up where you left off" on the home page. It is a
 * convenience, so it stays in this browser and is never synced.
 */
export const RECENT_KEY = "the-colour-archive-recent";
/** Only the newest are kept, so this never grows until it fills the browser's storage. */
const MAX_ENTRIES = 400;

/** Each thing's key and the time it was last used, in milliseconds. */
export type RecentUse = Readonly<Record<string, number>>;

// Read from storage once, then kept here; `listeners` are the pages to redraw when something is marked.
let cache: Record<string, number> | null = null;
const listeners = new Set<() => void>();

/** The saved times, skipping anything damaged. */
function entries(): Record<string, number> {
  if (cache) return cache;
  cache = {};
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) || "{}");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      for (const [key, value] of Object.entries(parsed)) if (typeof value === "number" && Number.isFinite(value)) cache[key] = value;
    }
  } catch {
    // Unreadable or blocked storage: start empty.
  }
  return cache;
}

// The prefix keeps a mix and a project with the same id apart. Paints go by name, as they may not be saved.
const mixEntry = (id: string) => `mix:${id}`;
const paintEntry = (paint: { brand: string; name: string }) => `paint:${paintKey(paint.brand, paint.name)}`;

/** Records that something was used just now, and tells the pages showing a sorted list. */
function mark(key: string) {
  const next = Object.entries({ ...entries(), [key]: Date.now() }).sort((a, b) => b[1] - a[1]).slice(0, MAX_ENTRIES);
  cache = Object.fromEntries(next);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(cache));
  } catch {
    // Kept in memory for this visit.
  }
  listeners.forEach((listener) => listener());
}

export const markMixUsed = (id: string) => mark(mixEntry(id));
export const markPaintUsed = (paint: { brand: string; name: string }) => mark(paintEntry(paint));
/** Opened, edited or given a photo. Backs "Pick up where you left off" on the home page. */
export const markProjectUsed = (id: string) => mark(`project:${id}`);
export const markRecipeUsed = (id: string) => mark(`recipe:${id}`);

/** A date as milliseconds, or 0 when it's missing or unreadable, which sorts it last. */
const created = (date: string | undefined) => (date ? new Date(date).getTime() || 0 : 0);

/** When the project was last worked on here: opened or edited, its newest photo, or when it was started. */
export function projectLastUsed(project: { id: string; createdAt: string; photos: { addedAt: string }[] }, recent: RecentUse): number {
  return Math.max(recent[`project:${project.id}`] ?? 0, created(project.createdAt), ...project.photos.map((photo) => created(photo.addedAt)));
}

/** When the recipe was last opened or edited here, or when it was made. */
export function recipeLastUsed(recipe: { id: string; createdAt: string }, recent: RecentUse): number {
  return Math.max(recent[`recipe:${recipe.id}`] ?? 0, created(recipe.createdAt));
}

/** When the mix was last used here, or when it was made if it hasn't been used since. */
export function mixLastUsed(mix: { id: string; createdAt: string }, recent: RecentUse): number {
  return Math.max(recent[mixEntry(mix.id)] ?? 0, created(mix.createdAt));
}

/** When the paint was last used here, or when it was added to My paints. */
export function paintLastUsed(paint: { brand: string; name: string; createdAt?: string }, recent: RecentUse): number {
  return Math.max(recent[paintEntry(paint)] ?? 0, created(paint.createdAt));
}

/** What was used when; a new object whenever something is marked, so sorted lists re-sort. */
export function useRecentUse(): RecentUse {
  return useSyncExternalStore(subscribe, entries);
}

/** Lets React know when to redraw. Returns how to stop listening. */
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** For tests: forget what was read from storage. */
export function resetRecentCache() {
  cache = null;
}
