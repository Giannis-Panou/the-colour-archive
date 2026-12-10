/*
 * One paint's page (/paints/paint), in the layout shared with mixes and recipes (ItemView).
 * Why: it answers "what do I use this paint for?" before you buy another pot, or run out.
 */

import { BookOpen, Check, ChevronDown, Folder, Hammer, Pencil, ShoppingCart, Trash2 } from "lucide-react";
import { useEffect } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import type { Mix, OwnedPaint, PaintStatus } from "../types";
import type { ArchiveApi } from "../hooks/useArchive";
import { usePaintCatalog } from "../hooks/usePaintCatalog";
import { CATALOG_CREDIT } from "../lib/paintCatalog";
import { paintUsage, STATUS_LABELS, type PaintRef, type PaintShelf } from "../lib/paints";
import { recipePath } from "../lib/paths";
import { markPaintUsed } from "../lib/recent";
import { plural } from "../lib/validation";
import { ItemSection, ItemView } from "../components/ItemView";
import { useLeave } from "../hooks/useLeave";

/** What the parent passes in. */
interface PaintPageProps {
  archive: ArchiveApi;
  shelf: PaintShelf;
  errors: string[];
  notice: string;
  onViewMix: (mix: Mix) => void;
  onEdit: (paint: OwnedPaint) => void;
  onSetStatus: (paint: OwnedPaint, status: PaintStatus) => void;
  /** Takes the paint off My paints (with Undo); the page is then left. */
  onRemove: (paint: OwnedPaint) => void;
  /** Adds a paint that isn't on My paints yet. */
  onAdd: (paint: PaintRef & { range: string; swatch: string }, status: PaintStatus) => void;
}

/**
 * One paint (/paints/paint?brand=…&name=…): its colour, where it comes from, and every mix, recipe,
 * collection and project that uses it. It needn't be on My paints: any paint a mix uses has a page.
 */
