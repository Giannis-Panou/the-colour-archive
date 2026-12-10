/*
 * The form for a colour mix: name, colour, paints with drops, notes and a photo.
 * Why one form: a new mix, an edit and a duplicate differ only in what's filled in at the start.
 */

import { Camera, Check, ChevronDown, ImagePlus, LoaderCircle, Plus, X } from "lucide-react";
import { useCallback, useMemo, useRef, useState, type ChangeEvent, type ClipboardEvent, type DragEvent, type FormEvent } from "react";
import type { Mix, MixInput, OwnedPaint, Paint } from "../../types";
import { usePaintCatalog } from "../../hooks/usePaintCatalog";
import { cleanDrops } from "../../lib/drops";
import { preparePhoto } from "../../lib/images";
import { draggingFiles, hasTouchCamera, imageFromTransfer, pastedImage } from "../../lib/photoInput";
import { DEFAULT_BRANDS } from "../../lib/paints";
import { Modal } from "../Modal";
import { ColorSampler } from "./ColorSampler";
import { useDiscardGuard } from "../../hooks/useDiscardGuard";

/** What a new paint row starts with. */
const NEW_PAINT: Paint = { name: "", brand: "The Army Painter", drops: "1", swatch: "#8593aa" };

/** What the parent passes in. */
interface MixFormProps {
  /** The mix to edit, or null for a new one. */
  mix: Mix | null;
  /** For a new mix: what to start from, e.g. a copy of another mix. */
  initial?: MixInput;
  /** My paints: suggested as paint names, and used to fill in the brand. */
  ownedPaints: OwnedPaint[];
  busy: boolean;
  /** An error from saving, shown inside the form. */
  saveError: string;
  onSave: (values: MixInput) => void;
  onClose: () => void;
}

