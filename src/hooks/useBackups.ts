/*
 * What the Export and Import buttons and "Load the sample" do.
 * Why: lib/backup.ts knows the file format; this connects it to the archive and the messages on screen.
 */

import { useState } from "react";
import type { Archive, ImportMode } from "../types";
import type { ArchiveApi } from "./useArchive";
import { describeCounts, describeOther, isArchiveEmpty } from "../lib/archive";
import { createBackupFile, downloadBlob, MAX_BACKUP_FILE_SIZE, parseBackup } from "../lib/backup";
import sampleArchiveUrl from "../../sample-archive.json?url";

interface BackupOptions {
  archive: ArchiveApi;
  showNotice: (message: string, duration?: number) => void;
  /** A backup file has been read and checked: ask how to import it. */
  onBackupReady: (backup: Archive) => void;
}

/** Export, import and the sample archive, with the error to show when one of them goes wrong. */
export function useBackups({ archive, showNotice, onBackupReady }: BackupOptions) {
  const [error, setError] = useState("");

  /** Downloads everything as one file. Signed in, the photos are fetched first so the file is complete. */
  async function exportBackup() {
    const ready = await archive.exportableArchive();
    if (!ready) return setError("The backup could not be created. Please try again.");
    try {
      const { blob, filename } = createBackupFile(ready);
      downloadBlob(blob, filename);
      setError("");
      const other = describeOther(ready);
      showNotice(`Backup downloaded with ${describeCounts(ready.mixes.length, ready.collections.length)}${other ? `, plus ${other}` : ""}.`, 4000);
    } catch (problem) {
      console.error("Could not export the archive:", problem);
      setError("The backup could not be created. Please try again.");
    }
  }

  /** Reads a chosen file; a valid backup goes on to onBackupReady. */
  async function chooseBackupFile(file: File) {
    if (file.size > MAX_BACKUP_FILE_SIZE) return setError("This file is too large to be a Colour Archive backup.");
    try {
      const backup = parseBackup(await file.text());
      if (isArchiveEmpty(backup)) throw new Error("This backup is empty. There is nothing to import.");
      setError("");
      onBackupReady(backup);
    } catch (problem) {
      console.error("Could not read the backup file:", problem);
      setError(problem instanceof Error ? problem.message : "The backup file could not be read.");
    }
  }

  /** Adds (merge) or swaps in (replace) a backup. Resolves true when it worked. */
  async function importBackup(backup: Archive, mode: ImportMode): Promise<boolean> {
    const result = await archive.importArchive(backup, { mode, label: "imported" });
    if (!result) return false;
    let message = mode === "replace"
      ? `Archive replaced with ${describeCounts(result.addedMixes, result.addedCollections)} from the backup.`
      : `Imported ${describeCounts(result.addedMixes, result.addedCollections)}.`;
    const other = describeOther(result.addedOther);
    if (other) message += ` Also added ${other}.`;
    if (result.skippedMixes) message += ` ${result.skippedMixes} ${result.skippedMixes === 1 ? "mix was" : "mixes were"} already in your archive.`;
    showNotice(message, 5000);
    return true;
  }

  /** The first-visit "Try the sample archive": sample-archive.json, added straight in. */
  async function loadSample() {
    try {
      const response = await fetch(sampleArchiveUrl);
      if (!response.ok) throw new Error(`The sample archive answered ${response.status}.`);
      const sample = parseBackup(await response.text());
      setError("");
      const result = await archive.importArchive(sample, { mode: "merge", label: "sample" });
      if (result) showNotice("The sample archive is in. Explore it, change it, or delete any of it when you’re ready for your own.", 6000);
    } catch (problem) {
      console.error("Could not load the sample archive:", problem);
      setError("The sample archive couldn’t be loaded. Check your connection and try again.");
    }
  }

  return { error, exportBackup, chooseBackupFile, importBackup, loadSample };
}
