/*
 * One recipe's page (/recipes/:id), in the layout shared with mixes and paints (ItemView).
 * Why: the card has room for three steps, and you need all of them in front of you while painting.
 */

import { Copy, Hammer, LoaderCircle, Pencil, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import type { Mix } from "../types";
import type { ArchiveApi } from "../hooks/useArchive";
import { useRecipeForm } from "../hooks/useRecipeForm";
import type { PaintRef, PaintShelf } from "../lib/paints";
import { recipePath } from "../lib/paths";
import { markRecipeUsed } from "../lib/recent";
import { ItemSection, ItemView } from "../components/ItemView";
import { useLeave } from "../hooks/useLeave";
import { RecipeColors, RecipeSteps } from "../components/recipes/RecipeCard";

const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "long", year: "numeric" });

/** What the parent passes in. */
interface RecipePageProps {
  archive: ArchiveApi;
  shelf: PaintShelf;
  errors: string[];
  notice: string;
  showNotice: (message: string) => void;
  onViewMix: (mix: Mix) => void;
  onViewPaint: (paint: PaintRef) => void;
}

/** One recipe: every step in painting order, its notes, and the projects that use it. */
export function RecipePage({ archive, shelf, errors, notice, showNotice, onViewMix, onViewPaint }: RecipePageProps) {
  const { recipeId } = useParams();
  const navigate = useNavigate();
  const recipe = archive.recipes.find((item) => item.id === recipeId);
  const leave = useLeave("/recipes");
  // Set once the recipe is deleted here, so the page goes back rather than to the list.
  const [leaving, setLeaving] = useState(false);
  const mixesById = useMemo(() => new Map(archive.mixes.map((mix) => [mix.id, mix])), [archive.mixes]);
  // A duplicate, once saved, opens on its own page.
  const recipes = useRecipeForm(archive, showNotice, (saved, isNew) => { if (isNew) navigate(recipePath(saved.id)); });

  // Opening a recipe counts as working on it, for "Pick up where you left off" on the home page.
  const exists = Boolean(recipe);
  useEffect(() => {
    if (recipeId && exists) markRecipeUsed(recipeId);
  }, [recipeId, exists]);

  if (archive.loading) {
    return <div className="archive-loading" role="status"><LoaderCircle size={22} className="spin" /><span>Loading your recipe…</span></div>;
  }
  if (!recipe) return leaving ? null : <Navigate to="/recipes" replace />;

  const projects = archive.projects.filter((project) => project.recipeIds.includes(recipe.id));
  const steps = recipe.steps.length;

  return (
    <ItemView
      back={{ to: "/recipes", label: "All recipes" }}
      kind="RECIPE"
      title={recipe.name}
      facts={<>{steps} {steps === 1 ? "step" : "steps"}{" · "}Saved <time dateTime={recipe.createdAt}>{dateFormat.format(new Date(recipe.createdAt))}</time></>}
      actions={(
        <>
          <button className="sort-button" onClick={() => recipes.duplicate(recipe)} title="Start a new recipe from a copy of this one"><Copy size={15} /> Duplicate</button>
          <button className="sort-button" onClick={() => recipes.openForm(recipe)}><Pencil size={15} /> Edit recipe</button>
          <button className="sort-button danger" onClick={() => { setLeaving(true); recipes.remove(recipe); leave(); }} disabled={archive.busy}><Trash2 size={15} /> Delete</button>
        </>
      )}
      media={<RecipeColors recipe={recipe} mixesById={mixesById} shelf={shelf} className="card-media item-band" />}
      errors={errors}
      notice={notice}
    >
      <ItemSection title="Steps" count={steps}>
        {steps ? <RecipeSteps recipe={recipe} mixesById={mixesById} shelf={shelf} onViewMix={onViewMix} onViewPaint={onViewPaint} /> : <p className="section-empty">No steps yet.</p>}
      </ItemSection>

      {recipe.notes && (
        <ItemSection title="Notes">
          <p className="item-notes">{recipe.notes}</p>
        </ItemSection>
      )}

      {projects.length > 0 && (
        <ItemSection title="Used in" count={projects.length}>
          <ul className="mix-chips">
            {projects.map((project) => (
              <li key={project.id}><Link className="mix-chip" to={`/projects/${project.id}`}><Hammer size={14} aria-hidden="true" /> <strong>{project.name}</strong></Link></li>
            ))}
          </ul>
        </ItemSection>
      )}

      {recipes.form}
    </ItemView>
  );
}
