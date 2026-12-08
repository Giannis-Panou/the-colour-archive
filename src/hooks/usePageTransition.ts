import { useLayoutEffect, useRef, type MouseEvent, type RefObject } from "react";
import { useLocation, useNavigate } from "react-router";

/**
 * How changing page looks. Being tried one at a time; the one picked stays and the rest go.
 * - "content-fade": only the page content fades in over 120ms; the rail and top bar stay still.
 * - "expand": a collection, project or brand card grows into the page it opens (200ms). Other
 *   page changes use the content fade.
 * - "bar": the page shows at once and a 2px bar sweeps across the top in 150ms.
 */
export type PageTransition = "content-fade" | "expand" | "bar";

export const PAGE_TRANSITION: PageTransition = "expand";

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// A card waiting for its page to arrive: called with the page content once the new page is in.
let arriving: ((content: HTMLElement | null) => void) | null = null;

/**
 * For a card that opens a page: returns its click handler. With "expand", the browser's view
 * transition grows the card into the page content. Clicks that open a new tab, browsers without
 * view transitions, and reduced motion get the ordinary link.
 */
export function useCardExpand() {
  const navigate = useNavigate();
  return (to: string) => (event: MouseEvent<HTMLElement>) => {
    if (PAGE_TRANSITION !== "expand" || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!document.startViewTransition || reducedMotion()) return;
    event.preventDefault();

    const card = event.currentTarget;
    let content: HTMLElement | null = null;
    // The card and the page content share a name, so the browser animates one into the other.
    card.style.viewTransitionName = "card-expand";
    const transition = document.startViewTransition(() => new Promise<void>((resolve) => {
      const arrive = (page: HTMLElement | null) => {
        window.clearTimeout(timer);
        arriving = null;
        content = page;
        card.style.viewTransitionName = "";
        if (page) page.style.viewTransitionName = "card-expand";
        resolve();
      };
      // Should the page not arrive, the screen isn't held frozen.
      const timer = window.setTimeout(() => arrive(null), 300);
      arriving = arrive;
      navigate(to);
    }));
    transition.finished.finally(() => {
      card.style.viewTransitionName = "";
      if (content) content.style.viewTransitionName = "";
    });
  };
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
  const location = useLocation();
  const { pathname } = location;
  // The address last shown, so the first page and repeat runs of the same address don't play it.
  const shown = useRef(pathname);

  // Before paint, so the new page never shows at full strength before a fade starts.
  useLayoutEffect(() => {
    // A card opened this page: hand over the content for it to grow into.
    if (arriving) {
      shown.current = pathname;
      arriving(content.current);
      return;
    }
    if (shown.current === pathname) return;
    shown.current = pathname;
    if (reducedMotion()) return;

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
      : target.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
    return () => animation.cancel();
  }, [location, pathname, kind, content, bar]);
}
