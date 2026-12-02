import { useSyncExternalStore } from "react";
import { paintKey } from "./validation";

/**
 * When each mix and paint was last used on this device: opened, saved, starred or its status changed.
 * It backs the "Recently used" sort. It is a convenience, so it stays in this browser and is never synced.
 */
export const RECENT_KEY = "the-colour-archive-recent";
const MAX_ENTRIES = 400;

export type RecentUse = Readonly<Record<string, number>>;

let cache: Record<string, number> | null = null;
const listeners = new Set<() => void>();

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

const mixEntry = (id: string) => `mix:${id}`;
const paintEntry = (paint: { brand: string; name: string }) => `paint:${paintKey(paint.brand, paint.name)}`;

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

const created = (date: string | undefined) => (date ? new Date(date).getTime() || 0 : 0);

/** When the project was last worked on here: opened or edited, its newest photo, or when it was started. */
export function projectLastUsed(project: { id: string; createdAt: string; photos: { addedAt: string }[] }, recent: RecentUse): number {
  return Math.max(recent[`project:${project.id}`] ?? 0, created(project.createdAt), ...project.photos.map((photo) => created(photo.addedAt)));
}

export function recipeLastUsed(recipe: { id: string; createdAt: string }, recent: RecentUse): number {
  return Math.max(recent[`recipe:${recipe.id}`] ?? 0, created(recipe.createdAt));
}

/** When the mix was last used here, or when it was made if it hasn't been used since. */
export function mixLastUsed(mix: { id: string; createdAt: string }, recent: RecentUse): number {
  return Math.max(recent[mixEntry(mix.id)] ?? 0, created(mix.createdAt));
}

export function paintLastUsed(paint: { brand: string; name: string; createdAt?: string }, recent: RecentUse): number {
  return Math.max(recent[paintEntry(paint)] ?? 0, created(paint.createdAt));
}

/** What was used when; a new object whenever something is marked, so sorted lists re-sort. */
export function useRecentUse(): RecentUse {
  return useSyncExternalStore(subscribe, entries);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** For tests: forget what was read from storage. */
export function resetRecentCache() {
  cache = null;
}
