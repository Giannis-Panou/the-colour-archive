/*
 * Asks what to do with a chosen backup file.
 * Why: "replace" deletes what's there now, so the file's contents are shown first and the safer choice, adding,
 * is the one already selected.
 */

import { Upload } from "lucide-react";
import type { Archive, ImportMode } from "../../types";
import { describeOther } from "../../lib/archive";
import { plural } from "../../lib/validation";
import { ConfirmDialog } from "../ConfirmDialog";

/** What the parent passes in. */
interface ImportBackupDialogProps {
  backup: Archive;
  /** How many mixes are in the archive now, to warn before replacing them. */
  currentMixes: number;
  signedIn: boolean;
  busy: boolean;
  error: string;
  onImport: (mode: ImportMode) => void;
  onClose: () => void;
}

/** "Import this backup?": add it to the archive, or replace the archive with it. */
export function ImportBackupDialog({ backup, currentMixes, signedIn, busy, error, onImport, onClose }: ImportBackupDialogProps) {
  const other = describeOther(backup);
  return (
    <ConfirmDialog
      id="import"
      className="import-dialog"
      icon={<Upload size={18} />}
      iconClassName="import-icon"
      title="Import this backup?"
      description={(
        <>
          It contains <strong>{plural(backup.mixes.length, "mix", "mixes")}</strong> and <strong>{plural(backup.collections.length, "collection")}</strong>
          {other && <>, plus <strong>{other}</strong></>}.
          {" "}Add them to your archive, or replace everything {signedIn ? "in your account" : "in this browser"} with the backup.
        </>
      )}
      onClose={onClose}
      actionsClassName="import-actions"
      actions={(
        <>
          <button onClick={onClose} disabled={busy}>Cancel</button>
          <button className="confirm-delete" onClick={() => onImport("replace")} disabled={busy}>Replace archive</button>
          <button autoFocus className="confirm-primary" onClick={() => onImport("merge")} disabled={busy}>{busy ? "Importing…" : "Add to archive"}</button>
        </>
      )}
    >
      {currentMixes > 0 && <p className="import-warning">Replacing deletes your current {plural(currentMixes, "mix", "mixes")}. Export a backup first if you might want them later.</p>}
      {error && <div className="form-error" role="alert">{error}</div>}
    </ConfirmDialog>
  );
}
