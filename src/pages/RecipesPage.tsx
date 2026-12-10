/*
 * The Recipes page (/recipes): every recipe as a card, with a search.
 * Why the form comes from useRecipeForm: a recipe's own page needs the same one.
 */

import { BookOpen, LoaderCircle, Plus, Search, X } from "lucide-react";
import { useMemo } from "react";
import { useNavigate } from "react-router";
import type { ArchiveApi } from "../hooks/useArchive";
import { isString, usePageState } from "../hooks/usePageState";
import { useRecipeForm } from "../hooks/useRecipeForm";
import type { PaintShelf } from "../lib/paints";
import { recipePath } from "../lib/paths";
import { PageBanners, PageHeading } from "../components/PageHeading";
import { RecipeCard } from "../components/recipes/RecipeCard";

/** What the parent passes in. */
interface RecipesPageProps {
  archive: ArchiveApi;
  shelf: PaintShelf;
  errors: string[];
  notice: string;
  showNotice: (message: string) => void;
}

/** Paint schemes: ordered steps from primer to varnish, each using a mix or a single paint. */
export function RecipesPage({ archive, shelf, errors, notice, showNotice }: RecipesPageProps) {
  const navigate = useNavigate();
  const [query, setQuery] = usePageState("recipes:query", "", isString);
  const { openForm, duplicate, remove, form } = useRecipeForm(archive, showNotice);
  // Steps hold only a mix's id; this finds the mix, for its name and colour.
  const mixesById = useMemo(() => new Map(archive.mixes.map((mix) => [mix.id, mix])), [archive.mixes]);

  // The search covers names, notes, techniques, and the paints and mixes in every step.
  const visible = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return archive.recipes;
    return archive.recipes.filter((recipe) => [
      recipe.name, recipe.notes,
      ...recipe.steps.map((step) => `${step.role} ${step.paint} ${step.note} ${step.mixId ? mixesById.get(step.mixId)?.name ?? "" : ""}`),
    ].join(" ").toLowerCase().includes(search));
  }, [archive.recipes, query, mixesById]);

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
            {visible.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} mixesById={mixesById} shelf={shelf} onView={(chosen) => navigate(recipePath(chosen.id))} onEdit={openForm} onDuplicate={duplicate} onDelete={remove} />)}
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

      {form}
    </>
  );
}
