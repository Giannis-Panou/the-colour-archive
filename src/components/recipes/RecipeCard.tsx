/*
 * How a recipe is shown: as a card, as a band of its colours, and as its full list of steps.
 * Why together: all three have to work out the colour and name of each step, in the same way.
 */

import { Copy, Pencil, Trash2 } from "lucide-react";
import type { MouseEvent, ReactNode } from "react";
import type { Mix, Recipe } from "../../types";
import type { PaintRef, PaintShelf } from "../../lib/paints";
import { CardFooter, CardLines, CardTitle } from "../Card";

/** What the parent passes in. */
interface RecipeCardProps {
  recipe: Recipe;
  mixesById: Map<string, Mix>;
  shelf: PaintShelf;
  /** Opens the whole recipe. */
  onView: (recipe: Recipe) => void;
  onEdit?: (recipe: Recipe) => void;
  onDelete?: (recipe: Recipe) => void;
  /** Opens the form for a new recipe copied from this one. */
  onDuplicate?: (recipe: Recipe) => void;
}

/** The colour a step paints with: its mix's colour, or the paint's swatch from My paints. */
function stepColor(step: Recipe["steps"][number], mixesById: Map<string, Mix>, shelf: PaintShelf) {
  return step.mixId ? mixesById.get(step.mixId)?.color : shelf.find("", step.paint)?.swatch;
}

/** What a step paints with. Recipes keep their steps when a mix is deleted, so this says so. */
function stepName(step: Recipe["steps"][number], mixesById: Map<string, Mix>) {
  return step.mixId ? mixesById.get(step.mixId)?.name ?? "A mix that was deleted" : step.paint;
}

/** A band of the recipe's colours, one stripe per step, with anything laid over it. */
export function RecipeColors({ recipe, mixesById, shelf, className, children }: { recipe: Recipe; mixesById: Map<string, Mix>; shelf: PaintShelf; className: string; children?: ReactNode }) {
  return (
    <div className={className}>
      <span className="project-colors" aria-hidden="true">
        {recipe.steps.map((step, index) => {
          const color = stepColor(step, mixesById, shelf);
          return <i key={index} className={color ? "" : "unknown"} style={color ? { backgroundColor: color } : undefined} />;
        })}
      </span>
      {children}
    </div>
  );
}

/** A recipe as a card, the same shape as every other card: its colours, then the first steps. */
export function RecipeCard({ recipe, mixesById, shelf, onView, onEdit, onDelete, onDuplicate }: RecipeCardProps) {
  // How many different colours it needs, shown when there are no notes.
  const paints = new Set(recipe.steps.map((step) => stepName(step, mixesById).trim().toLowerCase()).filter(Boolean)).size;

  /** The whole card opens the recipe, except where a button was pressed. */
  function clickCard(event: MouseEvent<HTMLElement>) {
    if ((event.target as HTMLElement).closest("button, a")) return;
    onView(recipe);
  }

  return (
    <article className="archive-card recipe-card" id={`recipe-${recipe.id}`} onClick={clickCard}>
      <RecipeColors recipe={recipe} mixesById={mixesById} shelf={shelf} className="card-media">
        <button className="mix-open" onClick={() => onView(recipe)} aria-label={`View ${recipe.name}`} title={`View ${recipe.name}`} />
        {(onEdit || onDelete || onDuplicate) && (
          <div className="mix-card-actions">
            {onDuplicate && <button className="edit-button" onClick={() => onDuplicate(recipe)} aria-label={`Duplicate ${recipe.name}`} title={`Duplicate ${recipe.name}`}><Copy size={15} /></button>}
            {onEdit && <button className="edit-button" onClick={() => onEdit(recipe)} aria-label={`Edit ${recipe.name}`} title={`Edit ${recipe.name}`}><Pencil size={15} /></button>}
            {onDelete && <button className="delete-button" onClick={() => onDelete(recipe)} aria-label={`Delete ${recipe.name}`} title={`Delete ${recipe.name}`}><Trash2 size={15} /></button>}
          </div>
        )}
      </RecipeColors>
      <div className="mix-card-body card-body">
        <CardTitle title={recipe.name} count={`${recipe.steps.length} ${recipe.steps.length === 1 ? "step" : "steps"}`} />
        <CardLines
          empty="No steps yet"
          lines={recipe.steps.map((step, index) => ({
            key: String(index),
            swatch: stepColor(step, mixesById, shelf) ?? null,
            name: stepName(step, mixesById),
            meta: step.role,
            value: String(index + 1).padStart(2, "0"),
          }))}
        />
        <CardFooter text={recipe.notes || `${paints} ${paints === 1 ? "colour" : "colours"}`} date={recipe.createdAt} />
      </div>
    </article>
  );
}

/** What the parent passes in. */
interface RecipeStepsProps {
  recipe: Recipe;
  mixesById: Map<string, Mix>;
  shelf: PaintShelf;
  /** Opens a step's mix. */
  onViewMix?: (mix: Mix) => void;
  /** Opens a single paint's profile. */
  onViewPaint?: (paint: PaintRef) => void;
}

/** Every step in painting order, each with the colour it uses. */
export function RecipeSteps({ recipe, mixesById, shelf, onViewMix, onViewPaint }: RecipeStepsProps) {
  return (
    <ol className="recipe-steps">
      {recipe.steps.map((step, index) => {
        const mix = step.mixId ? mixesById.get(step.mixId) : undefined;
        const owned = !step.mixId ? shelf.find("", step.paint) : undefined;
        const color = mix?.color ?? owned?.swatch;
        const label = stepName(step, mixesById);
        const missing = !step.mixId && !shelf.isEmpty && !shelf.owns("", step.paint);
        return (
          <li className="recipe-step" key={index}>
            <span className="step-number">{String(index + 1).padStart(2, "0")}</span>
            <span className={`step-swatch ${color ? "" : "unknown"}`} style={color ? { backgroundColor: color } : undefined} aria-hidden="true" />
            <span className="step-copy">
              <span className="step-role">{step.role}</span>
              <strong className={step.mixId && !mix ? "step-gone" : ""}>
                {mix && onViewMix
                  ? <button className="step-mix-link" onClick={() => onViewMix(mix)} title={`View ${mix.name}`}>{label}</button>
                  : !step.mixId && onViewPaint && step.paint.trim()
                    ? <button className="step-mix-link" onClick={() => onViewPaint({ brand: owned?.brand ?? "", name: step.paint })} aria-label={`View paint ${step.paint}`}>{label}</button>
                    : label}
                {mix && <span className="step-kind">mix</span>}
                {missing && <span className="missing-paint" title="Not on My paints">not owned</span>}
              </strong>
              {step.note && <small>{step.note}</small>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

