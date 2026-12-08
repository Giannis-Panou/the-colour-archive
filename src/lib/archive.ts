import type { Archive } from "../types";
import { plural } from "./validation";

export const emptyArchive = (): Archive => ({ mixes: [], collections: [], recipes: [], projects: [], paints: [] });

/** Fills in the lists a partial archive leaves out, e.g. a shared collection that only has mixes. */
export const completeArchive = (archive: Partial<Archive>): Archive => ({ ...emptyArchive(), ...archive });

export const isArchiveEmpty = (archive: Archive) => !archive.mixes.length && !archive.collections.length
  && !archive.recipes.length && !archive.projects.length && !archive.paints.length;

/** "14 mixes and 3 collections", for notices about imports, backups and moves. */
export const describeCounts = (mixes: number, collections: number) => `${plural(mixes, "mix", "mixes")} and ${plural(collections, "collection")}`;

/** Counts of the newer parts of an archive, e.g. "2 recipes, 1 project and 14 paints". */
export function describeOther(counts: Archive | { recipes: number; projects: number; paints: number }): string {
  const count = (value: unknown[] | number) => (typeof value === "number" ? value : value.length);
  const parts = [
    count(counts.recipes) && plural(count(counts.recipes), "recipe"),
    count(counts.projects) && plural(count(counts.projects), "project"),
    count(counts.paints) && plural(count(counts.paints), "paint"),
  ].filter((part): part is string => Boolean(part));
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0] || "";
}
