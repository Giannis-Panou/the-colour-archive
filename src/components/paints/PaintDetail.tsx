import { BookOpen, Check, ChevronDown, Folder, Hammer, Pencil, ShoppingCart, Trash2, X } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router";
import type { Archive, Mix, OwnedPaint, PaintStatus } from "../../types";
import { usePaintCatalog } from "../../hooks/usePaintCatalog";
import { CATALOG_CREDIT } from "../../lib/paintCatalog";
import { paintUsage, STATUS_LABELS, type PaintRef, type PaintShelf } from "../../lib/paints";
import { plural } from "../../lib/validation";
import { Modal } from "../Modal";

interface PaintDetailProps {
  paint: PaintRef;
  archive: Archive;
  shelf: PaintShelf;
  busy: boolean;
  onViewMix: (mix: Mix) => void;
  onEdit: (paint: OwnedPaint) => void;
  onSetStatus: (paint: OwnedPaint, status: PaintStatus) => void;
  /** Takes the paint off My paints (with Undo). */
  onRemove: (paint: OwnedPaint) => void;
  /** Adds a paint that isn't on My paints yet. */
  onAdd: (paint: PaintRef & { range: string; swatch: string }, status: PaintStatus) => void;
  onClose: () => void;
}

/** A paint at a glance: its colour, where it comes from, and every mix, recipe, collection and project that uses it. */
export function PaintDetail({ paint, archive, shelf, busy, onViewMix, onEdit, onSetStatus, onRemove, onAdd, onClose }: PaintDetailProps) {
  const catalog = usePaintCatalog();
  const owned = shelf.find(paint.brand, paint.name);
  const brand = owned?.brand || paint.brand;
  // The built-in list's entry: by brand when known, else the only paint with this name.
  const listed = catalog?.find(brand, paint.name, owned?.range ?? "") ?? catalog?.find(brand, paint.name) ?? (brand ? undefined : catalog?.findByName(paint.name).at(0));
  const usage = useMemo(() => paintUsage({ brand: owned?.brand ?? paint.brand, name: paint.name }, archive), [owned?.brand, paint.brand, paint.name, archive]);
  // My paints holds your own colour; otherwise the list's, else what a mix saved, else none yet.
  const mixSwatch = usage.mixes.flatMap(({ mix }) => mix.paints.find((item) => item.name.trim().toLowerCase() === paint.name.trim().toLowerCase())?.swatch ?? []).at(0);
  const swatch = owned?.swatch ?? listed?.swatch ?? mixSwatch ?? "";
  const fromList = !owned && Boolean(listed);
  const displayName = owned?.name ?? listed?.name ?? paint.name;
  const displayBrand = owned?.brand || listed?.brand || paint.brand;
  const range = owned?.range || listed?.range;
  const status = owned ? STATUS_LABELS[owned.status] : "Not on your shelf";

  const uses = [
    ...usage.collections.map((collection) => ({ key: `c-${collection.id}`, icon: Folder, label: collection.name, to: `/collections/${collection.id}` })),
    ...usage.projects.map((project) => ({ key: `p-${project.id}`, icon: Hammer, label: project.name, to: `/projects/${project.id}` })),
  ];
  const nothing = !usage.mixes.length && !usage.recipes.length;

  return (
    <Modal onClose={onClose} labelledBy="paint-detail-title" className="mix-detail paint-detail">
      <div className={`mix-image mix-detail-image paint-detail-image ${swatch ? "" : "unknown"}`} style={swatch ? { backgroundColor: swatch } : undefined}>
        {swatch && <span className="color-code">{swatch.toUpperCase()}</span>}
        <button className="modal-close mix-detail-close" onClick={onClose} aria-label="Close paint details"><X size={19} /></button>
      </div>
      <div className="mix-detail-body">
        <div className="mix-detail-heading">
          <span className="modal-eyebrow">{[displayBrand || "PAINT", range].filter(Boolean).join(" · ").toUpperCase()}</span>
          <h2 id="paint-detail-title">{displayName}<span>.</span></h2>
          <p>
            <span className={`paint-status-tag status-${owned?.status ?? "none"}`}>{status}</span>
            {" · "}{usage.mixes.length ? `In ${plural(usage.mixes.length, "mix", "mixes")}` : "Not in any mix"}
            {usage.recipes.length > 0 && <>{" · "}{plural(usage.recipes.length, "recipe")}</>}
          </p>
          {fromList && <p className="swatch-source">Approximate colour from the paint list. Add it to My paints to set your own.</p>}
          {!swatch && <p className="swatch-source">No colour yet. Add it to My paints to choose one.</p>}
        </div>

        {usage.mixes.length > 0 && (
          <>
            <div className="form-section-heading"><span>MIXES</span><span className="ingredient-hint">Drops in each</span></div>
            <ul className="paint-detail-list">
              {usage.mixes.map(({ mix, drops }) => (
                <li key={mix.id}>
                  <button className="paint-detail-row" onClick={() => onViewMix(mix)} aria-label={`View mix ${mix.name}`}>
                    <span className="step-swatch" style={{ backgroundColor: mix.color }} aria-hidden="true" />
                    <strong>{mix.name}</strong>
                    <small>{drops} {Number(drops) === 1 ? "drop" : "drops"}</small>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        {usage.recipes.length > 0 && (
          <>
            <div className="form-section-heading"><span>RECIPES</span><span className="ingredient-hint">Which steps</span></div>
            <ul className="paint-detail-list">
              {usage.recipes.map(({ recipe, how }) => (
                <li key={recipe.id}>
                  <Link className="paint-detail-row" to="/recipes" onClick={onClose}>
                    <BookOpen size={15} aria-hidden="true" />
                    <strong>{recipe.name}</strong>
                    <small>{how.join(", ")}</small>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}

        {uses.length > 0 && (
          <>
            <div className="form-section-heading"><span>COLLECTIONS AND PROJECTS</span></div>
            <ul className="mix-detail-uses">
              {uses.map(({ key, icon: Icon, label, to }) => (
                <li key={key}><Link to={to} onClick={onClose}><Icon size={14} /> {label}</Link></li>
              ))}
            </ul>
          </>
        )}

        {nothing && <p className="section-empty paint-detail-empty">Not used in any mix or recipe yet.</p>}
        {listed && <p className="catalog-credit paint-detail-credit">{CATALOG_CREDIT}</p>}
      </div>
      <div className="modal-footer mix-detail-footer">
        {owned ? (
          <>
            <label className="select-control status-select">
              <span className="sr-only">Status of {owned.name}</span>
              <select value={owned.status} onChange={(event) => onSetStatus(owned, event.target.value as PaintStatus)} disabled={busy}>
                {(Object.keys(STATUS_LABELS) as PaintStatus[]).map((option) => <option key={option} value={option}>{STATUS_LABELS[option]}</option>)}
              </select>
              <ChevronDown size={14} aria-hidden="true" />
            </label>
            <div>
              <button className="cancel-button danger" onClick={() => onRemove(owned)} disabled={busy} aria-label={`Remove ${owned.name}`}><Trash2 size={15} /> Remove</button>
              <button className="primary-button save-button" onClick={() => onEdit(owned)}><Pencil size={15} /> Edit paint</button>
            </div>
          </>
        ) : (
          <>
            <span />
            <div>
              <button className="cancel-button" onClick={() => onAdd({ brand: displayBrand, name: displayName, range: range ?? "", swatch: swatch || "#8593aa" }, "want")} disabled={busy}><ShoppingCart size={15} /> Wishlist</button>
              <button className="primary-button save-button" onClick={() => onAdd({ brand: displayBrand, name: displayName, range: range ?? "", swatch: swatch || "#8593aa" }, "have")} disabled={busy}><Check size={15} /> I own it</button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
