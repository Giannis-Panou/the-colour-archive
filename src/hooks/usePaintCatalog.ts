import { useEffect, useState } from "react";
import { loadPaintCatalog, type PaintCatalog } from "../lib/paintCatalog";

/**
 * The built-in paint list, loaded the first time a form needs it. Null until it arrives, or if it
 * can't be loaded (offline before it was ever downloaded), in which case colours are picked by hand.
 */
export function usePaintCatalog(): PaintCatalog | null {
  const [catalog, setCatalog] = useState<PaintCatalog | null>(null);
  useEffect(() => {
    let cancelled = false;
    loadPaintCatalog().then(
      (loaded) => { if (!cancelled) setCatalog(loaded); },
      (error: unknown) => console.error("Could not load the paint list:", error),
    );
    return () => { cancelled = true; };
  }, []);
  return catalog;
}
