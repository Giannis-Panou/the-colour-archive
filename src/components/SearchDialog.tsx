/*
 * Search everything (Ctrl+K or /).
 * Why: each page has its own search, but you don't always remember whether something was a mix or a recipe.
 * It searches what's already loaded, so results appear as you type with no waiting.
 */

import { Archive as ArchiveIcon, BookOpen, Folder, Hammer, PaintBucket, Palette, Search, ShoppingCart, X, type LucideIcon } from "lucide-react";
import { useId, useMemo, useState, type KeyboardEvent } from "react";
import type { Archive, Mix } from "../types";
import { paintsInUse, type PaintRef } from "../lib/paints";
import { paintKey } from "../lib/validation";
import { Modal } from "./Modal";
import { recipePath } from "../lib/paths";

/** What the parent passes in. */
interface SearchDialogProps {
  archive: Archive;
  onViewMix: (mix: Mix) => void;
  onViewPaint: (paint: PaintRef) => void;
  /** Goes to an address in the app. */
  onGo: (to: string) => void;
  onClose: () => void;
}

/** One line in the results, whatever kind of thing it is. */
interface Result {
  key: string;
  group: string;
  label: string;
  detail: string;
  icon: LucideIcon;
  swatch?: string;
  /** Higher sorts first: a name that starts with the search beats one that only contains it. */
  score: number;
  open: () => void;
}

/** The most shown of each kind, so many mixes can't push everything else off the list. */
const PER_GROUP = 6;
/** What each group is called after a result, for screen readers ("Moss, mix"). */
const KINDS: Record<string, string> = { Mixes: "mix", Paints: "paint", Recipes: "recipe", Projects: "project", Collections: "collection", "Go to": "page" };

/** The app's pages, findable by name or by related words ("buy" finds the shopping list). */
const PAGES: { label: string; to: string; icon: LucideIcon; words: string }[] = [
  { label: "My archive", to: "/", icon: ArchiveIcon, words: "home dashboard desk" },
  { label: "Mixes", to: "/mixes", icon: Palette, words: "colours colors" },
  { label: "Collections", to: "/collections", icon: Folder, words: "" },
  { label: "Recipes", to: "/recipes", icon: BookOpen, words: "schemes" },
  { label: "Projects", to: "/projects", icon: Hammer, words: "models armies" },
  { label: "My paints", to: "/paints", icon: PaintBucket, words: "shelf brands" },
  { label: "Shopping list", to: "/paints/shopping", icon: ShoppingCart, words: "buy wishlist low" },
];

/** How well a name and its other text match: 3 starts with, 2 a word starts with, 1 contains, 0 not at all. */
function score(search: string, name: string, other = ""): number {
  const lowerName = name.toLowerCase();
  if (lowerName.startsWith(search)) return 3;
  if (lowerName.split(/\s+/).some((word) => word.startsWith(search))) return 2;
  if (lowerName.includes(search) || other.toLowerCase().includes(search)) return 1;
  return 0;
}

