/*
 * The heart of the app: the archive on screen, and every way to change it.
 * Why: all changes go through here, so saving, error messages, the busy state and Undo work the same for a
 * mix, a paint or a project. Each change is saved first and shown only once that worked, so the screen never
 * shows something that wasn't kept. Deletes are the exception: they hide at once and can be undone.
 */

import type { User } from "@supabase/supabase-js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  Archive, Collection, CollectionInput, ImportMode, ImportResult, Mix, MixInput,
  OwnedPaint, PaintInput, Project, ProjectImageKind, ProjectInput, Recipe, RecipeInput,
} from "../types";
import { emptyArchive } from "../lib/archive";
import { describeStoreError } from "../lib/errors";
import { createCloudStore } from "../lib/stores/cloudStore";
import { localStore, readLocalArchive } from "../lib/stores/localStore";
import type { ArchiveStore, NewProjectPhoto } from "../lib/stores/types";

const EMPTY: Archive = emptyArchive();

interface Options {
  user: User | null;
  authReady: boolean;
  /** A saved sign-in exists, so wait for the account instead of showing this browser's archive first. */
  startsSignedIn: boolean;
}

/** What was last loaded, and for which store and reload; anything else on screen is still loading. */
interface Loaded {
  key: string;
  archive: Archive;
  failed: boolean;
}

/** The lists whose items are saved and deleted the same way. Collections aren't here: they hold mix ids. */
type ItemList = "mixes" | "recipes" | "projects" | "paints";

/** How long a delete can be undone before it really happens. */
export const UNDO_DELETE_MS = 7000;

/** What a delete hides while it can still be undone, by id. */
export interface HiddenItems {
  mixes?: string[];
  collections?: string[];
  recipes?: string[];
  projects?: string[];
  paints?: string[];
  /** Project photos and reference images. */
  photos?: string[];
}

/** Everything needed to hide something now and delete it a little later. */
export interface DeleteRequest {
  /** Shown with the Undo button, e.g. "“Moss” deleted." */
  message: string;
  hidden: HiddenItems;
  /** Really deletes; resolves false when it failed (the error is already recorded). */
  commit: () => Promise<boolean>;
}

interface PendingDelete extends DeleteRequest {
  id: number;
}

/** The archive without anything waiting to be deleted. */
function withoutHidden(archive: Archive, pending: PendingDelete[]): Archive {
  if (!pending.length) return archive;
  const ids = (key: keyof HiddenItems) => new Set(pending.flatMap((item) => item.hidden[key] ?? []));
  const [mixes, collections, recipes, projects, paints, photos] = (["mixes", "collections", "recipes", "projects", "paints", "photos"] as const).map(ids);
  return {
    ...archive,
    mixes: archive.mixes.filter((mix) => !mixes.has(mix.id)),
    collections: archive.collections
      .filter((collection) => !collections.has(collection.id))
      .map((collection) => (mixes.size ? { ...collection, mixIds: collection.mixIds.filter((id) => !mixes.has(id)) } : collection)),
    recipes: archive.recipes.filter((recipe) => !recipes.has(recipe.id)),
    projects: archive.projects
      .filter((project) => !projects.has(project.id))
      .map((project) => (photos.size ? {
        ...project,
        photos: project.photos.filter((photo) => !photos.has(photo.id)),
        ...(project.references ? { references: project.references.filter((photo) => !photos.has(photo.id)) } : {}),
      } : project)),
    paints: archive.paints.filter((paint) => !paints.has(paint.id)),
  };
}

/** Puts a saved item into its list: replaces the one with its id, or adds it. */
function place<T extends { id: string }>(list: T[], item: T, newAt: "start" | "end"): T[] {
  if (list.some((entry) => entry.id === item.id)) return list.map((entry) => (entry.id === item.id ? item : entry));
  return newAt === "start" ? [item, ...list] : [...list, item];
}

/**
 * The archive on screen and every change to it. Signed out it uses browser storage, signed in it
 * uses Supabase; callers never need to know which.
 */
