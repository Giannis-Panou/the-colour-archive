/*
 * Small helpers for a whole archive: an empty one, checking for one, and describing its contents in words.
 * Why: several places need these (imports, backups, the welcome page), so the wording and the idea of
 * "empty" stay the same everywhere.
 */

import type { Archive } from "../types";
import { plural } from "./validation";

/** A new empty archive each time, so no two places can share (and change) the same lists. */
export const emptyArchive = (): Archive => ({ mixes: [], collections: [], recipes: [], projects: [], paints: [] });

/** Fills in the lists a partial archive leaves out, e.g. a shared collection that only has mixes. */
export const completeArchive = (archive: Partial<Archive>): Archive => ({ ...emptyArchive(), ...archive });

/** True when nothing at all is saved. Decides between the welcome page and the dashboard. */
export const isArchiveEmpty = (archive: Archive) => !archive.mixes.length && !archive.collections.length
  && !archive.recipes.length && !archive.projects.length && !archive.paints.length;

/** "14 mixes and 3 collections", for notices about imports, backups and moves. */
export const describeCounts = (mixes: number, collections: number) => `${plural(mixes, "mix", "mixes")} and ${plural(collections, "collection")}`;

/** Counts of the newer parts of an archive, e.g. "2 recipes, 1 project and 14 paints". */
export function describeOther(counts: Archive | { recipes: number; projects: number; paints: number }): string {
  // Accepts either the lists themselves or numbers already counted.
  const count = (value: unknown[] | number) => (typeof value === "number" ? value : value.length);
  const parts = [
    count(counts.recipes) && plural(count(counts.recipes), "recipe"),
    count(counts.projects) && plural(count(counts.projects), "project"),
    count(counts.paints) && plural(count(counts.paints), "paint"),
  ].filter((part): part is string => Boolean(part));
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0] || "";
}