/** Search everything at once and jump to it: mixes, paints, recipes, projects, collections and pages. */
export function SearchDialog({ archive, onViewMix, onViewPaint, onGo, onClose }: SearchDialogProps) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();
  const search = query.trim().toLowerCase();

  // With nothing typed yet, the list is a menu of pages.
  const results = useMemo(() => {
    const go = (to: string) => () => { onClose(); onGo(to); };
    const pages: Result[] = PAGES.map((page) => ({
      key: `page-${page.to}`, group: "Go to", label: page.label, detail: "", icon: page.icon,
      score: search ? score(search, page.label, page.words) : 1, open: go(page.to),
    }));
    if (!search) return pages;

    // A paint you own and also use in a mix should appear once.
    const owned = new Set(archive.paints.map((paint) => paintKey(paint.brand, paint.name)));
    const paints = [
      ...archive.paints.map((paint) => ({ ref: { brand: paint.brand, name: paint.name }, swatch: paint.swatch, detail: [paint.brand, paint.range].filter(Boolean).join(" · ") })),
      // Paints your mixes and recipes use, even if they're not on My paints.
      ...paintsInUse(archive.mixes, archive.recipes)
        .filter((use) => !owned.has(paintKey(use.brand, use.name)))
        .map((use) => ({ ref: { brand: use.brand, name: use.name }, swatch: use.swatch, detail: [use.brand, "not on My paints"].filter(Boolean).join(" · ") })),
    ];

    const groups: Result[][] = [
      archive.mixes.map((mix) => ({
        key: `mix-${mix.id}`, group: "Mixes", label: mix.name, detail: mix.color.toUpperCase(), icon: Palette, swatch: mix.color,
        score: score(search, mix.name, [mix.notes, ...mix.paints.map((paint) => `${paint.name} ${paint.brand}`)].join(" ")),
        open: () => { onClose(); onViewMix(mix); },
      })),
      paints.map(({ ref, swatch, detail }) => ({
        key: `paint-${paintKey(ref.brand, ref.name)}`, group: "Paints", label: ref.name, detail, icon: PaintBucket, swatch,
        score: score(search, ref.name, `${ref.brand} ${detail}`),
        open: () => { onClose(); onViewPaint(ref); },
      })),
      archive.recipes.map((recipe) => ({
        key: `recipe-${recipe.id}`, group: "Recipes", label: recipe.name, detail: `${recipe.steps.length} ${recipe.steps.length === 1 ? "step" : "steps"}`, icon: BookOpen,
        score: score(search, recipe.name, [recipe.notes, ...recipe.steps.map((step) => `${step.role} ${step.paint} ${step.note}`)].join(" ")),
        open: go(recipePath(recipe.id)),
      })),
      archive.projects.map((project) => ({
        key: `project-${project.id}`, group: "Projects", label: project.name, detail: `${project.photos.length} ${project.photos.length === 1 ? "photo" : "photos"}`, icon: Hammer,
        score: score(search, project.name, project.notes),
        open: go(`/projects/${project.id}`),
      })),
      archive.collections.map((collection) => ({
        key: `collection-${collection.id}`, group: "Collections", label: collection.name, detail: `${collection.mixIds.length} ${collection.mixIds.length === 1 ? "mix" : "mixes"}`, icon: Folder,
        score: score(search, collection.name),
        open: go(`/collections/${collection.id}`),
      })),
      pages,
    ];
    return groups.flatMap((group) => group
      .filter((result) => result.score > 0)
      .sort((a, b) => b.score - a.score || a.label.localeCompare(b.label))
      .slice(0, PER_GROUP));
  }, [archive, search, onClose, onGo, onViewMix, onViewPaint]);

  // The highlighted line, kept in range when typing makes the list shorter.
  const current = Math.min(active, Math.max(0, results.length - 1));

  /** Arrows move the highlight (round from last to first) and Enter opens it. Focus stays in the text field. */
  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!results.length) return;
      const next = (current + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
      setActive(next);
      document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter") {
      event.preventDefault();
      results[current]?.open();
    }
  }

  return (
    <Modal onClose={onClose} labelledBy="search-title" className="search-dialog" backdropClassName="search-backdrop">
      <h2 id="search-title" className="sr-only">Search your archive</h2>
      <div className="search-dialog-field">
        <Search size={18} aria-hidden="true" />
        <input
          autoFocus
          value={query}
          onChange={(event) => { setQuery(event.target.value); setActive(0); }}
          onKeyDown={handleKeyDown}
          placeholder="Search mixes, paints, recipes, projects…"
          aria-label="Search everything"
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls={listId}
          aria-activedescendant={results.length ? `${listId}-${current}` : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck={false}
        />
        <button className="modal-close" onClick={onClose} aria-label="Close search"><X size={17} /></button>
      </div>
      <ul className="search-results" id={listId} role="listbox" aria-label="Results">
        {results.map((result, index) => (
          <li key={result.key} role="presentation">
            {(index === 0 || results[index - 1].group !== result.group) && <span className="search-group" aria-hidden="true">{result.group}</span>}
            <div
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === current}
              className={`search-result ${index === current ? "active" : ""}`}
              onMouseMove={() => { if (index !== current) setActive(index); }}
              onClick={result.open}
            >
              {result.swatch !== undefined
                ? <span className={`search-swatch ${result.swatch ? "" : "unknown"}`} style={result.swatch ? { backgroundColor: result.swatch } : undefined} aria-hidden="true" />
                : <span className="search-icon" aria-hidden="true"><result.icon size={15} /></span>}
              <span className="search-result-copy">
                <strong>{result.label}</strong>
                {result.detail && <small>{result.detail}</small>}
              </span>
              <span className="sr-only">, {KINDS[result.group] ?? result.group}</span>
            </div>
          </li>
        ))}
      </ul>
      {search && !results.length && <p className="search-empty">Nothing matches “{query.trim()}”.</p>}
      <p className="search-hint" aria-hidden="true"><kbd>↑</kbd><kbd>↓</kbd> to move · <kbd>Enter</kbd> to open · <kbd>Esc</kbd> to close</p>
    </Modal>
  );
}
