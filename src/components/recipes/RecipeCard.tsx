import { Copy, Pencil, Trash2, X } from "lucide-react";
import type { MouseEvent } from "react";
import type { Mix, Recipe } from "../../types";
import type { PaintRef, PaintShelf } from "../../lib/paints";
import { CardFooter, CardLines, CardTitle } from "../Card";
import { Modal } from "../Modal";

const longDate = new Intl.DateTimeFormat("en", { day: "numeric", month: "long", year: "numeric" });

interface RecipeActions {
  onEdit?: (recipe: Recipe) => void;
  onDelete?: (recipe: Recipe) => void;
  /** Opens the form for a new recipe copied from this one. */
  onDuplicate?: (recipe: Recipe) => void;
}

interface RecipeCardProps extends RecipeActions {
  recipe: Recipe;
  mixesById: Map<string, Mix>;
  shelf: PaintShelf;
  /** Opens the whole recipe. */
  onView: (recipe: Recipe) => void;
}

/** The colour a step paints with: its mix's colour, or the paint's swatch from My paints. */
function stepColor(step: Recipe["steps"][number], mixesById: Map<string, Mix>, shelf: PaintShelf) {
  return step.mixId ? mixesById.get(step.mixId)?.color : shelf.find("", step.paint)?.swatch;
}

function stepName(step: Recipe["steps"][number], mixesById: Map<string, Mix>) {
  return step.mixId ? mixesById.get(step.mixId)?.name ?? "A mix that was deleted" : step.paint;
}

/** A recipe as a card, the same shape as every other card: its colours, then the first steps. */
export function RecipeCard({ recipe, mixesById, shelf, onView, onEdit, onDelete, onDuplicate }: RecipeCardProps) {
  const paints = new Set(recipe.steps.map((step) => stepName(step, mixesById).trim().toLowerCase()).filter(Boolean)).size;

  function clickCard(event: MouseEvent<HTMLElement>) {
    if ((event.target as HTMLElement).closest("button, a")) return;
    onView(recipe);
  }

  return (
    <article className="archive-card recipe-card" id={`recipe-${recipe.id}`} onClick={clickCard}>
      <div className="card-media">
        <span className="project-colors" aria-hidden="true">
          {recipe.steps.map((step, index) => {
            const color = stepColor(step, mixesById, shelf);
            return <i key={index} className={color ? "" : "unknown"} style={color ? { backgroundColor: color } : undefined} />;
          })}
        </span>
        <button className="mix-open" onClick={() => onView(recipe)} aria-label={`View ${recipe.name}`} title={`View ${recipe.name}`} />
        {(onEdit || onDelete || onDuplicate) && (
          <div className="mix-card-actions">
            {onDuplicate && <button className="edit-button" onClick={() => onDuplicate(recipe)} aria-label={`Duplicate ${recipe.name}`} title={`Duplicate ${recipe.name}`}><Copy size={15} /></button>}
            {onEdit && <button className="edit-button" onClick={() => onEdit(recipe)} aria-label={`Edit ${recipe.name}`} title={`Edit ${recipe.name}`}><Pencil size={15} /></button>}
            {onDelete && <button className="delete-button" onClick={() => onDelete(recipe)} aria-label={`Delete ${recipe.name}`} title={`Delete ${recipe.name}`}><Trash2 size={15} /></button>}
          </div>
        )}
      </div>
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

interface RecipeDetailProps extends RecipeStepsProps, RecipeActions {
  onClose: () => void;
}

/** The whole recipe: its colours, notes and every step, with its actions. */
export function RecipeDetail({ recipe, mixesById, shelf, onViewMix, onViewPaint, onEdit, onDelete, onDuplicate, onClose }: RecipeDetailProps) {
  // Opening a mix or paint, editing or deleting moves on from the recipe, so the dialog closes first.
  const then = <T,>(action?: (value: T) => void) => action && ((value: T) => { onClose(); action(value); });
  return (
    <Modal onClose={onClose} labelledBy="recipe-detail-title" className="mix-detail recipe-detail">
      <div className="card-media recipe-detail-colors">
        <span className="project-colors" aria-hidden="true">
          {recipe.steps.map((step, index) => {
            const color = stepColor(step, mixesById, shelf);
            return <i key={index} className={color ? "" : "unknown"} style={color ? { backgroundColor: color } : undefined} />;
          })}
        </span>
        <button className="modal-close mix-detail-close" onClick={onClose} aria-label="Close recipe"><X size={19} /></button>
      </div>
      <div className="mix-detail-body">
        <div className="mix-detail-heading">
          <h2 id="recipe-detail-title">{recipe.name}<span>.</span></h2>
          <p>
            {recipe.steps.length} {recipe.steps.length === 1 ? "step" : "steps"}
            {" · "}Saved <time dateTime={recipe.createdAt}>{longDate.format(new Date(recipe.createdAt))}</time>
          </p>
        </div>
        {recipe.notes && <p className="recipe-notes">{recipe.notes}</p>}
        <RecipeSteps recipe={recipe} mixesById={mixesById} shelf={shelf} onViewMix={then(onViewMix)} onViewPaint={then(onViewPaint)} />
      </div>
      {(onEdit || onDelete || onDuplicate) && (
        <div className="modal-footer mix-detail-footer">
          {onDelete ? <button className="sort-button" onClick={() => then(onDelete)?.(recipe)}><Trash2 size={15} /> Delete</button> : <span />}
          <div>
            {onDuplicate && <button className="cancel-button" onClick={() => then(onDuplicate)?.(recipe)}><Copy size={15} /> Duplicate</button>}
            {onEdit && <button className="primary-button save-button" onClick={() => then(onEdit)?.(recipe)}><Pencil size={15} /> Edit recipe</button>}
          </div>
        </div>
      )}
    </Modal>
  );
}