export function useArchive({ user, authReady, startsSignedIn }: Options) {
  const userId = user?.id ?? null;
  const store: ArchiveStore = useMemo(() => (userId ? createCloudStore(userId) : localStore), [userId]);
  // Until Supabase confirms a saved sign-in, showing anything would flash the wrong archive.
  const waitingForAuth = startsSignedIn && !authReady;
  const [reloadCount, setReloadCount] = useState(0);
  const loadKey = `${userId ?? "local"}:${reloadCount}`;

  // Signed out, the browser archive is read synchronously so the first render already shows it.
  const [loaded, setLoaded] = useState<Loaded>(() => (startsSignedIn
    ? { key: "", archive: EMPTY, failed: false }
    : { key: "local:0", archive: readLocalArchive().archive, failed: false }));
  const [error, setError] = useState(() => (startsSignedIn ? "" : readLocalArchive().warning));
  // True while something is being saved. Buttons are disabled, so a double click can't save twice.
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (waitingForAuth) return undefined;
    // If the account changes while this is loading, the late answer is ignored.
    let cancelled = false;
    store.load().then(
      ({ archive, warning }) => {
        if (cancelled) return;
        setLoaded({ key: loadKey, archive, failed: false });
        setError(warning);
      },
      (loadError: unknown) => {
        if (cancelled) return;
        console.error("Could not load the archive:", loadError);
        setLoaded({ key: loadKey, archive: EMPTY, failed: true });
        setError(describeStoreError(loadError, "Your archive couldn't be loaded from your account. Try again in a moment."));
      },
    );
    return () => { cancelled = true; };
  }, [store, waitingForAuth, loadKey]);

  // Deletes that can still be undone: hidden from the screen, and really deleted after a few seconds.
  // `waitingId` is the one Undo would bring back; older ones are already being carried out.
  const [pending, setPending] = useState<PendingDelete[]>([]);
  const [waitingId, setWaitingId] = useState<number | null>(null);
  const waiting = useRef<{ item: PendingDelete; timer: number } | null>(null);

  // Until this store's data arrives, show nothing rather than the previous store's (e.g. after signing out).
  const current = loaded.key === loadKey;
  const stored = current ? loaded.archive : EMPTY;
  const archive = useMemo(() => withoutHidden(stored, pending), [stored, pending]);
  // The archive as saved, hidden items included, for deletes carried out after a wait.
  const storedRef = useRef(stored);
  useEffect(() => { storedRef.current = stored; }, [stored]);
  // `run` below needs commitPendingDelete, which needs `run`. Going through a ref breaks the circle.
  const commitRef = useRef<() => Promise<void>>(async () => {});
  /** Changes the copy on screen, after the store has saved the change. */
  const update = useCallback((change: (archive: Archive) => Archive) => {
    setLoaded((previous) => ({ ...previous, archive: change(previous.archive) }));
  }, []);

  /** Runs one change. Returns its result, or null after recording a readable error. */
  const run = useCallback(async <T,>(task: () => Promise<T>, fallback: string): Promise<T | null> => {
    // Any other change carries out a delete that's waiting for Undo first, so the two never overlap.
    if (waiting.current) await commitRef.current();
    setBusy(true);
    try {
      const result = await task();
      setError("");
      return result;
    } catch (taskError) {
      console.error(fallback, taskError);
      setError(describeStoreError(taskError, fallback));
      return null;
    } finally {
      setBusy(false);
    }
  }, []);

  /** Runs a change that saves one item, then puts the saved item into its list on screen. */
  const saveInto = useCallback(async <T extends { id: string }>(list: ItemList, task: () => Promise<T>, fallback: string, newAt: "start" | "end" = "start") => {
    const saved = await run(task, fallback);
    if (saved) update((previous) => ({ ...previous, [list]: place(previous[list] as unknown as T[], saved, newAt) }));
    return saved;
  }, [run, update]);

  /** Runs a delete, then takes the item off the screen. */
  const removeFrom = useCallback(async (list: Exclude<ItemList, "mixes">, id: string, task: () => Promise<void>, fallback: string) => {
    const done = await run(async () => { await task(); return true; }, fallback);
    if (done) update((previous) => ({ ...previous, [list]: (previous[list] as { id: string }[]).filter((item) => item.id !== id) }));
    return Boolean(done);
  }, [run, update]);

  const saveMix = useCallback((values: MixInput, existing: Mix | null) => saveInto("mixes",
    () => store.saveMix(values, existing), "This mix couldn't be saved to your account. Try again in a moment."), [saveInto, store]);

  const setFavorite = useCallback((mix: Mix, favorite: boolean) => saveInto("mixes",
    () => store.setFavorite(mix, favorite), "This mix couldn't be updated. Try again in a moment."), [saveInto, store]);

  // Mixes have their own deletes because a deleted mix also has to leave its collections.
  const deleteMix = useCallback(async (mix: Mix) => {
    const done = await run(async () => { await store.deleteMix(mix); return true; }, "This mix couldn't be deleted. Try again in a moment.");
    if (done) update((previous) => ({
      ...previous,
      mixes: previous.mixes.filter((item) => item.id !== mix.id),
      collections: previous.collections.map((collection) => ({ ...collection, mixIds: collection.mixIds.filter((id) => id !== mix.id) })),
    }));
    return Boolean(done);
  }, [run, store, update]);

  const deleteMixes = useCallback(async (selected: Mix[]) => {
    const ids = new Set(selected.map((mix) => mix.id));
    const done = await run(async () => { await store.deleteMixes(selected); return true; }, "These mixes couldn't be deleted. Try again in a moment.");
    if (done) update((previous) => ({
      ...previous,
      mixes: previous.mixes.filter((item) => !ids.has(item.id)),
      collections: previous.collections.map((collection) => ({ ...collection, mixIds: collection.mixIds.filter((id) => !ids.has(id)) })),
    }));
    return Boolean(done);
  }, [run, store, update]);

  const deletePaints = useCallback(async (paintIds: string[]) => {
    const ids = new Set(paintIds);
    const done = await run(async () => { await store.deletePaints(paintIds); return true; }, "These paints couldn't be removed. Try again in a moment.");
    if (done) update((previous) => ({ ...previous, paints: previous.paints.filter((paint) => !ids.has(paint.id)) }));
    return Boolean(done);
  }, [run, store, update]);

  /**
   * Deletes a range you added: every paint of that brand saved with it goes back to no range (the
   * list's best guess, or Other paints). Returns how many paints changed, or null if it failed.
   */
  const deleteRange = useCallback(async (brand: string, range: string) => {
    const sameBrand = (paint: OwnedPaint) => paint.brand.trim().toLowerCase() === brand.trim().toLowerCase();
    const affected = archive.paints.filter((paint) => sameBrand(paint) && (paint.range ?? "").trim() === range.trim());
    const saved = await run(async () => {
      const results: OwnedPaint[] = [];
      for (const paint of affected) results.push(await store.savePaint({ ...paint, range: "" }, paint));
      return results;
    }, "This range couldn't be deleted. Try again in a moment.");
    if (!saved) return null;
    update((previous) => ({ ...previous, paints: previous.paints.map((paint) => saved.find((item) => item.id === paint.id) ?? paint) }));
    return saved.length;
  }, [archive.paints, run, store, update]);

  const saveCollection = useCallback(async (values: CollectionInput, existing: Collection | null) => {
    const saved = await run(() => store.saveCollection(values, existing), "This collection couldn't be saved to your account. Try again in a moment.");
    if (saved) update((previous) => ({ ...previous, collections: place(previous.collections, saved, "end") }));
    return saved;
  }, [run, store, update]);

  const deleteCollection = useCallback(async (id: string) => {
    const done = await run(async () => { await store.deleteCollection(id); return true; }, "This collection couldn't be deleted. Try again in a moment.");
    if (done) update((previous) => ({ ...previous, collections: previous.collections.filter((collection) => collection.id !== id) }));
    return Boolean(done);
  }, [run, store, update]);

  const saveRecipe = useCallback((values: RecipeInput, existing: Recipe | null) => saveInto("recipes",
    () => store.saveRecipe(values, existing), "This recipe couldn't be saved. Try again in a moment."), [saveInto, store]);
  const deleteRecipe = useCallback((id: string) => removeFrom("recipes", id,
    () => store.deleteRecipe(id), "This recipe couldn't be deleted. Try again in a moment."), [removeFrom, store]);

  const saveProject = useCallback((values: ProjectInput, existing: Project | null) => saveInto("projects",
    () => store.saveProject(values, existing), "This project couldn't be saved. Try again in a moment."), [saveInto, store]);
  const deleteProject = useCallback((project: Project) => removeFrom("projects", project.id,
    () => store.deleteProject(project), "This project couldn't be deleted. Try again in a moment."), [removeFrom, store]);
  const addProjectPhotos = useCallback((project: Project, photos: NewProjectPhoto[], kind: ProjectImageKind) => saveInto("projects",
    () => store.addProjectPhotos(project, photos, kind),
    photos.length === 1 ? "This photo couldn't be saved. Try again in a moment." : "These photos couldn't be saved. Try again in a moment."), [saveInto, store]);
  const removeProjectPhoto = useCallback((project: Project, photoId: string) => saveInto("projects",
    () => store.removeProjectPhoto(project, photoId), "This photo couldn't be removed. Try again in a moment."), [saveInto, store]);
  const setProjectCover = useCallback((project: Project, photoId: string | null) => saveInto("projects",
    () => store.setProjectCover(project, photoId), "The cover couldn't be saved. Try again in a moment."), [saveInto, store]);

  // For deletes carried out after the Undo wait: they use the project as saved, with every photo.
  const deleteProjectById = useCallback(async (id: string) => {
    const project = storedRef.current.projects.find((item) => item.id === id);
    return project ? deleteProject(project) : true;
  }, [deleteProject]);
  const removeProjectPhotoById = useCallback(async (projectId: string, photoId: string) => {
    const project = storedRef.current.projects.find((item) => item.id === projectId);
    return project ? Boolean(await removeProjectPhoto(project, photoId)) : true;
  }, [removeProjectPhoto]);

  const savePaint = useCallback((values: PaintInput, existing: OwnedPaint | null) => saveInto("paints",
    () => store.savePaint(values, existing), "This paint couldn't be saved. Try again in a moment.", "end"), [saveInto, store]);
  const deletePaint = useCallback((id: string) => removeFrom("paints", id,
    () => store.deletePaint(id), "This paint couldn't be removed. Try again in a moment."), [removeFrom, store]);

  /** Carries out the delete waiting for Undo now. Its items stay hidden until it has finished. */
  const commitPendingDelete = useCallback(async () => {
    const next = waiting.current;
    if (!next) return;
    waiting.current = null;
    window.clearTimeout(next.timer);
    setWaitingId((id) => (id === next.item.id ? null : id));
    await next.item.commit();
    // Done, or failed: then the item comes back, with the error showing.
    setPending((items) => items.filter((item) => item.id !== next.item.id));
  }, []);

  useEffect(() => { commitRef.current = commitPendingDelete; }, [commitPendingDelete]);

  /**
   * Hides something straight away and deletes it after a few seconds, unless Undo is pressed.
   * Only one delete waits at a time: a new one carries out the previous one first.
   */
  const deleteWithUndo = useCallback((request: DeleteRequest) => {
    void commitPendingDelete();
    const item: PendingDelete = { ...request, id: Date.now() + Math.random() };
    waiting.current = { item, timer: window.setTimeout(() => { void commitPendingDelete(); }, UNDO_DELETE_MS) };
    setPending((items) => [...items, item]);
    setWaitingId(item.id);
  }, [commitPendingDelete]);

  /** Brings back what's waiting to be deleted. Returns its message, or null if nothing was waiting. */
  const undoDelete = useCallback(() => {
    const next = waiting.current;
    if (!next) return null;
    waiting.current = null;
    window.clearTimeout(next.timer);
    setWaitingId(null);
    setPending((items) => items.filter((item) => item.id !== next.item.id));
    return next.item.message;
  }, []);

  // Closing or leaving the page carries out a waiting delete instead of quietly dropping it,
  // and so does switching account (signing in or out), against the store it was made in.
  useEffect(() => {
    const finish = () => { void commitPendingDelete(); };
    window.addEventListener("pagehide", finish);
    return () => {
      window.removeEventListener("pagehide", finish);
      finish();
    };
  }, [store, commitPendingDelete]);

  const importArchive = useCallback(async (incoming: Archive, options: { mode: ImportMode; label: string; failureMessage?: string }): Promise<ImportResult | null> => {
    const result = await run(() => store.importArchive(incoming, options), options.failureMessage || "The backup couldn't be imported to your account. Try again in a moment.");
    if (result) update(() => result.archive);
    return result;
  }, [run, store, update]);

  /** The archive with every photo embedded, ready to write to a backup file. */
  const exportableArchive = useCallback(() => run(() => store.prepareExport(archive), "The backup could not be created. Please try again."), [run, store, archive]);

  return {
    kind: store.kind,
    archive,
    mixes: archive.mixes,
    collections: archive.collections,
    recipes: archive.recipes,
    projects: archive.projects,
    paints: archive.paints,
    loading: waitingForAuth || !current,
    loadFailed: current && loaded.failed,
    error,
    setError,
    busy,
    reload: useCallback(() => setReloadCount((count) => count + 1), []),
    saveMix,
    setFavorite,
    deleteMix,
    deleteMixes,
    saveCollection,
    deleteCollection,
    saveRecipe,
    deleteRecipe,
    saveProject,
    deleteProject,
    addProjectPhotos,
    setProjectCover,
    removeProjectPhoto,
    deleteProjectById,
    removeProjectPhotoById,
    savePaint,
    deletePaint,
    deletePaints,
    deleteRange,
    deleteWithUndo,
    undoDelete,
    commitPendingDelete,
    /** The delete Undo would bring back, if any. */
    pendingDelete: pending.find((item) => item.id === waitingId) ?? null,
    importArchive,
    exportableArchive,
  };
}

/** What this hook gives back, as a type for the pages that receive it. */
export type ArchiveApi = ReturnType<typeof useArchive>;