export function PaintPage({ archive, shelf, errors, notice, onViewMix, onEdit, onSetStatus, onRemove, onAdd }: PaintPageProps) {
  const [params] = useSearchParams();
  const askedBrand = params.get("brand") ?? "";
  const name = params.get("name") ?? "";
  const catalog = usePaintCatalog();
  const backTo = askedBrand ? `/paints?brand=${encodeURIComponent(askedBrand)}` : "/paints";
  const leave = useLeave(backTo);
  const owned = shelf.find(askedBrand, name);
  const brand = owned?.brand || askedBrand;
  // The built-in list's entry: by brand when known, else the only paint with this name.
  const listed = catalog?.find(brand, name, owned?.range ?? "") ?? catalog?.find(brand, name) ?? (brand ? undefined : catalog?.findByName(name).at(0));
  const usage = paintUsage({ brand, name }, archive.archive);

  // Looking at a paint counts as using it, for "Recently used".
  useEffect(() => {
    if (name.trim()) markPaintUsed({ brand: askedBrand, name });
  }, [askedBrand, name]);

  if (!name.trim()) return <Navigate to="/paints" replace />;

  // My paints holds your own colour; otherwise the list's, else what a mix saved, else none yet.
  const mixSwatch = usage.mixes.flatMap(({ mix }) => mix.paints.find((item) => item.name.trim().toLowerCase() === name.trim().toLowerCase())?.swatch ?? []).at(0);
  const swatch = owned?.swatch ?? listed?.swatch ?? mixSwatch ?? "";
  const fromList = !owned && Boolean(listed);
  const displayName = owned?.name ?? listed?.name ?? name;
  const displayBrand = owned?.brand || listed?.brand || askedBrand;
  const range = owned?.range || listed?.range;
  const status = owned ? STATUS_LABELS[owned.status] : "Not on your shelf";
  // What "I own it" and "Wishlist" save. With no known colour, a neutral grey stands in.
  const toAdd = { brand: displayBrand, name: displayName, range: range ?? "", swatch: swatch || "#8593aa" };

  const uses = [
    ...usage.collections.map((collection) => ({ key: `c-${collection.id}`, icon: Folder, label: collection.name, to: `/collections/${collection.id}` })),
    ...usage.projects.map((project) => ({ key: `p-${project.id}`, icon: Hammer, label: project.name, to: `/projects/${project.id}` })),
  ];
  const nothing = !usage.mixes.length && !usage.recipes.length;

  return (
    <ItemView
      back={{ to: displayBrand ? `/paints?brand=${encodeURIComponent(displayBrand)}` : "/paints", label: displayBrand ? `All ${displayBrand} paints` : "My paints" }}
      kind={[displayBrand || "PAINT", range].filter(Boolean).join(" · ").toUpperCase()}
      title={displayName}
      facts={(
        <>
          <span className={`paint-status-tag status-${owned?.status ?? "none"}`}>{status}</span>
          {" · "}{usage.mixes.length ? `In ${plural(usage.mixes.length, "mix", "mixes")}` : "Not in any mix"}
          {usage.recipes.length > 0 && <>{" · "}{plural(usage.recipes.length, "recipe")}</>}
        </>
      )}
      actions={owned ? (
        <>
          <label className="select-control status-select">
            <span className="sr-only">Status of {owned.name}</span>
            <select value={owned.status} onChange={(event) => onSetStatus(owned, event.target.value as PaintStatus)} disabled={archive.busy}>
              {(Object.keys(STATUS_LABELS) as PaintStatus[]).map((option) => <option key={option} value={option}>{STATUS_LABELS[option]}</option>)}
            </select>
            <ChevronDown size={14} aria-hidden="true" />
          </label>
          <button className="sort-button" onClick={() => onEdit(owned)}><Pencil size={15} /> Edit paint</button>
          <button className="sort-button danger" onClick={() => { onRemove(owned); leave(); }} disabled={archive.busy} aria-label={`Remove ${owned.name}`}><Trash2 size={15} /> Remove</button>
        </>
      ) : (
        <>
          <button className="sort-button" onClick={() => onAdd(toAdd, "want")} disabled={archive.busy}><ShoppingCart size={15} /> Wishlist</button>
          <button className="primary-button" onClick={() => onAdd(toAdd, "have")} disabled={archive.busy}><Check size={15} /> I own it</button>
        </>
      )}
      media={(
        <div className={`mix-image item-band paint-band ${swatch ? "" : "unknown"}`} style={swatch ? { backgroundColor: swatch } : undefined}>
          {swatch && <span className="color-code">{swatch.toUpperCase()}</span>}
        </div>
      )}
      errors={errors}
      notice={notice}
    >
      {(fromList || !swatch) && (
        <p className="swatch-source">
          {fromList ? "Approximate colour from the paint list. Add it to My paints to set your own." : "No colour yet. Add it to My paints to choose one."}
        </p>
      )}

      {usage.mixes.length > 0 && (
        <ItemSection title="Mixes" count={usage.mixes.length}>
          <ul className="item-rows">
            {usage.mixes.map(({ mix, drops }) => (
              <li key={mix.id}>
                <button className="item-row" onClick={() => onViewMix(mix)} aria-label={`View mix ${mix.name}`}>
                  <span className="step-swatch" style={{ backgroundColor: mix.color }} aria-hidden="true" />
                  <strong>{mix.name}</strong>
                  <small>{drops} {Number(drops) === 1 ? "drop" : "drops"}</small>
                </button>
              </li>
            ))}
          </ul>
        </ItemSection>
      )}

      {usage.recipes.length > 0 && (
        <ItemSection title="Recipes" count={usage.recipes.length}>
          <ul className="item-rows">
            {usage.recipes.map(({ recipe, how }) => (
              <li key={recipe.id}>
                <Link className="item-row" to={recipePath(recipe.id)}>
                  <BookOpen size={15} aria-hidden="true" />
                  <strong>{recipe.name}</strong>
                  <small>{how.join(", ")}</small>
                </Link>
              </li>
            ))}
          </ul>
        </ItemSection>
      )}

      {uses.length > 0 && (
        <ItemSection title="Collections and projects" count={uses.length}>
          <ul className="mix-chips">
            {uses.map(({ key, icon: Icon, label, to }) => (
              <li key={key}><Link className="mix-chip" to={to}><Icon size={14} aria-hidden="true" /> <strong>{label}</strong></Link></li>
            ))}
          </ul>
        </ItemSection>
      )}

      {nothing && <p className="section-empty">Not used in any mix or recipe yet.</p>}
      {listed && <p className="catalog-credit item-credit">{CATALOG_CREDIT}</p>}
    </ItemView>
  );
}
