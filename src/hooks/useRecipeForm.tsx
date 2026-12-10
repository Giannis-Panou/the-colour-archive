import { useState } from "react";
import type { Recipe, RecipeInput } from "../types";
import type { ArchiveApi } from "./useArchive";
import { markRecipeUsed } from "../lib/recent";
import { RecipeForm } from "../components/recipes/RecipeForm";

/**
 * Editing, duplicating and deleting recipes, for the recipes list and a recipe's own page.
 * Render `form` where the form should appear; `onSaved` hears about every recipe saved.
 */
export function useRecipeForm(archive: ArchiveApi, showNotice: (message: string) => void, onSaved?: (recipe: Recipe, isNew: boolean) => void) {
  const [editing, setEditing] = useState<{ recipe: Recipe | null; initial?: RecipeInput } | null>(null);

  /** Opens the form for this recipe, or for a new one (null). Clears any old error first. */
  function openForm(recipe: Recipe | null, initial?: RecipeInput) {
    archive.setError("");
    setEditing({ recipe, initial });
  }

  /** Opens the form as a new recipe filled in from this one, to save a variation. */
  function duplicate(recipe: Recipe) {
    openForm(null, { name: `${recipe.name} (copy)`.slice(0, 70), notes: recipe.notes, steps: recipe.steps.map((step) => ({ ...step })) });
  }

  /** Saves the form. On failure it stays open, with the error inside and nothing lost. */
  async function save(values: RecipeInput) {
    if (!editing) return;
    const saved = await archive.saveRecipe(values, editing.recipe);
    if (!saved) return;
    markRecipeUsed(saved.id);
    setEditing(null);
    showNotice(editing.recipe ? "Recipe updated." : "Recipe saved.");
    onSaved?.(saved, !editing.recipe);
  }

  /** Deletes a recipe, with a few seconds to undo. */
  function remove(recipe: Recipe) {
    archive.deleteWithUndo({ message: `“${recipe.name}” deleted.`, hidden: { recipes: [recipe.id] }, commit: () => archive.deleteRecipe(recipe.id) });
  }

  const form = editing && (
    <RecipeForm
      recipe={editing.recipe}
      initial={editing.initial}
      mixes={archive.mixes}
      ownedPaints={archive.paints}
      busy={archive.busy}
      saveError={archive.kind === "cloud" ? archive.error : ""}
      onSave={save}
      onClose={() => { if (!archive.busy) setEditing(null); }}
    />
  );

  return { openForm, duplicate, remove, form };
}
