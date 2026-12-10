/*
 * A project's progress photos or reference images.
 * Why one component: the two sections work the same way and differ only in wording (COPY).
 */

import { Camera, ImagePlus, Pin, Trash2 } from "lucide-react";
import { useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from "react";
import type { ProjectImageKind, ProjectPhoto } from "../../types";
import { MAX_PROJECT_PHOTOS } from "../../lib/projects";
import { draggingFiles, imagesFromTransfer } from "../../lib/photoInput";

const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" });

/** The wording for each of the two sections. */
const COPY: Record<ProjectImageKind, { title: string; one: string; many: string; empty: string; emptyHint: string; add: string }> = {
  progress: {
    title: "Progress photos", one: "photo", many: "photos",
    empty: "Add your first progress photos", emptyHint: "Choose several at once · JPG, PNG or WebP · up to 8 MB each, resized",
    add: "Add photos",
  },
  reference: {
    title: "Reference images", one: "reference image", many: "reference images",
    empty: "Add your first reference images", emptyHint: "Choose several at once · JPG, PNG or WebP · up to 8 MB each, resized",
    add: "Add references",
  },
};

/** What the parent passes in. */
interface ProjectImagesProps {
  kind: ProjectImageKind;
  photos: ProjectPhoto[];
  /** The image standing for the project right now, chosen or picked at random. */
  coverId: string | undefined;
  /** True when coverId was chosen rather than picked at random. */
  coverChosen: boolean;
  busy: boolean;
  /** Phones and tablets: offer the camera next to the file picker. */
  camera?: boolean;
  /** Shown under the title instead of the usual line, e.g. how to paste. */
  hint?: ReactNode;
  onFiles: (files: File[], kind: ProjectImageKind) => void;
  onView: (photo: ProjectPhoto, kind: ProjectImageKind) => void;
  onDelete: (photo: ProjectPhoto, kind: ProjectImageKind) => void;
  onToggleCover: (photo: ProjectPhoto) => void;
}

/** One of a project's image lists: add several at once (pick, drop or camera), view, pin as cover, remove. */
export function ProjectImages({ kind, photos, coverId, coverChosen, busy, camera, hint, onFiles, onView, onDelete, onToggleCover }: ProjectImagesProps) {
  const copy = COPY[kind];
  const [dropping, setDropping] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const full = photos.length >= MAX_PROJECT_PHOTOS;
  /** The caption, for button descriptions such as "Remove photo Base coats". */
  const name = (photo: ProjectPhoto) => (photo.caption ? ` ${photo.caption}` : "");

  /** Photos from the file picker or camera. Emptied so the same ones can be chosen again. */
  function choose(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length) onFiles(files, kind);
  }

  /** Photos dropped on the section, unless it's full. */
  function drop(event: DragEvent<HTMLElement>) {
    setDropping(false);
    const files = imagesFromTransfer(event.dataTransfer);
    if (!files.length || full) return;
    event.preventDefault();
    onFiles(files, kind);
  }

  return (
    <section
      className={`collection-section project-section photo-section ${kind}-section ${dropping ? "photo-dropping" : ""}`}
      aria-labelledby={`${kind}-title`}
      onDragOver={(event) => { if (full || !draggingFiles(event.dataTransfer)) return; event.preventDefault(); event.dataTransfer.dropEffect = "copy"; setDropping(true); }}
      onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropping(false); }}
      onDrop={drop}
    >
      <div className="section-title-row">
        <div>
          <h2 id={`${kind}-title`}>{copy.title} <span className="mix-total">{photos.length}</span></h2>
          {(full || dropping || hint) && <p>{full ? `A project holds up to ${MAX_PROJECT_PHOTOS} ${copy.many}. Remove one to add another.` : dropping ? `Drop the ${copy.many} to add them.` : hint}</p>}
        </div>
        <div className="collection-controls">
          {camera && <button className="sort-button" onClick={() => cameraInput.current?.click()} disabled={full || busy}><Camera size={15} /> Take a photo</button>}
          <button className="sort-button" onClick={() => fileInput.current?.click()} disabled={full || busy}><ImagePlus size={15} /> {copy.add}</button>
          <input ref={fileInput} className="sr-only" type="file" accept="image/*" multiple onChange={choose} tabIndex={-1} aria-hidden="true" data-kind={kind} />
          {camera && <input ref={cameraInput} className="sr-only" type="file" accept="image/*" capture="environment" onChange={choose} tabIndex={-1} aria-hidden="true" />}
        </div>
      </div>
      {photos.length ? (
        <div className="photo-grid">
          {photos.map((photo) => {
            const isCover = photo.id === coverId;
            const pinned = isCover && coverChosen;
            return (
              <figure className={`progress-photo ${kind === "reference" ? "reference-photo" : ""} ${isCover ? "is-cover" : ""}`} key={photo.id}>
                <button className="photo-open" onClick={() => onView(photo, kind)} aria-label={`View ${copy.one}${photo.caption ? `: ${photo.caption}` : ""}`}>
                  {photo.image ? <img src={photo.image} alt="" /> : <Camera size={20} />}
                </button>
                <figcaption>
                  <span>{photo.caption || (kind === "progress" ? "Untitled photo" : "Untitled reference")}</span>
                  <time dateTime={photo.addedAt}>{dateFormat.format(new Date(photo.addedAt))}</time>
                </figcaption>
                <button
                  className={`photo-cover-button ${pinned ? "pinned" : isCover ? "random" : ""}`}
                  onClick={() => onToggleCover(photo)}
                  disabled={busy}
                  aria-pressed={pinned}
                  aria-label={pinned ? `Stop using${name(photo) || ` this ${copy.one}`} as the cover` : `Use${name(photo) || ` this ${copy.one}`} as the project's cover`}
                  title={pinned ? "The project's cover. Click to go back to a random one" : isCover ? "The cover for now, picked at random. Click to keep it" : "Use as the project's cover"}
                >
                  <Pin size={13} />{pinned ? <span>Cover</span> : isCover ? <span>Random cover</span> : null}
                </button>
                <button className="photo-delete delete-button" onClick={() => onDelete(photo, kind)} aria-label={`Remove ${copy.one}${name(photo)}`} title={`Remove ${copy.one}`}><Trash2 size={14} /></button>
              </figure>
            );
          })}
        </div>
      ) : (
        <button className="photo-empty upload-zone" onClick={() => fileInput.current?.click()} disabled={busy}>
          <span className="upload-icon">{kind === "progress" ? <Camera size={18} /> : <ImagePlus size={18} />}</span>
          <span className="upload-copy"><strong>{copy.empty}</strong><small>{copy.emptyHint}</small></span>
        </button>
      )}
    </section>
  );
}
