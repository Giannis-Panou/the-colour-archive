import { TriangleAlert } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "../components/ConfirmDialog";

/**
 * Stops a form losing typed changes by accident. Pass what the form would save; `requestClose` closes
 * straight away when nothing has changed since it opened, and otherwise asks "Discard your changes?"
 * first. Render `prompt` inside the form's component; it stacks on top of the form.
 */
export function useDiscardGuard(values: unknown, onClose: () => void) {
  // Compared as text, so typing something and changing it back counts as no change.
  const current = JSON.stringify(values);
  const [initial, setInitial] = useState(current);
  const [asking, setAsking] = useState(false);
  const changed = current !== initial;

  /** What every way of closing the form should call: X, Cancel, Escape, outside click, the back gesture. */
  function requestClose() {
    if (changed) setAsking(true);
    else onClose();
  }

  const prompt = asking ? (
    <ConfirmDialog
      id="discard-changes"
      icon={<TriangleAlert size={18} />}
      title="Discard your changes?"
      description="What you've changed in this form hasn't been saved."
      onClose={() => setAsking(false)}
      actions={(
        <>
          <button autoFocus onClick={() => setAsking(false)}>Keep editing</button>
          <button className="confirm-delete" onClick={() => { setAsking(false); onClose(); }}>Discard</button>
        </>
      )}
    />
  ) : null;

  /** For a change that's already saved elsewhere (e.g. deleting a range): treat these values as the starting point. */
  function markUnchanged(saved: unknown) {
    setInitial(JSON.stringify(saved));
  }

  return { changed, requestClose, markUnchanged, prompt };
}
