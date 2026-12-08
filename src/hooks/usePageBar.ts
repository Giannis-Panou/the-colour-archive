import { useLayoutEffect, useRef, type RefObject } from "react";
import { useLocation } from "react-router";

/**
 * The new page shows at once, and a thin bar in the theme's colour sweeps across the top
 * (150ms, then a quick fade) to mark the change. Only a new address sweeps; search, filters and
 * dialogs that change the query don't. Nothing moves for people who ask for reduced motion.
 */
export function usePageBar(ref: RefObject<HTMLElement | null>) {
  const { pathname } = useLocation();
  // The address last shown, so the first page and repeat runs of the same address don't sweep.
  const shown = useRef(pathname);

  useLayoutEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    const bar = ref.current;
    if (!bar?.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    bar.animate(
      [
        { transform: "scaleX(0)", opacity: 1 },
        { transform: "scaleX(1)", opacity: 1, offset: 0.79 },
        { transform: "scaleX(1)", opacity: 0 },
      ],
      { duration: 190, easing: "ease-out" },
    );
  }, [pathname, ref]);
}
