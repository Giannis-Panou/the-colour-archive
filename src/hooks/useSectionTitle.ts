import { useLocation, useMatch } from "react-router";
import type { Archive, Collection } from "../types";

/**
 * What the top bar names after "My archive /" for the page that's open (null on the home page), and
 * the collection open at /collections/:id, if any.
 */
export function useSectionTitle(archive: Archive, signedIn: boolean): { sectionTitle: string | null; onProfile: boolean; collectionId: string | undefined; selectedCollection: Collection | null } {
  const location = useLocation();
  // Each asks "is this the page that's open?". React needs them all asked every time, in the same order.
  const collectionMatch = useMatch("/collections/:collectionId");
  const projectMatch = useMatch("/projects/:projectId");
  const mixMatch = useMatch("/mixes/:mixId");
  const recipeMatch = useMatch("/recipes/:recipeId");
  const onPaint = Boolean(useMatch("/paints/paint"));
  const onProfile = Boolean(useMatch("/profile"));
  const onMixes = Boolean(useMatch("/mixes"));
  const onCollections = Boolean(useMatch("/collections"));
  const onRecipes = Boolean(useMatch("/recipes"));
  const onProjects = Boolean(useMatch("/projects"));
  const onPaints = Boolean(useMatch("/paints"));
  const onShopping = Boolean(useMatch("/paints/shopping"));

  const collectionId = collectionMatch?.params.collectionId;
  const selectedCollection = archive.collections.find((collection) => collection.id === collectionId) || null;
  // The brand open on My paints (/paints?brand=Citadel).
  const paintsBrand = onPaints ? new URLSearchParams(location.search).get("brand") : null;
  const openProject = archive.projects.find((project) => project.id === projectMatch?.params.projectId);
  const openMix = archive.mixes.find((mix) => mix.id === mixMatch?.params.mixId);
  const openRecipe = archive.recipes.find((recipe) => recipe.id === recipeMatch?.params.recipeId);
  const paintName = onPaint ? new URLSearchParams(location.search).get("name") : null;

  const sectionTitle = onProfile && signedIn ? "Profile"
    : selectedCollection?.name
    ?? (onMixes ? "Mixes"
      : onCollections ? "Collections"
      : onRecipes ? "Recipes"
      : onProjects ? "Projects"
      : projectMatch ? openProject?.name ?? "Project"
      : mixMatch ? openMix?.name ?? "Mix"
      : recipeMatch ? openRecipe?.name ?? "Recipe"
      : onPaint ? paintName || "Paint"
      : onPaints ? (paintsBrand ? `My paints · ${paintsBrand}` : "My paints")
      : onShopping ? "Shopping list"
      : null);

  return { sectionTitle, onProfile, collectionId, selectedCollection };
}
