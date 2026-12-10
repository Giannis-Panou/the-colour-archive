/*
 * The "Move this browser's mixes to your account?" question after signing in.
 * Why: signing in switches to the account's archive, so mixes made before that would seem to have vanished.
 */

import { useMemo, useState } from "react";
import type { Archive } from "../types";
import type { ArchiveApi } from "./useArchive";
import { describeCounts, isArchiveEmpty } from "../lib/archive";
import { clearLocalArchive, readLocalArchive } from "../lib/stores/localStore";

/** Remembers who answered "Keep them here", by account, so someone else signing in is still asked. */
const MOVE_DISMISSED_KEY = "the-colour-archive-move-dismissed";

/**
 * After signing in, offers once to move this browser's archive into the account. Answering or closing
 * hides the offer for this visit; "Keep them here" hides it for good on this browser.
 */
export function useMoveOffer({ archive, userId, showNotice }: {
  archive: ArchiveApi;
  userId: string | undefined;
  showNotice: (message: string, duration?: number) => void;
}) {
  const [answeredFor, setAnsweredFor] = useState<string | null>(null);

  const offer: Archive | null = useMemo(() => {
    if (!userId || archive.kind !== "cloud" || archive.loading || archive.loadFailed || answeredFor === userId) return null;
    try { if (localStorage.getItem(MOVE_DISMISSED_KEY) === userId) return null; } catch { /* storage unavailable */ }
    const { archive: local } = readLocalArchive();
    return isArchiveEmpty(local) ? null : local;
  }, [userId, archive.kind, archive.loading, archive.loadFailed, answeredFor]);

  /** Copies everything into the account. This browser's copy is cleared only once that has worked. */
  async function move() {
    if (!offer || !userId) return;
    const result = await archive.importArchive(offer, {
      mode: "merge",
      label: "from this browser",
      failureMessage: "Your mixes couldn't be moved to your account. Nothing was removed from this browser.",
    });
    if (!result) return;
    try { clearLocalArchive(); } catch (error) { console.error("Could not clear the browser archive after moving it:", error); }
    setAnsweredFor(userId);
    showNotice(`Moved ${describeCounts(result.addedMixes, result.addedCollections)} to your account.`, 5000);
  }

  /** "Keep them here": don't ask this account again. */
  function keep() {
    try { if (userId) localStorage.setItem(MOVE_DISMISSED_KEY, userId); } catch { /* storage unavailable */ }
    setAnsweredFor(userId ?? null);
  }

  /** Closed without an answer: ask again next visit. */
  function dismiss() {
    setAnsweredFor(userId ?? null);
  }

  return { offer, move, keep, dismiss };
}
