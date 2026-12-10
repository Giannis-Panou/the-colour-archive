/*
 * The form for a paint on My paints: name, brand, range, colour and status.
 * Why it's longer than the others: it fills in the range and colour from the built-in list while you type, but
 * must never overwrite something you chose yourself. Most of the state below keeps track of who set what.
 */

import { Check, ChevronDown, LoaderCircle, Trash2, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { OwnedPaint, PaintInput, PaintStatus } from "../../types";
import { usePaintCatalog } from "../../hooks/usePaintCatalog";
import { CATALOG_CREDIT, type CatalogPaint } from "../../lib/paintCatalog";
import { DEFAULT_BRANDS, STATUS_LABELS } from "../../lib/paints";
import { paintKey } from "../../lib/validation";
import { ConfirmDialog } from "../ConfirmDialog";
import { Modal } from "../Modal";
import { PaintNameField } from "./PaintNameField";
import { useDiscardGuard } from "../../hooks/useDiscardGuard";

/** The brand and range menus' last choice: type one that isn't listed. */
const OTHER_CHOICE = "__other";

/** What the parent passes in. */
interface PaintFormProps {
  /** The paint to edit, or null to add one. `initial` pre-fills a new one. */
  paint: OwnedPaint | null;
  initial?: Partial<PaintInput>;
  paints: OwnedPaint[];
  busy: boolean;
  saveError: string;
  onSave: (values: PaintInput) => void;
  /** Deletes a range you added, from every paint of the brand; resolves to how many changed, or null. */
  onDeleteRange?: (brand: string, range: string) => Promise<number | null>;
  onClose: () => void;
}

/** Add or edit a paint. */
export function PaintForm({ paint, initial, paints, busy, saveError, onSave, onDeleteRange, onClose }: PaintFormProps) {
  const [confirmingRange, setConfirmingRange] = useState<string | null>(null);
  const [name, setName] = useState(paint?.name ?? initial?.name ?? "");
  // A new paint starts with no brand chosen, so the whole list of brands is offered.
  const [brand, setBrand] = useState(paint?.brand ?? initial?.brand ?? "");
  const [swatch, setSwatch] = useState(paint?.swatch ?? (initial?.swatch || "#8593aa"));
  const [status, setStatus] = useState<PaintStatus>(paint?.status ?? initial?.status ?? "have");
  const [error, setError] = useState("");
  // The brands to choose from: the usual ones and any already on My paints. Anything else is typed
  // in after choosing Other.
  const brands = [...new Set([...DEFAULT_BRANDS.filter((option) => option !== "Other"), ...paints.map((item) => item.brand.trim()).filter(Boolean)])];
  const [typingBrand, setTypingBrand] = useState(() => Boolean(brand) && !brands.includes(brand));
  const catalog = usePaintCatalog();
  // Where the swatch came from: the built-in list (shown as a note), or picked by hand, which the
  // list never overwrites.
  const [listedPaint, setListedPaint] = useState<CatalogPaint | null>(null);
  const [pickedByHand, setPickedByHand] = useState(false);
  // The range: filled in from the list for a known paint, until one is chosen by hand.
  const [range, setRange] = useState(paint?.range ?? initial?.range ?? "");
  const [rangeChosen, setRangeChosen] = useState(Boolean(paint?.range));
  const [typingRange, setTypingRange] = useState(false);
  const listRanges = catalog?.rangesFor(brand) ?? [];
  // Ranges typed for this brand on your paints (newer than the list), offered again next time.
  const yourRanges = [...new Set(paints
    .filter((item) => item.brand.trim().toLowerCase() === brand.trim().toLowerCase() && item.range?.trim())
    .map((item) => (item.range ?? "").trim()))]
    .filter((option) => !listRanges.includes(option))
    .sort((a, b) => a.localeCompare(b));
  const brandRanges = [...yourRanges, ...listRanges];
  // For the range menu: this paint's own ranges are listed apart from the brand's others.
  const paintRanges = catalog?.rangesOf(brand, name) ?? [];
  const otherRanges = listRanges.filter((option) => !paintRanges.includes(option));
  // A range that isn't in the menu (typed under Other) shows in the text field.
  // Until a range is chosen, a paint the list knows shows the range My paints groups it under, so
  // editing an older paint (saved before ranges) starts on the right one. The list loads after the
  // form opens, so this is worked out on each render rather than set once.
  const shownRange = rangeChosen || typingRange ? range : range || catalog?.find(brand, name)?.range || "";
  const customRange = typingRange || (Boolean(shownRange) && !brandRanges.includes(shownRange));

  /**
   * Uses the list's entry for this brand and name: its colour (unless one was picked by hand) and, if
   * no range was chosen, its range. With a chosen range, that range's version of the paint.
   */
  function applyList(nextBrand: string, nextName: string, nextRange: string, chosen: boolean) {
    const match = chosen && nextRange ? catalog?.find(nextBrand, nextName, nextRange) : catalog?.find(nextBrand, nextName);
    if (match && !chosen) setRange(match.range);
    if (match && !pickedByHand) {
      setSwatch(match.swatch);
      setListedPaint(match);
    } else if (!match) {
      setListedPaint(null);
    }
  }

  /** The name changed: look it up again. */
  function typeName(value: string) {
    setName(value);
    applyList(brand, value, range, rangeChosen);
  }

  /** The brand changed: look it up again, and drop a range that isn't theirs. */
  function typeBrand(value: string) {
    setBrand(value);
    // A range from the previous brand doesn't carry over.
    const keepRange = customRange || !range || (catalog?.rangesFor(value) ?? []).includes(range);
    if (!keepRange) {
      setRange("");
      setRangeChosen(false);
    }
    applyList(value, name, keepRange ? range : "", keepRange && rangeChosen);
  }

  /** A range was picked from the menu, or "Add a new range…". */
  function chooseRange(value: string) {
    setRangeChosen(true);
    if (value === OTHER_CHOICE) {
      setTypingRange(true);
      setRange("");
      return;
    }
    setTypingRange(false);
    setRange(value);
    applyList(brand, name, value, true);
  }

  /** A brand was picked from the menu, or "Other…" to type one. */
  function chooseBrand(value: string) {
    if (value === OTHER_CHOICE) {
      setTypingBrand(true);
      typeBrand("");
    } else {
      setTypingBrand(false);
      typeBrand(value);
    }
  }

  /** A suggestion was picked: fill in everything the list knows about it. */
  function pickFromList(paint: CatalogPaint) {
    setName(paint.name);
    setBrand(paint.brand);
    setTypingBrand(!brands.includes(paint.brand));
    setRange(paint.range);
    setRangeChosen(false);
    setTypingRange(false);
    setSwatch(paint.swatch);
    setListedPaint(paint);
    setPickedByHand(false);
  }

  /** Checks for a name and for a paint that's already listed, then saves. */
  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!name.trim()) return setError("Give the paint a name.");
    const key = paintKey(brand, name);
    if (paints.some((item) => item.id !== paint?.id && paintKey(item.brand, item.name) === key)) {
      return setError("That paint is already on your list.");
    }
    onSave({ name: name.trim(), brand: brand.trim(), range: shownRange.trim(), swatch, status });
  }

  // Closing with unsaved changes (Escape, outside click, X or Cancel) asks first.
  const { requestClose, markUnchanged, prompt } = useDiscardGuard({ name, brand, swatch, status, range }, onClose);

  return (
    <>
      <Modal onClose={requestClose} labelledBy="paint-form-title" className="collection-modal paint-modal">
        <div className="modal-header">
          <div><h2 id="paint-form-title">{paint ? "Edit paint" : "Add a paint"}<span>.</span></h2></div>
          <button className="modal-close" onClick={requestClose} aria-label="Close paint form"><X size={19} /></button>
        </div>
        <form onSubmit={submit}>
          <div className="collection-form-content">
            <label className="field-label">Paint name
              <PaintNameField
                label="Paint name"
                value={name}
                brand={brand}
                catalog={catalog}
                onType={typeName}
                onPick={pickFromList}
                placeholder="Start typing, e.g. Abaddon Black"
                autoFocus
              />
            </label>
            <label className="field-label">Brand
              <span className="select-control brand-select">
                <select value={typingBrand ? OTHER_CHOICE : brand} onChange={(event) => chooseBrand(event.target.value)} aria-label="Brand">
                  <option value="">Choose a brand</option>
                  {brands.map((option) => <option key={option} value={option}>{option}</option>)}
                  <option value={OTHER_CHOICE}>Other…</option>
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </span>
            </label>
            {typingBrand && (
              <label className="field-label">Brand name
                <input className="text-input" value={brand} onChange={(event) => typeBrand(event.target.value)} placeholder="e.g. Two Thin Coats" maxLength={40} autoComplete="off" autoFocus />
              </label>
            )}
            <label className="field-label"><span className="field-label-text">Range <span className="optional-label">OPTIONAL</span></span>
              <span className="select-control brand-select">
                <select value={customRange ? OTHER_CHOICE : shownRange} onChange={(event) => chooseRange(event.target.value)} aria-label="Range">
                  <option value="">Not sure</option>
                  {paintRanges.length > 0 && (
                    <optgroup label={paintRanges.length > 1 ? `${name.trim()} comes in` : `${name.trim()} is in`}>
                      {paintRanges.map((option) => <option key={option} value={option}>{option}</option>)}
                    </optgroup>
                  )}
                  {yourRanges.length > 0 && (
                    <optgroup label="Your ranges">
                      {yourRanges.map((option) => <option key={option} value={option}>{option}</option>)}
                    </optgroup>
                  )}
                  {otherRanges.length > 0 && (
                    <optgroup label={paintRanges.length ? `Other ${brand.trim()} ranges` : `${brand.trim()} ranges`}>
                      {otherRanges.map((option) => <option key={option} value={option}>{option}</option>)}
                    </optgroup>
                  )}
                  <option value={OTHER_CHOICE}>Add a new range…</option>
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </span>
            </label>
            {onDeleteRange && yourRanges.includes(shownRange) && !typingRange && (
              <button type="button" className="text-button delete-range" onClick={() => setConfirmingRange(shownRange)}>
                <Trash2 size={13} /> Delete this range
              </button>
            )}
            {customRange && (
              <label className="field-label">Range name
                <input className="text-input" value={range} onChange={(event) => { setRange(event.target.value); setRangeChosen(true); }} placeholder="e.g. John Blanche Masterclass" maxLength={60} autoComplete="off" />
              </label>
            )}
            <div className="field-label color-field-label">Swatch
              <div className="color-input-wrap">
                <input
                  type="color"
                  value={swatch}
                  onChange={(event) => { setSwatch(event.target.value); setPickedByHand(true); setListedPaint(null); }}
                  aria-label="Paint swatch colour"
                />
                <span>{swatch.toUpperCase()}</span>
                <span className="color-field-hint">{listedPaint ? "From the paint list" : "Roughly how it looks in the pot"}</span>
              </div>
              {listedPaint && (
                <span className="swatch-source" role="status">
                  Approximate colour for {listedPaint.name}{listedPaint.range ? ` (${listedPaint.range})` : ""}. Change it if your pot looks different.
                </span>
              )}
            </div>
            <fieldset className="status-picker">
              <legend>Status</legend>
              {(Object.keys(STATUS_LABELS) as PaintStatus[]).map((option) => (
                <label key={option} className={status === option ? "selected" : ""}>
                  <input type="radio" name="paint-status" value={option} checked={status === option} onChange={() => setStatus(option)} />
                  {STATUS_LABELS[option]}
                </label>
              ))}
            </fieldset>
            {(error || saveError) && <div className="form-error" role="alert">{error || saveError}</div>}
          </div>
          <div className="modal-footer">
            <span className="catalog-credit">{CATALOG_CREDIT}</span>
            <div>
              <button className="cancel-button" type="button" onClick={requestClose} disabled={busy}>Cancel</button>
              <button className="primary-button save-button" type="submit" disabled={busy}>
                {busy ? <LoaderCircle size={16} className="spin" /> : <Check size={16} />} {busy ? "Saving…" : paint ? "Save paint" : "Add paint"}
              </button>
            </div>
          </div>
        </form>
        {confirmingRange && onDeleteRange && (
          <ConfirmDialog
            id="delete-range"
            icon={<Trash2 size={18} />}
            title="Delete this range?"
            description={(() => {
              const count = paints.filter((item) => item.brand.trim().toLowerCase() === brand.trim().toLowerCase() && (item.range ?? "").trim() === confirmingRange).length;
              return <><strong>{confirmingRange}</strong> will be taken off {count === 1 ? "the 1 paint that uses it" : `the ${count} paints that use it`}. The paints stay on My paints.</>;
            })()}
            onClose={() => setConfirmingRange(null)}
            actions={(
              <>
                <button autoFocus onClick={() => setConfirmingRange(null)} disabled={busy}>Cancel</button>
                <button
                  className="confirm-delete"
                  disabled={busy}
                  onClick={async () => {
                    if ((await onDeleteRange(brand, confirmingRange)) === null) return;
                    setConfirmingRange(null);
                    setRange("");
                    setRangeChosen(false);
                    // The range is already deleted from the saved paint, so that isn't an unsaved change.
                    if (paint?.range?.trim() === confirmingRange) markUnchanged({ name, brand, swatch, status, range: "" });
                  }}
                >
                  {busy ? "Deleting…" : "Delete range"}
                </button>
              </>
            )}
          />
        )}
      </Modal>
      {prompt}
    </>
  );
}
