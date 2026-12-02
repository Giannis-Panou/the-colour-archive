import { ArrowLeft, Camera, ImagePlus, LoaderCircle, Pencil, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import type { Mix, ProjectInput, ProjectPhoto } from "../types";
import type { ArchiveApi } from "../hooks/useArchive";
import type { PaintRef, PaintShelf } from "../lib/paints";
import { preparePhoto } from "../lib/images";
import { markProjectUsed } from "../lib/recent";
import { draggingFiles, hasTouchCamera, imageFromTransfer, pastedImage } from "../lib/photoInput";
import { Modal } from "../components/Modal";
import { PageBanners, PageHeading } from "../components/PageHeading";
import { PhotoDialog } from "../components/projects/PhotoDialog";
import { ProjectForm } from "../components/projects/ProjectForm";
import { RecipeCard } from "../components/recipes/RecipeCard";

/** Enough for a project's story without filling browser storage. */
export const MAX_PROJECT_PHOTOS = 12;

const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" });

interface ProjectPageProps {
  archive: ArchiveApi;
  shelf: PaintShelf;
  errors: string[];
  notice: string;
  showNotice: (message: string) => void;
  onViewMix: (mix: Mix) => void;
  onViewPaint: (paint: PaintRef) => void;
}

type Dialog = null | { type: "edit" } | { type: "addPhoto"; image: string } | { type: "viewPhoto"; photo: ProjectPhoto };

/** One project: its recipes, its mixes and its progress photos. */
export function ProjectPage({ archive, shelf, errors, notice, showNotice, onViewMix, onViewPaint }: ProjectPageProps) {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [photoError, setPhotoError] = useState("");
  const [dropping, setDropping] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const [touchCamera] = useState(hasTouchCamera);
  const project = archive.projects.find((item) => item.id === projectId);
  const mixesById = useMemo(() => new Map(archive.mixes.map((mix) => [mix.id, mix])), [archive.mixes]);
  const close = () => { if (!archive.busy) setDialog(null); };
  const { setError } = archive;
  const canAddPhoto = Boolean(project) && (project?.photos.length ?? 0) < MAX_PROJECT_PHOTOS && !dialog;

  /** Readies a chosen, pasted or dropped photo and asks for its caption. */
  const openPhoto = useCallback(async (file: File) => {
    try {
      const image = await preparePhoto(file);
      setPhotoError("");
      setError("");
      setDialog({ type: "addPhoto", image });
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "The photo could not be read. Please try another image.");
    }
  }, [setError]);

  // Opening a project counts as working on it, for "Pick up where you left off" on the home page.
  const projectExists = Boolean(project);
  useEffect(() => {
    if (projectId && projectExists) markProjectUsed(projectId);
  }, [projectId, projectExists]);

  // Pasting an image anywhere on the project's page adds it as a progress photo.
  useEffect(() => {
    if (!canAddPhoto) return undefined;
    function handlePaste(event: ClipboardEvent) {
      const file = pastedImage(event);
      if (!file || document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      event.preventDefault();
      void openPhoto(file);
    }
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, [canAddPhoto, openPhoto]);

  if (archive.loading) {
    return <div className="archive-loading" role="status"><LoaderCircle size={22} className="spin" /><span>Loading your project…</span></div>;
  }
  if (!project) return <Navigate to="/projects" replace />;

  const recipes = project.recipeIds.flatMap((id) => archive.recipes.find((recipe) => recipe.id === id) ?? []);
  const mixes = project.mixIds.flatMap((id) => mixesById.get(id) ?? []);
  const dialogError = archive.kind === "cloud" ? archive.error : "";
  const full = project.photos.length >= MAX_PROJECT_PHOTOS;

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    input.value = "";
    if (file) await openPhoto(file);
  }

  function dropPhoto(event: DragEvent<HTMLElement>) {
    setDropping(false);
    const file = imageFromTransfer(event.dataTransfer);
    if (!file || full) return;
    event.preventDefault();
    void openPhoto(file);
  }

  async function savePhoto(caption: string) {
    if (dialog?.type !== "addPhoto" || !project) return;
    if (await archive.addProjectPhoto(project, dialog.image, caption)) {
      setDialog(null);
      showNotice("Photo added.");
    }
  }

  function deletePhoto(photo: ProjectPhoto) {
    if (!project) return;
    const projectId = project.id;
    archive.deleteWithUndo({
      message: photo.caption ? `Photo “${photo.caption}” removed.` : "Photo removed.",
      hidden: { photos: [photo.id] },
      commit: () => archive.removeProjectPhotoById(projectId, photo.id),
    });
  }

  async function save(values: ProjectInput) {
    if (!project) return;
    if (await archive.saveProject(values, project)) {
      setDialog(null);
      showNotice("Project updated.");
    }
  }

  function remove() {
    if (!project) return;
    const { id, name } = project;
    archive.deleteWithUndo({ message: `“${name}” deleted.`, hidden: { projects: [id] }, commit: () => archive.deleteProjectById(id) });
    navigate("/projects");
  }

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

      <section
        className={`collection-section project-section photo-section ${dropping ? "photo-dropping" : ""}`}
        onDragOver={(event) => { if (full || !draggingFiles(event.dataTransfer)) return; event.preventDefault(); event.dataTransfer.dropEffect = "copy"; setDropping(true); }}
        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropping(false); }}
        onDrop={dropPhoto}
      >
        <div className="section-title-row">
          <div>
            <h2>Progress photos <span className="mix-total">{project.photos.length}</span></h2>
            <p>{full ? `A project holds up to ${MAX_PROJECT_PHOTOS} photos. Remove one to add another.` : dropping ? "Drop the photo to add it." : touchCamera ? "From bare plastic to finished model." : "From bare plastic to finished model. You can also paste or drop a photo here."}</p>
          </div>
          <div className="collection-controls">
            {touchCamera && <button className="sort-button" onClick={() => cameraInput.current?.click()} disabled={full || archive.busy}><Camera size={15} /> Take a photo</button>}
            <button className="sort-button" onClick={() => fileInput.current?.click()} disabled={full || archive.busy}><ImagePlus size={15} /> Add photo</button>
            <input ref={fileInput} className="sr-only" type="file" accept="image/*" onChange={choosePhoto} tabIndex={-1} aria-hidden="true" />
            {touchCamera && <input ref={cameraInput} className="sr-only" type="file" accept="image/*" capture="environment" onChange={choosePhoto} tabIndex={-1} aria-hidden="true" />}
          </div>
        </div>
        {project.photos.length ? (
          <div className="photo-grid">
            {project.photos.map((photo) => (
              <figure className="progress-photo" key={photo.id}>
                <button className="photo-open" onClick={() => setDialog({ type: "viewPhoto", photo })} aria-label={`View photo${photo.caption ? `: ${photo.caption}` : ""}`}>
                  {photo.image ? <img src={photo.image} alt="" /> : <Camera size={20} />}
                </button>
                <figcaption>
                  <span>{photo.caption || "Untitled photo"}</span>
                  <time dateTime={photo.addedAt}>{dateFormat.format(new Date(photo.addedAt))}</time>
                </figcaption>
                <button className="photo-delete delete-button" onClick={() => deletePhoto(photo)} aria-label={`Remove photo${photo.caption ? ` ${photo.caption}` : ""}`} title="Remove photo"><Trash2 size={14} /></button>
              </figure>
            ))}
          </div>
        ) : (
          <button className="photo-empty upload-zone" onClick={() => fileInput.current?.click()}>
            <span className="upload-icon"><Camera size={18} /></span>
            <span className="upload-copy"><strong>Add your first progress photo</strong><small>JPG, PNG or WebP · up to 8 MB, resized</small></span>
          </button>
        )}
      </section>

      <section className="collection-section project-section">
        <div className="section-title-row">
          <div><h2>Recipes <span className="mix-total">{recipes.length}</span></h2><p>The schemes this project is painted with.</p></div>
        </div>
        {recipes.length ? (
          <div className="recipe-grid">
            {recipes.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} mixesById={mixesById} shelf={shelf} onViewMix={onViewMix} onViewPaint={onViewPaint} />)}
          </div>
        ) : (
          <p className="section-empty">No recipes linked yet. <button className="text-button" onClick={() => setDialog({ type: "edit" })}>Choose recipes</button></p>
        )}
      </section>

      <section className="collection-section project-section">
        <div className="section-title-row">
          <div><h2>Mixes <span className="mix-total">{mixes.length}</span></h2><p>Other colours from your archive.</p></div>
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
      {dialog?.type === "addPhoto" && (
        <PhotoDialog image={dialog.image} busy={archive.busy} saveError={archive.error} onSave={savePhoto} onClose={close} />
      )}
      {dialog?.type === "viewPhoto" && (
        <Modal onClose={close} labelledBy="photo-viewer-title" className="photo-viewer">
          <div className="photo-viewer-header">
            <h2 id="photo-viewer-title">{dialog.photo.caption || "Progress photo"}</h2>
            <button className="modal-close" onClick={close} aria-label="Close photo"><X size={19} /></button>
          </div>
          <img src={dialog.photo.image} alt={dialog.photo.caption || `Progress photo of ${project.name}`} />
        </Modal>
      )}
    </>
  );
}