/** Add or edit a mix. Everything typed stays in the form until Save. */
export function MixForm({ mix, initial, ownedPaints, busy, saveError, onSave, onClose }: MixFormProps) {
  const start = mix ?? initial;
  const [name, setName] = useState(start?.name || "");
  const [color, setColor] = useState(start?.color || "#7187a1");
  const [notes, setNotes] = useState(start?.notes || "");
  const [image, setImage] = useState(start?.image || "");
  const [imageName, setImageName] = useState(start?.image ? "Current photo" : "");
  // Copied, so typing in the form can't change the saved mix before Save.
  const [paints, setPaints] = useState<Paint[]>(() => start?.paints.map((paint) => ({ ...paint })) || [{ ...NEW_PAINT }]);
  const [error, setError] = useState("");
  const [dropping, setDropping] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const [touchCamera] = useState(hasTouchCamera);
  const showError = useCallback((message: string) => setError(message), []);

  // Brands offered: the usual ones, any on My paints, and any this mix already uses.
  const brands = useMemo(() => [...new Set([
    ...DEFAULT_BRANDS.filter((brand) => brand !== "Other"),
    ...ownedPaints.map((paint) => paint.brand.trim()).filter(Boolean),
    ...(start?.paints.map((paint) => paint.brand) || []),
    "Other",
  ])], [ownedPaints, start]);
  const catalog = usePaintCatalog();
  // The row being typed in, so the suggestions follow what's typed there and its brand.
  const [typing, setTyping] = useState<{ name: string; brand: string }>({ name: "", brand: "" });
  // Names offered while typing: your own paints first, then the built-in list.
  const suggestions = useMemo(() => {
    const owned = [...ownedPaints].sort((a, b) => a.name.localeCompare(b.name)).map((paint) => ({ key: `own-${paint.id}`, name: paint.name, label: `${paint.brand} · on your shelf` }));
    const ownedNames = new Set(owned.map((paint) => paint.name.toLowerCase()));
    const listed = (catalog?.search(typing.name, typing.brand, 8) ?? [])
      .filter((paint) => !ownedNames.has(paint.name.toLowerCase()))
      .map((paint) => ({ key: `list-${paint.brand}-${paint.name}`, name: paint.name, label: [paint.brand, paint.range].filter(Boolean).join(" · ") }));
    return [...owned, ...listed];
  }, [ownedPaints, catalog, typing]);

  /** Changes one field of one paint row. */
  function updatePaint(index: number, key: keyof Paint, value: string) {
    setPaints((current) => current.map((paint, paintIndex) => (paintIndex === index ? { ...paint, [key]: value } : paint)));
  }

  /**
   * Fills in a paint's brand and swatch from what's known about its name: My paints first (your own
   * colours), then the built-in paint list for the chosen brand, then the list's only paint with
   * that name in any brand.
   */
  function knownPaint(name: string, brand: string): Partial<Paint> {
    const owned = ownedPaints.filter((paint) => paint.name.trim().toLowerCase() === name.trim().toLowerCase());
    if (owned.length === 1) return { brand: owned[0].brand, swatch: owned[0].swatch };
    const listed = catalog?.find(brand, name);
    if (listed) return { swatch: listed.swatch };
    const anyBrand = catalog?.findByName(name) ?? [];
    if (anyBrand.length === 1 && brands.includes(anyBrand[0].brand)) return { brand: anyBrand[0].brand, swatch: anyBrand[0].swatch };
    return {};
  }

  /** Typing a name also fills in the brand and colour, when the paint is a known one. */
  function updatePaintName(index: number, value: string) {
    setTyping({ name: value, brand: paints[index]?.brand ?? "" });
    setPaints((current) => current.map((paint, paintIndex) => (paintIndex === index
      ? { ...paint, name: value, ...knownPaint(value, paint.brand) }
      : paint)));
  }

  /** Changing the brand looks up that brand's colour for the same name. */
  function updatePaintBrand(index: number, value: string) {
    setPaints((current) => current.map((paint, paintIndex) => {
      if (paintIndex !== index) return paint;
      const listed = catalog?.find(value, paint.name);
      return { ...paint, brand: value, ...(listed ? { swatch: listed.swatch } : {}) };
    }));
  }

  /** Shrinks a photo and puts it in the form. However it arrives, it goes through here. */
  async function addPhoto(file: File) {
    try {
      setImage(await preparePhoto(file));
      setImageName(file.name || "Pasted photo");
      setError("");
    } catch (photoError) {
      setError(photoError instanceof Error ? photoError.message : "The photo could not be read. Please try another image.");
    }
  }

  /** A photo from the file picker or camera. Emptied so the same file can be chosen again. */
  async function handleImage(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    input.value = "";
    if (file) await addPhoto(file);
  }

  // A photo can also be pasted anywhere in the form, or dropped onto it.
  function handlePaste(event: ClipboardEvent<HTMLFormElement>) {
    const file = pastedImage(event);
    if (!file) return;
    event.preventDefault();
    void addPhoto(file);
  }

  /** A photo dropped on the form. */
  function handleDrop(event: DragEvent<HTMLFormElement>) {
    setDropping(false);
    const file = imageFromTransfer(event.dataTransfer);
    if (!file) return;
    event.preventDefault();
    void addPhoto(file);
  }

  /** Needed for dropping to work at all: browsers refuse drops unless this says yes. */
  function handleDragOver(event: DragEvent<HTMLFormElement>) {
    if (!draggingFiles(event.dataTransfer)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setDropping(true);
  }

  /** Takes the photo out of the form. */
  function removePhoto() {
    setImage("");
    setImageName("");
    if (fileInput.current) fileInput.current.value = "";
  }

  /** Leaves out empty paint rows, checks the rest, then saves. */
  function submit(event: FormEvent) {
    event.preventDefault();
    const cleanPaints = paints.filter((paint) => paint.name.trim());
    if (!name.trim()) return setError("Give your mix a name before saving.");
    if (!cleanPaints.length) return setError("Add at least one paint to your recipe.");
    // Drops are tidied here (0,5 becomes 0.5). Any that aren't a proper number stop the save.
    const counted = cleanPaints.flatMap((paint) => {
      const drops = cleanDrops(paint.drops);
      return drops ? [{ ...paint, drops }] : [];
    });
    if (counted.length < cleanPaints.length) return setError("Each paint needs a number of drops above 0, such as 2 or 0.5 (up to two decimals).");
    if (busy) return;
    onSave({ name: name.trim(), color, notes: notes.trim(), image, paints: counted });
  }

  // Closing with unsaved changes (Escape, outside click, X or Cancel) asks first.
  const { requestClose, prompt } = useDiscardGuard({ name, color, notes, image, paints }, onClose);

  return (
    <>
      <Modal onClose={requestClose} labelledBy="form-title" className="mix-modal">
        <div className="modal-header">
          <div><h2 id="form-title">{mix ? "Edit colour mix" : "A new colour mix"}<span>.</span></h2></div>
          <button className="modal-close" onClick={requestClose} aria-label="Close form"><X size={19} /></button>
        </div>
        <form
          onSubmit={submit}
          onPaste={handlePaste}
          onDragOver={handleDragOver}
          onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropping(false); }}
          onDrop={handleDrop}
          className={dropping ? "photo-dropping" : undefined}
        >
          <div className="form-scroll-area">
            <label className="field-label"><span className="field-label-text">What are you calling it?<span className="required-mark" aria-hidden="true">*</span></span>
              <input className="text-input" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Stormy midnight blue" autoFocus maxLength={70} />
            </label>

            <div className="field-label color-field-label">The colour you made
              <div className="color-input-wrap">
                <input type="color" value={color} onChange={(event) => setColor(event.target.value)} aria-label="Choose the mixed colour" />
                <span>{color.toUpperCase()}</span>
                <span className="color-field-hint">Pick the closest match</span>
              </div>
            </div>

            <div className="form-section-heading"><span>THE RECIPE</span><span className="ingredient-hint">Paint &amp; drop count</span></div>
            <div className="ingredients">
              {paints.map((paint, index) => (
                <div className="ingredient-row" key={index}>
                  <span className="ingredient-index">{String(index + 1).padStart(2, "0")}</span>
                  <label className="ingredient-input paint-field"><span className="sr-only">Paint name</span><input value={paint.name} onChange={(event) => updatePaintName(index, event.target.value)} onFocus={() => setTyping({ name: paint.name, brand: paint.brand })} placeholder="Paint name" maxLength={50} list={suggestions.length ? "paint-name-suggestions" : undefined} autoComplete="off" /></label>
                  <label className="ingredient-input brand-field"><span className="sr-only">Paint brand</span>
                    <select value={paint.brand} onChange={(event) => updatePaintBrand(index, event.target.value)}>{brands.map((brand) => <option key={brand}>{brand}</option>)}</select>
                    <ChevronDown size={15} className="select-chevron" aria-hidden="true" />
                  </label>
                  <label className="ingredient-input drops-field"><span className="sr-only">Number of drops</span><input inputMode="decimal" maxLength={6} autoComplete="off" value={paint.drops} onChange={(event) => updatePaint(index, "drops", event.target.value)} /><small>drops</small></label>
                </div>
              ))}
            </div>
            {suggestions.length > 0 && (
              <datalist id="paint-name-suggestions">
                {suggestions.map((paint) => <option key={paint.key} value={paint.name}>{paint.label}</option>)}
              </datalist>
            )}
            <button className="add-paint-button" type="button" onClick={() => setPaints((current) => [...current, { ...NEW_PAINT, swatch: "#ad8064" }])}><Plus size={15} /> Add another paint</button>

            <div className="form-lower-grid">
              <label className="field-label"><span className="field-label-text">A note for later <span className="optional-label">OPTIONAL</span></span>
                <textarea className="text-input notes-input" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="What did you use it for? Any tips for next time?" maxLength={240} />
              </label>
              <div className="field-label"><span className="field-label-text">A photo of your mix <span className="optional-label">OPTIONAL</span></span>
                {!image && (
                  <>
                    <button className={`upload-zone ${dropping ? "dropping" : ""}`} type="button" onClick={() => fileInput.current?.click()}>
                      <span className="upload-icon"><ImagePlus size={18} /></span>
                      <span className="upload-copy">
                        <strong>{dropping ? "Drop the photo here" : imageName || "Add a photo"}</strong>
                        <small>{touchCamera ? "JPG, PNG or WebP · up to 8 MB" : "Choose, paste or drop · JPG, PNG or WebP · up to 8 MB"}</small>
                      </span>
                      <Plus size={17} className="upload-plus" />
                    </button>
                    {touchCamera && (
                      <button className="sort-button take-photo" type="button" onClick={() => cameraInput.current?.click()}><Camera size={15} /> Take a photo</button>
                    )}
                  </>
                )}
                <input ref={fileInput} className="sr-only" type="file" accept="image/*" onChange={handleImage} tabIndex={-1} aria-label="Choose a photo" />
                {touchCamera && <input ref={cameraInput} className="sr-only" type="file" accept="image/*" capture="environment" onChange={handleImage} tabIndex={-1} aria-hidden="true" />}
                {image && (
                  <>
                    <ColorSampler image={image} onPick={setColor} onError={showError} />
                    <div className="photo-actions">
                      <button type="button" className="remove-photo" onClick={() => fileInput.current?.click()}>Choose another photo</button>
                      <button type="button" className="remove-photo" onClick={removePhoto}>Remove photo</button>
                    </div>
                  </>
                )}
              </div>
            </div>
            {(error || saveError) && <div className="form-error" role="alert">{error || saveError}</div>}
          </div>
          <div className="modal-footer">
            <span><span className="local-lock">◈</span> Saved privately on this device</span>
            <div>
              <button className="cancel-button" type="button" onClick={requestClose} disabled={busy}>Cancel</button>
              <button className="primary-button save-button" type="submit" disabled={busy}>
                {busy ? <LoaderCircle size={16} className="spin" /> : <Check size={16} />} {busy ? "Saving…" : mix ? "Save changes" : "Save mix"}
              </button>
            </div>
          </div>
        </form>
      </Modal>
      {prompt}
    </>
  );
}
