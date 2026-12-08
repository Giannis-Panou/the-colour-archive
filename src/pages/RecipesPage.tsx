import { BookOpen, LoaderCircle, Plus, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import type { Mix, Recipe, RecipeInput } from "../types";
import type { ArchiveApi } from "../hooks/useArchive";
import { isString, usePageState } from "../hooks/usePageState";
import { markRecipeUsed } from "../lib/recent";
import type { PaintRef, PaintShelf } from "../lib/paints";
import { PageBanners, PageHeading } from "../components/PageHeading";
import { RecipeCard, RecipeDetail } from "../components/recipes/RecipeCard";
import { RecipeForm } from "../components/recipes/RecipeForm";

interface RecipesPageProps {
  archive: ArchiveApi;
  shelf: PaintShelf;
  errors: string[];
  notice: string;
  showNotice: (message: string) => void;
  onViewMix: (mix: Mix) => void;
  onViewPaint: (paint: PaintRef) => void;
}

/** Paint schemes: ordered steps from primer to varnish, each using a mix or a single paint. */
export function RecipesPage({ archive, shelf, errors, notice, showNotice, onViewMix, onViewPaint }: RecipesPageProps) {
  const [editing, setEditing] = useState<{ recipe: Recipe | null; initial?: RecipeInput } | null>(null);
  const [query, setQuery] = usePageState("recipes:query", "", isString);
  const [viewing, setViewing] = useState<string | null>(null);
  // A link to one recipe (/recipes?recipe=<id>), from a mix's details or the search, opens it.
  const [searchParams, setSearchParams] = useSearchParams();
  const linked = searchParams.get("recipe");
  const linkedExists = archive.recipes.some((recipe) => recipe.id === linked);
  const shown = viewing ?? (linkedExists ? linked : null);
  useEffect(() => { if (shown) markRecipeUsed(shown); }, [shown]);
  const viewed = archive.recipes.find((recipe) => recipe.id === shown);
  function closeRecipe() {
    setViewing(null);
    if (linked) setSearchParams({}, { replace: true });
  }
  const mixesById = useMemo(() => new Map(archive.mixes.map((mix) => [mix.id, mix])), [archive.mixes]);

  const visible = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return archive.recipes;
    return archive.recipes.filter((recipe) => [
      recipe.name, recipe.notes,
      ...recipe.steps.map((step) => `${step.role} ${step.paint} ${step.note} ${step.mixId ? mixesById.get(step.mixId)?.name ?? "" : ""}`),
    ].join(" ").toLowerCase().includes(search));
  }, [archive.recipes, query, mixesById]);

  function openForm(recipe: Recipe | null, initial?: RecipeInput) {
    archive.setError("");
    setEditing({ recipe, initial });
  }

  function duplicate(recipe: Recipe) {
    openForm(null, { name: `${recipe.name} (copy)`.slice(0, 70), notes: recipe.notes, steps: recipe.steps.map((step) => ({ ...step })) });
  }

  async function save(values: RecipeInput) {
    if (!editing) return;
    const saved = await archive.saveRecipe(values, editing.recipe);
    if (!saved) return;
    markRecipeUsed(saved.id);
    setEditing(null);
    showNotice(editing.recipe ? "Recipe updated." : "Recipe saved.");
  }

  function remove(recipe: Recipe) {
    archive.deleteWithUndo({ message: `“${recipe.name}” deleted.`, hidden: { recipes: [recipe.id] }, commit: () => archive.deleteRecipe(recipe.id) });
  }

  return (
    <>
      <PageHeading
        title="Recipes"
        action={<button className="primary-button" onClick={() => openForm(null)} disabled={archive.loading}><Plus size={18} strokeWidth={2.4} /> New recipe</button>}
      />

      <section className="collection-section">
        <div className="section-title-row">
          <div>
            <h2>Your recipes <span className="mix-total">{archive.recipes.length}</span></h2>
          </div>
          {archive.recipes.length > 0 && (
            <div className="collection-controls">
              <label className="search-box">
                <Search size={16} />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search recipes..." aria-label="Search recipes" />
                {query && <button className="clear-search" onClick={() => setQuery("")} aria-label="Clear search"><X size={14} /></button>}
              </label>
            </div>
          )}
        </div>

        <PageBanners errors={errors} notice={notice} />

        {archive.loading ? (
          <div className="archive-loading" role="status"><LoaderCircle size={22} className="spin" /><span>Loading your recipes…</span></div>
        ) : visible.length > 0 ? (
          <div className="card-grid">
            {visible.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} mixesById={mixesById} shelf={shelf} onView={(chosen) => setViewing(chosen.id)} onEdit={openForm} onDuplicate={duplicate} onDelete={remove} />)}
          </div>
        ) : archive.recipes.length > 0 ? (
          <div className="empty-search">
            <Search size={22} />
            <h3>No recipes found</h3>
            <p>Try a different name, paint or technique.</p>
            <button className="text-button" onClick={() => setQuery("")}>Clear search</button>
          </div>
        ) : (
          <div className="empty-search page-empty">
            <BookOpen size={23} />
            <h3>Write down your first scheme</h3>
            <p>Base, shade, layer, highlight: save the steps that worked so the next model matches the last.</p>
            <button className="primary-button" onClick={() => openForm(null)}><Plus size={16} /> New recipe</button>
          </div>
        )}
      </section>

      {viewed && (
        <RecipeDetail
          recipe={viewed}
          mixesById={mixesById}
          shelf={shelf}
          onViewMix={onViewMix}
          onViewPaint={onViewPaint}
          onEdit={openForm}
          onDuplicate={duplicate}
          onDelete={remove}
          onClose={closeRecipe}
        />
      )}

      {editing && (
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
      )}
    </>
  );
}
