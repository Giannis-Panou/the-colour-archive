/*
 * Returning to the same place on a page.
 * Why: pages in this app change without a reload, so the browser's own scroll memory doesn't work well. Without
 * this, going back from a mix would land at the top of the list every time.
 */

import { useEffect, useLayoutEffect } from "react";
import { useLocation } from "react-router";

const STORE_KEY = "the-colour-archive-scroll";
// Kept for this tab: each page's scroll position, by its address.
const positions = new Map<string, number>(readStored());

/** Positions from before a reload, skipping anything damaged. */
function readStored(): [string, number][] {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(STORE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter((entry): entry is [string, number] => Array.isArray(entry) && typeof entry[0] === "string" && typeof entry[1] === "number") : [];
  } catch {
    return [];
  }
}

/** Saves the newest 50 positions, to survive a reload. */
function writeStored() {
  try {
    sessionStorage.setItem(STORE_KEY, JSON.stringify([...positions].slice(-50)));
  } catch {
    // Remembered for as long as the page stays open.
  }
}

/**
 * Returns each page to where you left it: open a project, come back to Projects, and the list is
 * scrolled where it was. A page you haven't visited in this tab starts at the top.
 */
export function useScrollMemory() {
  const { pathname, search } = useLocation();
  const key = pathname + search;

  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.addEventListener("pagehide", writeStored);
    return () => window.removeEventListener("pagehide", writeStored);
  }, []);

  useLayoutEffect(() => {
    const target = positions.get(key) ?? 0;
    let frame = 0;
    let tries = 0;
    // Content can still be arriving (a list loading); wait a few frames until the page is tall enough.
    const restore = () => {
      const room = document.documentElement.scrollHeight - window.innerHeight;
      if (target <= room || tries >= 20) {
        window.scrollTo(0, Math.max(0, Math.min(target, room)));
        return;
      }
      tries += 1;
      frame = requestAnimationFrame(restore);
    };
    restore();

    const remember = () => positions.set(key, window.scrollY);
    // Stop restoring as soon as the person scrolls themselves.
    const takeOver = () => cancelAnimationFrame(frame);
    window.addEventListener("scroll", remember, { passive: true });
    window.addEventListener("wheel", takeOver, { passive: true });
    window.addEventListener("touchstart", takeOver, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", remember);
      window.removeEventListener("wheel", takeOver);
      window.removeEventListener("touchstart", takeOver);
      writeStored();
    };
  }, [key]);
}
