/*
 * One mix's page (/mixes/:id).
 * Why a page and not a pop-up: it has its own address, the phone's Back works, and there's room to read.
 * ItemView gives it the same layout as a recipe or a paint.
 */

import { BookOpen, Copy, Folder, Hammer, LoaderCircle, Pencil, Share2, Star, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import type { Mix } from "../types";
import type { ArchiveApi } from "../hooks/useArchive";
import { totalDrops } from "../lib/drops";
import type { PaintRef, PaintShelf } from "../lib/paints";
import { recipePath } from "../lib/paths";
import { markMixUsed } from "../lib/recent";
import { ItemSection, ItemView } from "../components/ItemView";
import { useLeave } from "../hooks/useLeave";
import { MixSwatch } from "../components/mixes/MixSwatch";
import { PaintList } from "../components/mixes/PaintList";

const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "long", year: "numeric" });

/** What the parent passes in. */
interface MixPageProps {
  archive: ArchiveApi;
  shelf: PaintShelf;
  errors: string[];
  notice: string;
  onEdit: (mix: Mix) => void;
  onShare: (mix: Mix) => void;
  /** Opens the form for a new mix copied from this one. */
  onDuplicate: (mix: Mix) => void;
  onToggleFavorite: (mix: Mix) => void;
  /** Deletes the mix (with Undo). */
  onDelete: (mix: Mix) => void;
  onViewPaint: (paint: PaintRef) => void;
}

/** One mix: its paints and drops, notes, and every collection, recipe and project that uses it. */
export function MixPage({ archive, shelf, errors, notice, onEdit, onShare, onDuplicate, onToggleFavorite, onDelete, onViewPaint }: MixPageProps) {
  const { mixId } = useParams();
  const mix = archive.mixes.find((item) => item.id === mixId);
  const leave = useLeave("/mixes");
  // Set once the mix is deleted here, so the page goes back rather than to the list.
  const [leaving, setLeaving] = useState(false);

  // Looking at a mix counts as using it, for "Recently used".
  const exists = Boolean(mix);
  useEffect(() => {
    if (mixId && exists) markMixUsed(mixId);
  }, [mixId, exists]);

  if (archive.loading) {
    return <div className="archive-loading" role="status"><LoaderCircle size={22} className="spin" /><span>Loading your mix…</span></div>;
  }
  if (!mix) return leaving ? null : <Navigate to="/mixes" replace />;

  const drops = totalDrops(mix.paints);
  // Where the mix is used. A project counts if it links the mix, or a recipe that uses it.
  const inRecipes = archive.recipes.filter((recipe) => recipe.steps.some((step) => step.mixId === mix.id));
  const uses = [
    ...archive.collections.filter((collection) => collection.mixIds.includes(mix.id))
      .map((collection) => ({ key: `c-${collection.id}`, icon: Folder, label: collection.name, to: `/collections/${collection.id}` })),
    ...inRecipes.map((recipe) => ({ key: `r-${recipe.id}`, icon: BookOpen, label: recipe.name, to: recipePath(recipe.id) })),
    ...archive.projects.filter((project) => project.mixIds.includes(mix.id) || project.recipeIds.some((id) => inRecipes.some((recipe) => recipe.id === id)))
      .map((project) => ({ key: `p-${project.id}`, icon: Hammer, label: project.name, to: `/projects/${project.id}` })),
  ];
  const favoriteLabel = mix.favorite ? "Remove from favourites" : "Add to favourites";

  return (
    <ItemView
      back={{ to: "/mixes", label: "All mixes" }}
      kind={mix.favorite ? "MIX · ★ FAVOURITE" : "MIX"}
      title={mix.name}
      facts={(
        <>
          <span className="item-hex">{mix.color.toUpperCase()}</span>
          {" · "}{mix.paints.length} {mix.paints.length === 1 ? "paint" : "paints"}
          {" · "}{drops} {drops === 1 ? "drop" : "drops"}
          {" · "}Saved <time dateTime={mix.createdAt}>{dateFormat.format(new Date(mix.createdAt))}</time>
        </>
      )}
      actions={(
        <>
          <button className={`sort-button favorites-toggle ${mix.favorite ? "on" : ""}`} onClick={() => onToggleFavorite(mix)} aria-pressed={Boolean(mix.favorite)} disabled={archive.busy} title={favoriteLabel}>
            <Star size={15} fill={mix.favorite ? "currentColor" : "none"} /> Favourite
          </button>
          <button className="sort-button" onClick={() => onDuplicate(mix)} title="Start a new mix from a copy of this one"><Copy size={15} /> Duplicate</button>
          <button className="sort-button" onClick={() => onShare(mix)}><Share2 size={15} /> Share</button>
          <button className="sort-button" onClick={() => onEdit(mix)}><Pencil size={15} /> Edit mix</button>
          <button className="sort-button danger" onClick={() => { setLeaving(true); onDelete(mix); leave(); }} disabled={archive.busy}><Trash2 size={15} /> Delete</button>
        </>
      )}
      media={<MixSwatch mix={mix} className="mix-image item-band" />}
      errors={errors}
      notice={notice}
    >
      <ItemSection title="Paints" count={mix.paints.length}>
        <div className="item-paints">
          <PaintList mix={mix} shelf={shelf} onViewPaint={(paint) => onViewPaint({ brand: paint.brand, name: paint.name })} />
        </div>
      </ItemSection>

      {mix.notes && (
        <ItemSection title="Notes">
          <p className="item-notes">{mix.notes}</p>
        </ItemSection>
      )}

      {uses.length > 0 && (
        <ItemSection title="Used in" count={uses.length}>
          <ul className="mix-chips">
            {uses.map(({ key, icon: Icon, label, to }) => (
              <li key={key}><Link className="mix-chip" to={to}><Icon size={14} aria-hidden="true" /> <strong>{label}</strong></Link></li>
            ))}
          </ul>
        </ItemSection>
      )}
    </ItemView>
  );
}
