import { useLayoutEffect, useRef, type RefObject } from "react";
import { useLocation } from "react-router";

/**
 * How changing page looks. Being tried one at a time; the one picked stays and the rest go.
 * - "content-fade": only the page content fades in over 120ms; the rail and top bar stay still.
 * - "stagger": the page's title fades in first, and the rest follows 40ms later (160ms in all).
 * - "bar": the page shows at once and a 2px bar sweeps across the top in 150ms.
 */
export type PageTransition = "content-fade" | "stagger" | "bar";

export const PAGE_TRANSITION: PageTransition = "stagger";

const FADE = [{ opacity: 0 }, { opacity: 1 }];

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

    const animations = kind === "bar"
      ? [target.animate(
        [
          { transform: "scaleX(0)", opacity: 1 },
          { transform: "scaleX(1)", opacity: 1, offset: 0.79 },
          { transform: "scaleX(1)", opacity: 0 },
        ],
        { duration: 190, easing: "ease-out" },
      )]
      : kind === "stagger"
        ? stagger(target)
        : [target.animate(FADE, { duration: 120, easing: "ease-out" })];
    return () => animations.forEach((animation) => animation.cancel());
  }, [pathname, kind, content, bar]);
}

/** The title first, then everything beside it 40ms later. A page without a title fades as one. */
function stagger(content: HTMLElement) {
  const heading = content.querySelector<HTMLElement>(".page-heading");
  if (!heading?.parentElement) return [content.animate(FADE, { duration: 120, easing: "ease-out" })];
  const rest = [...heading.parentElement.children].filter((element): element is HTMLElement => element !== heading && element instanceof HTMLElement);
  return [
    heading.animate(FADE, { duration: 120, easing: "ease-out" }),
    // "backwards" keeps the rest hidden while it waits its turn.
    ...rest.map((element) => element.animate(FADE, { duration: 120, delay: 40, easing: "ease-out", fill: "backwards" })),
  ];
}
