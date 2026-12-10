/*
 * Remembering a page's search, filters and sort.
 * Why: opening a mix and coming back used to clear the search. Used instead of useState wherever a choice
 * should still be there when you return.
 */

import { useCallback, useEffect, useState, type SetStateAction } from "react";

/** Put before every name, to keep these apart from the archive's own data. */
const PREFIX = "the-colour-archive-view:";

/** The browser's storage, or null when it's blocked. */
function storage(kind: "session" | "local"): Storage | null {
  try {
    return kind === "session" ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
}

/** A remembered value, if there is one and it still makes sense. */
function load<T>(kind: "session" | "local", key: string, initial: T, accept: (value: unknown) => boolean): T {
  try {
    const raw = storage(kind)?.getItem(PREFIX + key);
    if (raw != null) {
      const value: unknown = JSON.parse(raw);
      if (accept(value)) return value as T;
    }
  } catch {
    // Damaged or blocked storage: use the default.
  }
  return initial;
}

/**
 * State that survives leaving a page and coming back, such as a search, a filter or a sort.
 * "session" keeps it for this tab until it's closed; "local" keeps it for good (for preferences like a sort).
 * `accept` checks a stored value before it's used, so a damaged or outdated one falls back to `initial`.
 */
export function usePageState<T>(key: string, initial: T, accept: (value: unknown) => boolean, kind: "session" | "local" = "session") {
  const [entry, setEntry] = useState(() => ({ key, value: load(kind, key, initial, accept) }));
  let current = entry;
  // The same page showing something else (another brand, another collection): load what that one had.
  if (entry.key !== key) {
    current = { key, value: load(kind, key, initial, accept) };
    setEntry(current);
  }

  const initialJson = JSON.stringify(initial);
  useEffect(() => {
    try {
      // The default isn't stored, so storage only holds what was actually changed.
      if (JSON.stringify(entry.value) === initialJson) storage(kind)?.removeItem(PREFIX + entry.key);
      else storage(kind)?.setItem(PREFIX + entry.key, JSON.stringify(entry.value));
    } catch {
      // Remembered for as long as the page stays open.
    }
  }, [entry, initialJson, kind]);

  /** Works like useState's setter: give it a value, or a function of the current one. */
  const set = useCallback((next: SetStateAction<T>) => {
    setEntry((previous) => ({ key: previous.key, value: typeof next === "function" ? (next as (value: T) => T)(previous.value) : next }));
  }, []);

  return [current.value, set] as const;
}

// Ready-made checks for `accept`.
export const isString = (value: unknown): value is string => typeof value === "string";
export const isBoolean = (value: unknown): value is boolean => typeof value === "boolean";
export const oneOf = <T extends string>(options: readonly T[]) => (value: unknown): value is T => options.includes(value as T);
export const oneOfOrNull = <T extends string>(options: readonly T[]) => (value: unknown): value is T | null => value === null || options.includes(value as T);
