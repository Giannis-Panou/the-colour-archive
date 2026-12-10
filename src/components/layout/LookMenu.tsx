/*
 * The theme menu in the top bar.
 * Why it's written by hand: a normal dropdown can't show each theme's colours. The keys people expect from a
 * menu (arrows, Home, End, Escape) therefore have to be handled here.
 */

import { Brush, Check, Grid3x3, LampDesk, SwatchBook, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { loadLookFonts, LOOK_OPTIONS, type Look, type Scheme } from "../../hooks/useTheme";
import { listenForCloseRequest } from "../../lib/closeRequests";

/** A small picture for each theme. */
const ICONS: Record<Look, LucideIcon> = { workbench: Grid3x3, lamplight: LampDesk, atelier: Brush };

/** What the parent passes in. */
interface LookMenuProps {
  look: Look;
  /** Light or dark in use, so the previews show the version you'd get. */
  scheme: Scheme;
  onChange: (look: Look) => void;
}

/** The top bar's theme button: Workbench, Lamplight or Atelier, each with a colour preview. */
export function LookMenu({ look, scheme, onChange }: LookMenuProps) {
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const current = LOOK_OPTIONS.find((option) => option.id === look) ?? LOOK_OPTIONS[0];
  const title = `Theme: ${current.name}. Change theme`;

  // Opening the menu focuses the current theme and starts fetching the other themes' fonts,
  // so picking one switches without a flash of the fallback typeface.
  useEffect(() => {
    if (!open) return undefined;
    LOOK_OPTIONS.forEach((option) => loadLookFonts(option.id));
    items.current[LOOK_OPTIONS.indexOf(current)]?.focus();
    function closeOutside(event: PointerEvent) {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    // On a phone, the back gesture closes the menu.
    const stopListening = listenForCloseRequest(() => setOpen(false));
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      stopListening();
    };
    // Focus only moves when the menu opens, not when the theme changes underneath it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  /** Closes the menu. Focus goes back to its button, except when Tab is already moving on. */
  function close(returnFocus = true) {
    setOpen(false);
    if (returnFocus) button.current?.focus();
  }

  /** Picks a theme and closes the menu. */
  function choose(id: Look) {
    onChange(id);
    close();
  }

  /** The menu's keyboard controls. */
  function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
    const index = items.current.findIndex((item) => item === document.activeElement);
    const last = LOOK_OPTIONS.length - 1;
    const target = event.key === "ArrowDown" ? (index + 1) % (last + 1)
      : event.key === "ArrowUp" ? (index <= 0 ? last : index - 1)
        : event.key === "Home" ? 0
          : event.key === "End" ? last
            : null;
    if (target !== null) {
      event.preventDefault();
      items.current[target]?.focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === "Tab") {
      close(false);
    }
  }

  return (
    <div className="theme-menu-wrap" ref={wrapper}>
      <button
        ref={button}
        className={`theme-button ${open ? "open" : ""}`}
        onClick={() => setOpen((value) => !value)}
        aria-label={title}
        title={title}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? "theme-menu" : undefined}
      >
        <SwatchBook size={16} />
      </button>
      {open && (
        <div id="theme-menu" className="theme-menu" role="menu" aria-label="Theme" onKeyDown={moveFocus}>
          {LOOK_OPTIONS.map((option, index) => {
            const OptionIcon = ICONS[option.id];
            const selected = option.id === look;
            return (
              <button
                key={option.id}
                ref={(element) => { items.current[index] = element; }}
                className={`theme-option ${selected ? "selected" : ""}`}
                role="menuitemradio"
                aria-checked={selected}
                tabIndex={-1}
                onClick={() => choose(option.id)}
              >
                <OptionIcon size={16} className="theme-option-icon" />
                <span className="theme-option-copy">
                  <strong>{option.name}</strong>
                  <small>{option.description}</small>
                </span>
                <span className="theme-swatches" aria-hidden="true">
                  {option.swatches[scheme].map((colour) => <span key={colour} style={{ backgroundColor: colour }} />)}
                </span>
                <Check size={15} className="theme-option-check" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
