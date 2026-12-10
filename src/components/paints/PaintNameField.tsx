/*
 * The paint name box with suggestions.
 * Why not the browser's own suggestion list: that can't show each paint's colour, which is how you recognise it.
 */

import { useId, useMemo, useState, type KeyboardEvent } from "react";
import type { CatalogPaint, PaintCatalog } from "../../lib/paintCatalog";

/** What the parent passes in. */
interface PaintNameFieldProps {
  value: string;
  /** The brand chosen so far; its paints are suggested first. */
  brand: string;
  /** The built-in paint list, or null while it loads (then this is a plain text field). */
  catalog: PaintCatalog | null;
  onType: (value: string) => void;
  /** A suggestion was chosen: its name, brand and colour. */
  onPick: (paint: CatalogPaint) => void;
  placeholder?: string;
  autoFocus?: boolean;
  label: string;
}

/**
 * A paint name field that suggests paints from the built-in list as you type, each with its swatch,
 * brand and range. Arrow keys move through the suggestions, Enter picks one, Escape closes them.
 */
export function PaintNameField({ value, brand, catalog, onType, onPick, placeholder, autoFocus, label }: PaintNameFieldProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  // Worked out whether or not the list is showing, so the arrow keys can open it on a match.
  const results = useMemo(() => (catalog ? catalog.search(value, brand, 8) : []), [catalog, value, brand]);
  const showing = open && results.length > 0;

  /** Uses a suggestion and closes the list. */
  function pick(paint: CatalogPaint) {
    onPick(paint);
    setOpen(false);
    setActive(-1);
  }

  /** The list's keyboard controls. */
  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((index) => Math.min(index + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, -1));
    } else if (event.key === "Enter" && showing && active >= 0) {
      event.preventDefault();
      pick(results[active]);
    } else if (event.key === "Escape" && showing) {
      // Closes the suggestions only; the dialog stays open.
      event.preventDefault();
      setOpen(false);
    }
  }

  return (
    <div className="paint-name-field">
      <input
        className="text-input"
        role="combobox"
        aria-label={label}
        aria-autocomplete="list"
        aria-expanded={showing}
        aria-controls={listId}
        aria-activedescendant={showing && active >= 0 ? `${listId}-${active}` : undefined}
        value={value}
        onChange={(event) => { onType(event.target.value); setOpen(true); setActive(-1); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={keyDown}
        placeholder={placeholder}
        autoFocus={autoFocus}
        maxLength={50}
        autoComplete="off"
        spellCheck={false}
      />
      {showing && (
        <ul className="paint-suggestions" id={listId} role="listbox" aria-label="Paints from the built-in list">
          {results.map((paint, index) => (
            <li
              key={`${paint.brand}|${paint.name}`}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              className={index === active ? "active" : ""}
              // mousedown, not click: picking must happen before the field's blur closes the list.
              onMouseDown={(event) => { event.preventDefault(); pick(paint); }}
              onMouseEnter={() => setActive(index)}
            >
              <span className="suggestion-swatch" style={{ backgroundColor: paint.swatch }} aria-hidden="true" />
              <span className="suggestion-copy">
                <strong>{paint.name}</strong>
                <small>{[paint.brand, paint.range].filter(Boolean).join(" · ")}</small>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
