import { useLayoutEffect, useRef, type RefObject } from "react";
import { useLocation } from "react-router";

/**
 * How changing page looks. Being tried one at a time; the one picked stays and the rest go.
 * - "rise": the page content fades in over 140ms while rising 6px into place.
 * - "content-fade": only the page content fades in over 120ms; the rail and top bar stay still.
 * - "bar": the page shows at once and a 2px bar sweeps across the top in 150ms.
 */
export type PageTransition = "rise" | "content-fade" | "bar";

export const PAGE_TRANSITION: PageTransition = "rise";

export interface PageTransitionTargets {
  content: RefObject<HTMLElement | null>;
  bar: RefObject<HTMLElement | null>;
}

/**
 * Plays the page change. Only a new address plays it; search, filters and dialogs that change
 * the query don't, nor does the first page. Nothing moves for people who ask for reduced motion.
 */
export function usePageTransition({ content, bar }: PageTransitionTargets, kind: PageTransition = PAGE_TRANSITION) {
  const { pathname } = useLocation();
  // The address last shown, so the first page and repeat runs of the same address don't play it.
  const shown = useRef(pathname);

  // Before paint, so the new page never shows at full strength before a fade starts.
  useLayoutEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const target = (kind === "bar" ? bar : content).current;
    if (!target?.animate) return;

    const animation = kind === "bar"
      ? target.animate(
        [
          { transform: "scaleX(0)", opacity: 1 },
          { transform: "scaleX(1)", opacity: 1, offset: 0.79 },
          { transform: "scaleX(1)", opacity: 0 },
        ],
        { duration: 190, easing: "ease-out" },
      )
      : kind === "rise"
        // The top margin moves rather than a transform, which would shift a dialog opening on arrival.
        ? target.animate([{ opacity: 0, marginTop: "6px" }, { opacity: 1, marginTop: "0px" }], { duration: 140, easing: "ease-out" })
        : target.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
    return () => animation.cancel();
  }, [pathname, kind, content, bar]);
}
