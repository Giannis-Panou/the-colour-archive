/*
 * Connects sharing to the archive: making a link, and saving what someone else shared.
 * Why: lib/sharing.ts knows the link formats; this decides which kind to make and where a saved copy goes.
 */

import { useCallback } from "react";
import type { Mix, SharedLinkState, ShareLinkResult, ShareTarget } from "../types";
import type { ArchiveApi } from "./useArchive";
import { completeArchive } from "../lib/archive";
import { imageToDataUrl } from "../lib/images";
import { createCompressedLink, createShortLink, sharedMixes } from "../lib/sharing";
import { isSharePhotoUrl } from "../lib/validation";

interface SharingOptions {
  archive: ArchiveApi;
  signedIn: boolean;
  /** The share link the app was opened with, if any. */
  shared: SharedLinkState;
  showNotice: (message: string, duration?: number) => void;
}

/** Making share links, and saving a shared mix or collection into this archive. */
export function useSharing({ archive, signedIn, shared, showNotice }: SharingOptions) {
  /** A short link when signed in (with photos); otherwise, or if that fails, a compressed link. */
  const createShareLink = useCallback(async ({ kind, title, mixes }: ShareTarget): Promise<ShareLinkResult> => {
    // Only the mix itself: ids, dates and favourites stay private.
    const recipes = mixes.map(({ name, color, notes, image, paints }) => ({ name, color, notes, image, paints }));
    const payload = kind === "mix"
      ? { version: 1 as const, kind: "mix" as const, mix: recipes[0] }
      : { version: 1 as const, kind: "collection" as const, name: title, mixes: recipes };
    if (signedIn) {
      try {
        return await createShortLink(payload);
      } catch (error) {
        console.error("Could not create a short link; using a compressed link instead:", error);
      }
    }
    return createCompressedLink(payload);
  }, [signedIn]);

  /** "Save to my archive" on a shared page. Resolves true when it worked. */
  async function saveSharedRecipe(): Promise<boolean> {
    if (shared?.status !== "ready") return false;
    const { payload } = shared;
    // Photos in short links live in the public share folder; save embedded copies instead.
    const mixes: Mix[] = await Promise.all(sharedMixes(payload).map(async (mix) => ({
      ...mix,
      image: isSharePhotoUrl(mix.image) ? await imageToDataUrl(mix.image).catch(() => "") : mix.image,
      // Fresh ids every time, so saving the same link twice keeps two copies.
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    })));
    const collections = payload.kind === "collection"
      ? [{ id: crypto.randomUUID(), name: payload.name.trim() || "Shared collection", mixIds: mixes.map((mix) => mix.id), createdAt: new Date().toISOString() }]
      : [];
    const result = await archive.importArchive(completeArchive({ mixes, collections }), {
      mode: "merge",
      label: "shared",
      failureMessage: payload.kind === "mix" ? "This mix could not be saved. Your browser storage may be full." : "This collection could not be saved. Your browser storage may be full.",
    });
    if (!result) return false;
    const where = archive.kind === "cloud" ? "account" : "archive";
    // The shared page stays open after saving, so this notice stays on screen.
    showNotice(payload.kind === "mix" ? `Mix saved to your ${where}.` : `Collection saved to your ${where}.`, 0);
    return true;
  }

  return { createShareLink, saveSharedRecipe };
}
