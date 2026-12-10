/*
 * A mix as a card, in the Mixes page's grid.
 * Why the buttons sit on the picture: the text below stays the same size as every other card's.
 */

import { Pencil, Share2, Star, Trash2 } from "lucide-react";
import type { MouseEvent } from "react";
import type { Mix } from "../../types";
import { totalDrops } from "../../lib/drops";
import type { PaintShelf } from "../../lib/paints";
import { MixSwatch } from "./MixSwatch";
import { PaintList } from "./PaintList";
import { CardFooter } from "../Card";

/** What the parent passes in. */
interface MixCardProps {
  mix: Mix;
  /** My paints, to mark paints the mix needs that aren't owned. */
  shelf?: PaintShelf;
  onShare: (mix: Mix) => void;
  onEdit: (mix: Mix) => void;
  onDelete: (mix: Mix) => void;
  onToggleFavorite: (mix: Mix) => void;
  /** Opens the mix's details. */
  onView: (mix: Mix) => void;
  /** In select mode: whether this card is picked, and how to pick it. The card's own buttons hide. */
  selection?: { selected: boolean; onToggle: () => void };
}

/** One mix: its colour or photo, its paints and its buttons. */
export function MixCard({ mix, shelf, onShare, onEdit, onDelete, onToggleFavorite, onView, selection }: MixCardProps) {
  const drops = totalDrops(mix.paints);
  const favoriteLabel = mix.favorite ? `Remove ${mix.name} from favourites` : `Add ${mix.name} to favourites`;

  // A click anywhere on the card opens its details (or, in select mode, picks it),
  // except on its own buttons.
  function clickCard(event: MouseEvent<HTMLElement>) {
    if ((event.target as HTMLElement).closest("button, a, input, label")) return;
    if (selection) selection.onToggle();
    else onView(mix);
  }

  return (
    <article className={`archive-card mix-card ${mix.favorite ? "favorite" : ""} ${selection ? "selecting" : ""} ${selection?.selected ? "selected" : ""}`} onClick={clickCard}>
      <MixSwatch mix={mix} className="mix-image">
        {selection ? (
          <label className="card-select">
            <input type="checkbox" checked={selection.selected} onChange={selection.onToggle} aria-label={`Select ${mix.name}`} />
          </label>
        ) : (
          // The keyboard way in; the card's click handler covers the mouse.
          <button className="mix-open" onClick={() => onView(mix)} aria-label={`View ${mix.name}`} title={`View ${mix.name}`} />
        )}

        {!selection && <div className="mix-card-actions">
          <button
            className={`favorite-button ${mix.favorite ? "on" : ""}`}
            onClick={() => onToggleFavorite(mix)}
            aria-label={favoriteLabel}
            aria-pressed={Boolean(mix.favorite)}
            title={favoriteLabel}
          >
            <Star size={15} fill={mix.favorite ? "currentColor" : "none"} />
          </button>
          <button className="share-button" onClick={() => onShare(mix)} aria-label={`Share ${mix.name}`} title={`Share ${mix.name}`}><Share2 size={15} /></button>
          <button className="edit-button" onClick={() => onEdit(mix)} aria-label={`Edit ${mix.name}`} title={`Edit ${mix.name}`}><Pencil size={15} /></button>
          <button className="delete-button" onClick={() => onDelete(mix)} aria-label={`Delete ${mix.name}`} title={`Delete ${mix.name}`}><Trash2 size={15} /></button>
        </div>}
      </MixSwatch>
      <div className="mix-card-body card-body">
        <PaintList mix={mix} shelf={shelf} />
        <CardFooter text={mix.notes || `${drops} ${drops === 1 ? "drop" : "drops"}`} date={mix.createdAt} />
      </div>
    </article>
  );
}
