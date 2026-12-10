/*
 * The shapes of everything the app saves and passes around: mixes, collections, recipes, projects, paints.
 * Why: one shared list of types means every page, form and store agrees on what a mix or a recipe holds,
 * and TypeScript points at every place to update when one of them changes.
 *
 * Names ending in "Input" are what a form produces; the same name without it is the saved version, which
 * also has an id and a creation date.
 */

/** One paint inside a mix: which paint, and how many drops of it. */
export interface Paint {
  name: string;
  brand: string;
  /** Drop count as typed, e.g. "3". Kept as text so backups and share links round-trip exactly. */
  drops: string;
  swatch: string;
}

/** The recipe fields a mix form produces, and what share links carry. */
export interface MixInput {
  name: string;
  color: string;
  notes: string;
  /** "" for no photo, a data: URL, or (signed in / shared) a link to the stored photo. */
  image: string;
  paints: Paint[];
}

/** A saved mix. */
export interface Mix extends MixInput {
  id: string;
  createdAt: string;
  /** Cloud only: the photo's location in the private mix-photos bucket. */
  imagePath?: string | null;
  /** Starred mixes sit at the top of the archive. */
  favorite?: boolean;
}

/** A named group of mixes. It holds only their ids, so a mix can be in several without being copied. */
export interface Collection {
  id: string;
  name: string;
  mixIds: string[];
  createdAt?: string;
}

/** "have": on the shelf; "low": running out; "want": not owned yet, on the wishlist. */
export type PaintStatus = "have" | "low" | "want";

/** A paint in "My paints". */
export interface PaintInput {
  name: string;
  brand: string;
  /** The brand's range, e.g. "Warpaints Fanatic" or "Base". Empty or missing when not known. */
  range?: string;
  swatch: string;
  status: PaintStatus;
}

/** A saved entry on My paints. */
export interface OwnedPaint extends PaintInput {
  id: string;
  createdAt: string;
}

/** One step of a recipe: a role (base, shade…) painted with a saved mix or a single paint. */
export interface RecipeStep {
  role: string;
  /** A mix from the archive, or null when the step uses a single paint. */
  mixId: string | null;
  /** The single paint's name when mixId is null. */
  paint: string;
  note: string;
}

/** What the recipe form produces. */
export interface RecipeInput {
  name: string;
  notes: string;
  steps: RecipeStep[];
}

/** A saved recipe. */
export interface Recipe extends RecipeInput {
  id: string;
  createdAt: string;
}

/** One picture in a project: a progress photo or a reference image. */
export interface ProjectPhoto {
  id: string;
  /** A data: URL, or (signed in) a temporary link to the stored photo. */
  image: string;
  /** Cloud only: the photo's location in the private mix-photos bucket. */
  path?: string | null;
  caption: string;
  addedAt: string;
}

/** What the project form produces. Photos are added on the project's own page instead. */
export interface ProjectInput {
  name: string;
  notes: string;
  recipeIds: string[];
  mixIds: string[];
}

/** A saved project. */
export interface Project extends ProjectInput {
  id: string;
  createdAt: string;
  /** Progress photos, oldest first. */
  photos: ProjectPhoto[];
  /** Reference images: the look being aimed for (box art, a painted example, a scheme). Missing in older data. */
  references?: ProjectPhoto[];
  /** The photo or reference chosen to stand for the project. Null or missing: one is picked at random. */
  coverPhotoId?: string | null;
}

/** Which of a project's image lists: progress photos or reference images. */
export type ProjectImageKind = "progress" | "reference";

/** Everything one person has saved. This is also what a backup file holds. */
export interface Archive {
  mixes: Mix[];
  collections: Collection[];
  recipes: Recipe[];
  projects: Project[];
  paints: OwnedPaint[];
}

/** What the collection form produces. The id is missing for a new collection. */
export interface CollectionInput {
  id?: string;
  name: string;
  mixIds: string[];
}

/** Add a backup to the archive, or swap the archive for it. */
export type ImportMode = "merge" | "replace";

/** What an import did, for the message shown afterwards. */
export interface ImportResult {
  archive: Archive;
  addedMixes: number;
  skippedMixes: number;
  addedCollections: number;
  /** Recipes, projects and paints added. */
  addedOther: { recipes: number; projects: number; paints: number };
}

/** What a share link carries. The version lets a future format be told apart from today's links. */
export type SharePayload =
  | { version: 1; kind: "mix"; mix: MixInput }
  | { version: 1; kind: "collection"; name: string; mixes: MixInput[] };

/** What the share route shows: nothing, a spinner, a recipe, or an error. */
export type SharedLinkState =
  | null
  | { status: "loading" }
  | { status: "ready"; payload: SharePayload }
  | { status: "error"; message: string };

/** What the share dialog was opened for. */
export interface ShareTarget {
  kind: "mix" | "collection";
  title: string;
  mixes: Mix[];
  name?: string;
}

/** The link that was made, and how many photos fitted in it. */
export interface ShareLinkResult {
  url: string;
  short: boolean;
  photosIncluded: number;
  photosOmitted: number;
}
