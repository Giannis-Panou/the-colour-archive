import { useLayoutEffect, useRef, type RefObject } from "react";
import { useLocation, useNavigationType } from "react-router";

/**
 * How changing page looks. Being tried one at a time; the one picked stays and the rest go.
 * - "content-fade": only the page content fades in over 120ms; the rail and top bar stay still.
 * - "slide": the page content slides 12px in from the side over 180ms: from the right when you go
 *   further down the rail or deeper into a section, from the left when you go back up.
 * - "bar": the page shows at once and a 2px bar sweeps across the top in 150ms.
 */
export type PageTransition = "content-fade" | "slide" | "bar";

export const PAGE_TRANSITION: PageTransition = "slide";

// The rail's order, top to bottom; a page's place is its section, then how deep it sits.
const SECTIONS = ["", "mixes", "collections", "recipes", "projects", "paints", "profile"];

/** Whether moving between two addresses goes forward (down the rail, or deeper), or back. */
function goesForward(from: string, to: string) {
  const place = (path: string) => {
    const parts = path.split("/").filter(Boolean);
    const section = SECTIONS.indexOf(parts[0] ?? "");
    return [section === -1 ? SECTIONS.length : section, parts.length];
  };
  const [fromSection, fromDepth] = place(from);
  const [toSection, toDepth] = place(to);
  if (fromSection !== toSection) return toSection > fromSection;
  if (fromDepth !== toDepth) return toDepth > fromDepth;
  return null;
}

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
  const navigationType = useNavigationType();
  // The address last shown, so the first page and repeat runs of the same address don't play it.
  const shown = useRef(pathname);

  // Before paint, so the new page never shows at full strength before a fade starts.
  useLayoutEffect(() => {
    const from = shown.current;
    if (from === pathname) return;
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
      : kind === "slide"
        ? slide(target, goesForward(from, pathname) ?? navigationType !== "POP")
        : target.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
    return () => animation.cancel();
  }, [pathname, navigationType, kind, content, bar]);
}

/**
 * Moves the content with relative positioning rather than a transform: dialogs sit inside the
 * page, and a transform would shift one that opens as you arrive.
 */
function slide(target: HTMLElement, forward: boolean) {
  const start = forward ? "12px" : "-12px";
  return target.animate(
    [
      { opacity: 0, position: "relative", left: start },
      { opacity: 1, position: "relative", left: "0px" },
    ],
    { duration: 180, easing: "ease-out" },
  );
}
