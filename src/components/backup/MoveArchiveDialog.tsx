/*
 * Offers to move this browser's mixes into the account just signed in to. useMoveOffer.ts decides when.
 * Why a click outside doesn't close it: it's easy to do by accident, and this is about where your data lives.
 */

import { Upload } from "lucide-react";
import type { Archive } from "../../types";
import { plural } from "../../lib/validation";
import { ConfirmDialog } from "../ConfirmDialog";

/** What the parent passes in. */
interface MoveArchiveDialogProps {
  /** What this browser has saved from before signing in. */
  local: Archive;
  busy: boolean;
  error: string;
  onMove: () => void;
  onKeep: () => void;
  onClose: () => void;
}

/** After signing in: move the mixes saved in this browser into the account, or keep them here. */
export function MoveArchiveDialog({ local, busy, error, onMove, onKeep, onClose }: MoveArchiveDialogProps) {
  return (
    <ConfirmDialog
      id="move"
      className="import-dialog"
      icon={<Upload size={18} />}
      iconClassName="import-icon"
      title="Move this browser’s mixes to your account?"
      description={(
        <>
          This browser has <strong>{plural(local.mixes.length, "mix", "mixes")}</strong> and <strong>{plural(local.collections.length, "collection")}</strong> saved before you signed in.
          {" "}Moving them adds them to your account so they appear on every device, then clears them from this browser.
        </>
      )}
      onClose={onClose}
      closeOnBackdrop={false}
      actionsClassName="import-actions"
      actions={(
        <>
          <button onClick={onKeep} disabled={busy}>Keep them here</button>
          <button autoFocus className="confirm-primary" onClick={onMove} disabled={busy}>{busy ? "Moving…" : "Move to my account"}</button>
        </>
      )}
    >
      {error && <div className="form-error" role="alert">{error}</div>}
    </ConfirmDialog>
  );
}
