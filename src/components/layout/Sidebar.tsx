/*
 * The main navigation.
 * Why it's one component: the same links are a rail on wide screens and tabs on phones. Only the styles differ
 * (navigation.css), so the two can't get out of step.
 */

import { BookOpen, Folder, Hammer, House, Layers3, Palette, PaintBucket } from "lucide-react";
import { Link, NavLink } from "react-router";

/** What the parent passes in. */
interface SidebarProps {
  /** Shown on My paints: how many things are on the shopping list. */
  shoppingCount: number;
}

// `end` is for Home only: every address starts with /, so without it Home would always look selected.
const SECTIONS = [
  { to: "/", label: "Home", icon: House, end: true },
  { to: "/mixes", label: "Mixes", icon: Palette, end: false },
  { to: "/collections", label: "Collections", icon: Folder, end: false },
  { to: "/recipes", label: "Recipes", icon: BookOpen, end: false },
  { to: "/projects", label: "Projects", icon: Hammer, end: false },
  { to: "/paints", label: "My paints", icon: PaintBucket, end: false },
];

/** The app's sections: a slim rail beside the page from tablets up, bottom tabs on phones. */
export function Sidebar({ shoppingCount }: SidebarProps) {
  return (
    <aside className="sidebar">
      <Link className="brand" to="/" aria-label="The Colour Archive: go to My archive" title="Go to My archive">
        <span className="brand-mark" aria-hidden="true"><Layers3 size={21} strokeWidth={2.2} /></span>
        <span className="brand-name">the colour<br />archive</span>
      </Link>

      <nav className="main-nav" aria-label="Main">
        {SECTIONS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            title={label}
            className={({ isActive }) => `nav-item nav-tab ${isActive ? "active" : ""}`}
          >
            <Icon size={17} />
            <span className="nav-label">{label}</span>
            {to === "/paints" && shoppingCount > 0 && (
              <span className="nav-count shopping-count" title={`${shoppingCount} on your shopping list`}>
                {shoppingCount}<span className="sr-only"> on your shopping list</span>
              </span>
            )}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
