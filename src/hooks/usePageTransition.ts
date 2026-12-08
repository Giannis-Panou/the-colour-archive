import { useLayoutEffect, useRef, type RefObject } from "react";
import { useLocation } from "react-router";

/**
 * Changing page fades the page content in over 120ms; the rail and top bar stay still.
 * Only a new address fades; search, filters and dialogs that change the query don't, nor does
 * the first page. Nothing moves for people who ask their device for reduced motion.
 */
export function usePageTransition(content: RefObject<HTMLElement | null>) {
  const { pathname } = useLocation();
  // The address last shown, so the first page and repeat runs of the same address don't fade.
  const shown = useRef(pathname);

  // Before paint, so the new page never shows at full strength before the fade starts.
  useLayoutEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    const element = content.current;
    if (!element?.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const fade = element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
    return () => fade.cancel();
  }, [pathname, content]);
}
