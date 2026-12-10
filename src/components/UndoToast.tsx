/*
 * The Undo message after deleting something.
 * Why: taking a mistake back is quicker than answering "Are you sure?" every single time.
 */

import { RotateCcw, Trash2 } from "lucide-react";
import { useEffect } from "react";

/** What the parent passes in. */
interface UndoToastProps {
  message: string;
  onUndo: () => void;
}

/** "“Moss” deleted. Undo": shown at the bottom while a delete can still be taken back. Ctrl+Z works too. */
export function UndoToast({ message, onUndo }: UndoToastProps) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey || event.key.toLowerCase() !== "z") return;
      // Inside a text field, Ctrl+Z undoes typing.
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      event.preventDefault();
      onUndo();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onUndo]);

  return (
    <div className="undo-toast" role="status">
      <Trash2 size={16} aria-hidden="true" />
      <span className="undo-message">{message}</span>
      <button className="undo-button" onClick={onUndo}><RotateCcw size={14} /> Undo</button>
    </div>
  );
}
