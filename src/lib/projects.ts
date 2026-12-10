/*
 * A project's two lists of pictures, and which picture stands for it on cards and the home page.
 * Why: the same question ("which photo do I show?") comes up on three pages, and must get the same answer.
 */

import type { Project, ProjectImageKind, ProjectPhoto } from "../types";

/** Enough for a project's story without filling browser storage. Applies to each list separately. */
export const MAX_PROJECT_PHOTOS = 12;

/** A project's progress photos or reference images. */
export const imagesOf = (project: Project, kind: ProjectImageKind): ProjectPhoto[] =>
  (kind === "progress" ? project.photos : project.references ?? []);

/** Every image the project holds, progress photos first. */
export const allImages = (project: Project): ProjectPhoto[] => [...project.photos, ...(project.references ?? [])];

/** The image chosen as the cover, if it's still there. */
export const chosenCover = (project: Project): ProjectPhoto | undefined =>
  (project.coverPhotoId ? allImages(project).find((photo) => photo.id === project.coverPhotoId) : undefined);

// When no cover is chosen, one is picked at random and kept for this visit, so a project doesn't
// change its picture every time the page redraws.
const randomPicks = new Map<string, string>();

/**
 * The image that stands for the project on cards and tiles: the chosen cover, otherwise a random
 * progress photo (or a random reference image when there are no progress photos yet).
 */
export function projectCover(project: Project, random: () => number = Math.random): ProjectPhoto | undefined {
  const chosen = chosenCover(project);
  if (chosen) return chosen;
  const pool = project.photos.length ? project.photos : project.references ?? [];
  if (!pool.length) return undefined;
  const kept = pool.find((photo) => photo.id === randomPicks.get(project.id));
  if (kept) return kept;
  const pick = pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
  randomPicks.set(project.id, pick.id);
  return pick;
}

/** For tests: forget the random picks. */
export function resetCoverPicks() {
  randomPicks.clear();
}
