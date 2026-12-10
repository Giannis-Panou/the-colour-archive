/*
 * The step between choosing photos and saving them, for captions.
 * Why: several photos can be added at once, and this is the chance to leave out one picked by mistake.
 */

import { Check, LoaderCircle, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { ProjectImageKind } from "../../types";
import type { NewProjectPhoto } from "../../lib/stores/types";
import { Modal } from "../Modal";

/** What the parent passes in. */
interface PhotoDialogProps {
  /** The prepared photos, as data URLs. */
  images: string[];
  kind: ProjectImageKind;
  /** Why some chosen photos were left out (too many, or unreadable), if any were. */
  note?: string;
  busy: boolean;
  saveError: string;
  onSave: (photos: NewProjectPhoto[]) => void;
  onClose: () => void;
}

/** The wording for progress photos and for reference images. */
const WORDS: Record<ProjectImageKind, { one: string; many: string; placeholder: string }> = {
  progress: { one: "photo", many: "photos", placeholder: "e.g. Base coats done" },
  reference: { one: "reference image", many: "reference images", placeholder: "e.g. Box art, front" },
};

/** Preview one or more chosen photos, give each a caption if you like, and save them together. */
export function PhotoDialog({ images, kind, note, busy, saveError, onSave, onClose }: PhotoDialogProps) {
  const [photos, setPhotos] = useState<NewProjectPhoto[]>(() => images.map((image) => ({ image, caption: "" })));
  const words = WORDS[kind];
  const many = photos.length > 1;
  const count = many ? `${photos.length} ${words.many}` : `a ${words.one}`;

  /** Saves all the photos together. */
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!busy && photos.length) onSave(photos.map(({ image, caption }) => ({ image, caption: caption.trim() })));
  }

  /** Changes one photo's caption. */
  function setCaption(index: number, caption: string) {
    setPhotos((current) => current.map((photo, at) => (at === index ? { ...photo, caption } : photo)));
  }

  /** Drops one photo. With none left there's nothing to save, so the dialog closes. */
  function leaveOut(index: number) {
    const next = photos.filter((_, at) => at !== index);
    if (!next.length) onClose();
    else setPhotos(next);
  }

  return (
    <Modal onClose={onClose} labelledBy="photo-title" className={`collection-modal photo-modal ${many ? "photo-modal-many" : ""}`}>
      <div className="modal-header">
        <div><h2 id="photo-title">Add {count}<span>.</span></h2></div>
        <button className="modal-close" onClick={onClose} aria-label="Close photo dialog"><X size={19} /></button>
      </div>
      <form onSubmit={submit}>
        <div className="collection-form-content">
          {note && <p className="photo-batch-note" role="status">{note}</p>}
          {many ? (
            <ul className="photo-batch">
              {photos.map((photo, index) => (
                <li key={photo.image.slice(-48) + index}>
                  <div className="photo-batch-preview">
                    <img src={photo.image} alt={`Chosen ${words.one} ${index + 1}`} />
                    <button type="button" className="photo-batch-remove" onClick={() => leaveOut(index)} aria-label={`Leave out ${words.one} ${index + 1}`} title="Leave this one out">
                      <X size={14} />
                    </button>
                  </div>
                  <label className="field-label">
                    <span className="sr-only">Caption for {words.one} {index + 1}</span>
                    <input className="text-input" value={photo.caption} onChange={(event) => setCaption(index, event.target.value)} placeholder="Caption (optional)" maxLength={80} autoFocus={index === 0} />
                  </label>
                </li>
              ))}
            </ul>
          ) : photos[0] && (
            <>
              <img className="photo-preview" src={photos[0].image} alt={`The ${words.one} you chose`} />
              <label className="field-label"><span className="field-label-text">Caption <span className="optional-label">OPTIONAL</span></span>
                <input className="text-input" value={photos[0].caption} onChange={(event) => setCaption(0, event.target.value)} placeholder={words.placeholder} autoFocus maxLength={80} />
              </label>
            </>
          )}
          {saveError && <div className="form-error" role="alert">{saveError}</div>}
        </div>
        <div className="modal-footer">
          <span />
          <div>
            <button className="cancel-button" type="button" onClick={onClose} disabled={busy}>Cancel</button>
            <button className="primary-button save-button" type="submit" disabled={busy || !photos.length}>
              {busy ? <LoaderCircle size={16} className="spin" /> : <Check size={16} />} {busy ? "Saving…" : many ? `Save ${photos.length} ${words.many}` : kind === "progress" ? "Save photo" : "Save reference"}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
