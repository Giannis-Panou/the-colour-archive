import { useEffect } from "react";

/** Search everything: Ctrl+K (⌘K) anywhere, or / when not typing, unless another dialog is open. */
export function useSearchShortcut(onOpen: () => void) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      // In a text field, / is just a character.
      const typing = Boolean(target?.closest("input, textarea, select, [contenteditable='true']"));
      const commandK = (event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "k";
      const slash = event.key === "/" && !typing && !event.ctrlKey && !event.metaKey && !event.altKey;
      if (!commandK && !slash) return;
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      // Ctrl+K and / have jobs of their own in some browsers.
      event.preventDefault();
      onOpen();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onOpen]);
}
