/*
 * The list of everything the app can do with an archive, whichever place it's saved in.
 * Why: localStore.ts and cloudStore.ts both promise to do all of this, so the pages are written once and work
 * the same signed in or out.
 */

import type {
  Archive, Collection, CollectionInput, ImportMode, ImportResult, Mix, MixInput,
  OwnedPaint, PaintInput, Project, ProjectImageKind, ProjectInput, Recipe, RecipeInput,
} from "../../types";

/** A photo to add to a project: the prepared image as a data URL, and its caption. */
export interface NewProjectPhoto {
  image: string;
  caption: string;
}

/**
 * Where an archive lives. The browser store and the Supabase store implement the same operations,
 * so the rest of the app never branches on whether someone is signed in.
 * Every method throws a StoreError (or an error describeStoreError understands) on failure.
 */
export interface ArchiveStore {
  readonly kind: "local" | "cloud";
  /** Loads everything. `warning` explains anything that couldn't be read. */
  load(): Promise<{ archive: Archive; warning: string }>;
  /** Creates a mix (existing = null) or updates one. Returns the saved mix. */
  saveMix(values: MixInput, existing: Mix | null): Promise<Mix>;
  /** Stars or unstars a mix. */
  setFavorite(mix: Mix, favorite: boolean): Promise<Mix>;
  /** Deletes a mix and removes it from every collection. Recipes and projects keep a gap where it was. */
  deleteMix(mix: Mix): Promise<void>;
  /** Deletes several mixes as one change, removing them from every collection. */
  deleteMixes(mixes: Mix[]): Promise<void>;
  saveCollection(values: CollectionInput, existing: Collection | null): Promise<Collection>;
  deleteCollection(id: string): Promise<void>;

  saveRecipe(values: RecipeInput, existing: Recipe | null): Promise<Recipe>;
  deleteRecipe(id: string): Promise<void>;
  /** Creates or updates a project's details. Its photos are kept as they are. */
  saveProject(values: ProjectInput, existing: Project | null): Promise<Project>;
  deleteProject(project: Project): Promise<void>;
  /** Adds progress photos or reference images (data URLs) as one change; returns the updated project. */
  addProjectPhotos(project: Project, photos: NewProjectPhoto[], kind: ProjectImageKind): Promise<Project>;
  /** Removes a progress photo or reference image. If it was the cover, the cover goes back to random. */
  removeProjectPhoto(project: Project, photoId: string): Promise<Project>;
  /** Chooses the image that stands for the project; null goes back to a random one. */
  setProjectCover(project: Project, photoId: string | null): Promise<Project>;
  savePaint(values: PaintInput, existing: OwnedPaint | null): Promise<OwnedPaint>;
  deletePaint(id: string): Promise<void>;
  /** Takes several paints off My paints as one change. */
  deletePaints(ids: string[]): Promise<void>;

  /** Adds (merge) or swaps in (replace) a whole archive. `label` names renamed collections, e.g. "shared". */
  importArchive(archive: Archive, options: { mode: ImportMode; label: string; failureMessage?: string }): Promise<ImportResult>;
  /** The archive as a backup file needs it: every photo embedded as a data URL. */
  prepareExport(archive: Archive): Promise<Archive>;
}
