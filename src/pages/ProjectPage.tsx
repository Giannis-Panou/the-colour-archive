/*
 * One project's page (/projects/:id): photos, reference images, and its recipes and mixes.
 * Why it handles its own dialogs: adding photos and captions happens only here, so App needn't know about it.
 */

import { ArrowLeft, LoaderCircle, Pencil, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import type { Mix, Project, ProjectImageKind, ProjectInput, ProjectPhoto } from "../types";
import type { ArchiveApi } from "../hooks/useArchive";
import type { NewProjectPhoto } from "../lib/stores/types";
import type { PaintShelf } from "../lib/paints";
import { recipePath } from "../lib/paths";
import { preparePhoto } from "../lib/images";
import { markProjectUsed } from "../lib/recent";
import { chosenCover, imagesOf, MAX_PROJECT_PHOTOS, projectCover } from "../lib/projects";
import { hasTouchCamera, pastedImages } from "../lib/photoInput";
import { Modal } from "../components/Modal";
import { PageBanners, PageHeading } from "../components/PageHeading";
import { PhotoDialog } from "../components/projects/PhotoDialog";
import { ProjectForm } from "../components/projects/ProjectForm";
import { ProjectImages } from "../components/projects/ProjectImages";
import { RecipeCard } from "../components/recipes/RecipeCard";

const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" });
/** "photo" or "photos", for each of the two lists. */
const WORD: Record<ProjectImageKind, [string, string]> = { progress: ["photo", "photos"], reference: ["reference image", "reference images"] };

/** What the parent passes in. */
interface ProjectPageProps {
  archive: ArchiveApi;
  shelf: PaintShelf;
  errors: string[];
  notice: string;
  showNotice: (message: string) => void;
  onViewMix: (mix: Mix) => void;
}

/** The one open dialog, with what it needs. */
type Dialog =
  | null
  | { type: "edit" }
  | { type: "addPhotos"; kind: ProjectImageKind; images: string[]; note: string }
  | { type: "viewPhoto"; photo: ProjectPhoto; kind: ProjectImageKind };

/** One project: its progress photos, reference images, recipes and mixes. */
export function ProjectPage({ archive, shelf, errors, notice, showNotice, onViewMix }: ProjectPageProps) {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [photoError, setPhotoError] = useState("");
  const [touchCamera] = useState(hasTouchCamera);
  const project = archive.projects.find((item) => item.id === projectId);
  const mixesById = useMemo(() => new Map(archive.mixes.map((mix) => [mix.id, mix])), [archive.mixes]);
  // A dialog can't be closed halfway through saving.
  const close = () => { if (!archive.busy) setDialog(null); };
  const { setError } = archive;
  const canPastePhoto = Boolean(project) && (project?.photos.length ?? 0) < MAX_PROJECT_PHOTOS && !dialog;

  /**
   * Readies chosen, pasted or dropped images and asks for their captions. Only as many as there's
   * room for are kept, and any that can't be read are left out, with a note saying so.
   */
  const openPhotos = useCallback(async (files: File[], kind: ProjectImageKind, current: Project) => {
    const [one, many] = WORD[kind];
    const room = MAX_PROJECT_PHOTOS - imagesOf(current, kind).length;
    const wanted = files.slice(0, Math.max(0, room));
    const leftOut = (count: number) => (count === 1 ? `1 ${one} was` : `${count} ${many} were`);
    const notes: string[] = [];
    if (files.length > wanted.length) notes.push(`A project holds up to ${MAX_PROJECT_PHOTOS} ${many}, so ${leftOut(files.length - wanted.length)} left out.`);
    const images: string[] = [];
    let unreadable = "";
    for (const file of wanted) {
      try {
        images.push(await preparePhoto(file));
      } catch (error) {
        unreadable = error instanceof Error ? error.message : "The photo could not be read. Please try another image.";
      }
    }
    if (unreadable && images.length) notes.push(`${leftOut(wanted.length - images.length)} left out because ${wanted.length - images.length === 1 ? "it" : "they"} couldn't be read.`);
    if (!images.length) {
      setPhotoError(unreadable || `There's no room for more ${many}. Remove one to add another.`);
      return;
    }
    setPhotoError("");
    setError("");
    setDialog({ type: "addPhotos", kind, images, note: notes.join(" ") });
  }, [setError]);

  // Opening a project counts as working on it, for "Pick up where you left off" on the home page.
  const projectExists = Boolean(project);
  useEffect(() => {
    if (projectId && projectExists) markProjectUsed(projectId);
  }, [projectId, projectExists]);

  // Pasting images anywhere on the project's page adds them as progress photos.
  useEffect(() => {
    if (!canPastePhoto || !project) return undefined;
    function handlePaste(event: ClipboardEvent) {
      const files = pastedImages(event);
      if (!files.length || !project || document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      event.preventDefault();
      void openPhotos(files, "progress", project);
    }
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, [canPastePhoto, openPhotos, project]);

  if (archive.loading) {
    return <div className="archive-loading" role="status"><LoaderCircle size={22} className="spin" /><span>Loading your project…</span></div>;
  }
  if (!project) return <Navigate to="/projects" replace />;

  // The project holds ids; any whose recipe or mix was deleted is skipped.
  const recipes = project.recipeIds.flatMap((id) => archive.recipes.find((recipe) => recipe.id === id) ?? []);
  const mixes = project.mixIds.flatMap((id) => mixesById.get(id) ?? []);
  const dialogError = archive.kind === "cloud" ? archive.error : "";
  const cover = projectCover(project);
  const coverChosen = Boolean(chosenCover(project));

  /** Saves the photos from the caption dialog. */
  async function savePhotos(photos: NewProjectPhoto[]) {
    if (dialog?.type !== "addPhotos" || !project) return;
    const { kind } = dialog;
    if (await archive.addProjectPhotos(project, photos, kind)) {
      setDialog(null);
      const [one, many] = WORD[kind];
      showNotice(photos.length === 1 ? `${one[0].toUpperCase()}${one.slice(1)} added.` : `${photos.length} ${many} added.`);
    }
  }

  /** Removes a photo, with a few seconds to undo. */
  function deletePhoto(photo: ProjectPhoto, kind: ProjectImageKind) {
    if (!project) return;
    const projectId = project.id;
    const label = kind === "progress" ? "Photo" : "Reference image";
    archive.deleteWithUndo({
      message: photo.caption ? `${label} “${photo.caption}” removed.` : `${label} removed.`,
      hidden: { photos: [photo.id] },
      commit: () => archive.removeProjectPhotoById(projectId, photo.id),
    });
  }

  /** Pins an image as the cover, or unpins the pinned one so a random one shows again. */
  async function toggleCover(photo: ProjectPhoto) {
    if (!project) return;
    const unpin = project.coverPhotoId === photo.id;
    if (await archive.setProjectCover(project, unpin ? null : photo.id)) {
      showNotice(unpin ? "Cover unpinned. A random photo stands in for the project." : "Cover chosen.");
    }
  }

  /** Saves the project form. */
  async function save(values: ProjectInput) {
    if (!project) return;
    if (await archive.saveProject(values, project)) {
      setDialog(null);
      showNotice("Project updated.");
    }
  }

  /** Deletes the project, with Undo, and goes back to the list. */
  function remove() {
    if (!project) return;
    const { id, name } = project;
    archive.deleteWithUndo({ message: `“${name}” deleted.`, hidden: { projects: [id] }, commit: () => archive.deleteProjectById(id) });
    navigate("/projects");
  }

  const imageProps = {
    coverId: cover?.id,
    coverChosen,
    busy: archive.busy,
    onFiles: (files: File[], kind: ProjectImageKind) => { void openPhotos(files, kind, project); },
    onView: (photo: ProjectPhoto, kind: ProjectImageKind) => setDialog({ type: "viewPhoto", photo, kind }),
    onDelete: deletePhoto,
    onToggleCover: (photo: ProjectPhoto) => { void toggleCover(photo); },
  };

  return (
    <>
      <Link className="back-link" to="/projects"><ArrowLeft size={15} /> All projects</Link>
      <PageHeading
        eyebrow="PROJECT"
        title={project.name}
        subtitle={project.notes || `Started ${dateFormat.format(new Date(project.createdAt))}.`}
        action={(
          <div className="heading-actions">
            <button className="sort-button" onClick={() => { archive.setError(""); setDialog({ type: "edit" }); }}><Pencil size={15} /> Edit project</button>
            <button className="sort-button danger" onClick={remove}><Trash2 size={15} /> Delete</button>
          </div>
        )}
      />

      <PageBanners errors={[...errors, photoError]} notice={notice} />

      <ProjectImages
        {...imageProps}
        kind="progress"
        photos={project.photos}
        camera={touchCamera}
        hint={touchCamera ? undefined : "Choose several at once, or paste or drop them here."}
      />

      <ProjectImages {...imageProps} kind="reference" photos={project.references ?? []} />

      <section className="collection-section project-section">
        <div className="section-title-row">
          <div><h2>Recipes <span className="mix-total">{recipes.length}</span></h2></div>
        </div>
        {recipes.length ? (
          <div className="card-grid">
            {recipes.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} mixesById={mixesById} shelf={shelf} onView={(chosen) => navigate(recipePath(chosen.id))} />)}
          </div>
        ) : (
          <p className="section-empty">No recipes linked yet. <button className="text-button" onClick={() => setDialog({ type: "edit" })}>Choose recipes</button></p>
        )}
      </section>

      <section className="collection-section project-section">
        <div className="section-title-row">
          <div><h2>Mixes <span className="mix-total">{mixes.length}</span></h2></div>
        </div>
        {mixes.length ? (
          <ul className="mix-chips">
            {mixes.map((mix) => (
              <li key={mix.id}>
                <button className="mix-chip" onClick={() => onViewMix(mix)} aria-label={`View ${mix.name}`}>
                  <span className="collection-mix-swatch" style={{ backgroundColor: mix.color }} /> <strong>{mix.name}</strong> <small>{mix.color.toUpperCase()}</small>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="section-empty">No mixes linked yet. <button className="text-button" onClick={() => setDialog({ type: "edit" })}>Choose mixes</button></p>
        )}
      </section>

      {dialog?.type === "edit" && (
        <ProjectForm project={project} recipes={archive.recipes} mixes={archive.mixes} busy={archive.busy} saveError={dialogError} onSave={save} onClose={close} />
      )}
      {dialog?.type === "addPhotos" && (
        <PhotoDialog images={dialog.images} kind={dialog.kind} note={dialog.note} busy={archive.busy} saveError={archive.error} onSave={savePhotos} onClose={close} />
      )}
      {dialog?.type === "viewPhoto" && (
        <Modal onClose={close} labelledBy="photo-viewer-title" className="photo-viewer">
          <div className="photo-viewer-header">
            <h2 id="photo-viewer-title">{dialog.photo.caption || (dialog.kind === "progress" ? "Progress photo" : "Reference image")}</h2>
            <button className="modal-close" onClick={close} aria-label="Close photo"><X size={19} /></button>
          </div>
          <img src={dialog.photo.image} alt={dialog.photo.caption || `${dialog.kind === "progress" ? "Progress photo" : "Reference image"} for ${project.name}`} />
        </Modal>
      )}
    </>
  );
}
