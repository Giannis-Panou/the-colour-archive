import { ArrowLeft, Check, ChevronDown, ClipboardCopy, ListChecks, LoaderCircle, PaintBucket, Pencil, Plus, Search, ShoppingCart, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, NavLink, useSearchParams } from "react-router";
import type { OwnedPaint, PaintInput, PaintStatus } from "../types";
import type { ArchiveApi } from "../hooks/useArchive";
import { usePaintCatalog } from "../hooks/usePaintCatalog";
import { isString, oneOf, oneOfOrNull, usePageState } from "../hooks/usePageState";
import { useSelection } from "../hooks/useSelection";
import { paintsInUse, PaintShelf, shoppingList, shoppingListText, STATUS_LABELS, type PaintRef, type PaintUse } from "../lib/paints";
import { markPaintUsed, paintLastUsed, useRecentUse } from "../lib/recent";
import { plural } from "../lib/validation";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageBanners, PageHeading } from "../components/PageHeading";
import { BrandLogo } from "../components/paints/BrandLogo";
import { PaintForm } from "../components/paints/PaintForm";
import { SelectionBar } from "../components/SelectionBar";

interface PaintsPageProps {
  tab: "shelf" | "shopping";
  archive: ArchiveApi;
  errors: string[];
  notice: string;
  showNotice: (message: string, duration?: number) => void;
  /** Opens a paint's profile. */
  onViewPaint: (paint: PaintRef) => void;
}

/** The group for paints the built-in list doesn't know, on a brand's page. */
const OTHER_RANGE = "Other paints";

type Dialog = null | { type: "form"; paint: OwnedPaint | null; initial?: Partial<PaintInput> } | { type: "deleteMany" } | { type: "deleteRange"; range: string };

const PAINT_SORTS = ["name", "recent"] as const;
type PaintSort = (typeof PAINT_SORTS)[number];
const STATUSES = Object.keys(STATUS_LABELS) as PaintStatus[];

const usageText = (use: PaintUse | undefined) => {
  if (!use) return "Not used yet";
  const parts = [use.mixIds.length && plural(use.mixIds.length, "mix", "mixes"), use.recipeIds.length && plural(use.recipeIds.length, "recipe")].filter(Boolean);
  return parts.length ? `Used in ${parts.join(" and ")}` : "Not used yet";
};

/** My paints (what's on the shelf) and the shopping list worked out from it. */
export function PaintsPage({ tab, archive, errors, notice, showNotice, onViewPaint }: PaintsPageProps) {
  /** A click anywhere on a row opens the paint, except on the row's own controls. */
  const openRow = (paint: PaintRef) => (event: { target: EventTarget }) => {
    if (!(event.target as HTMLElement).closest("input, select, label, button, a")) onViewPaint(paint);
  };
  /** The paint's name as a button, so the profile opens from the keyboard too. */
  const nameButton = (paint: PaintRef) => (
    <button className="paint-open" onClick={() => onViewPaint(paint)} aria-label={`View paint ${paint.name}`}>{paint.name}</button>
  );
  const [dialog, setDialog] = useState<Dialog>(null);
  // The brand being looked at (?brand=Citadel), so Back returns to the brand cards.
  const [searchParams, setSearchParams] = useSearchParams();
  const brandParam = tab === "shelf" ? searchParams.get("brand") : null;
  // The search and status filter are remembered for this visit, per brand; the sort is a lasting preference.
  const view = `paints:${brandParam ?? "all"}`;
  const [query, setQuery] = usePageState(`${view}:query`, "", isString);
  const [statusFilter, setStatusFilter] = usePageState<PaintStatus | null>(`${view}:status`, null, oneOfOrNull(STATUSES));
  const [sort, setSort] = usePageState<PaintSort>("paints:sort", "name", oneOf(PAINT_SORTS), "local");
  const recent = useRecentUse();
  const { paints, mixes, recipes, busy } = archive;

  const uses = useMemo(() => paintsInUse(mixes, recipes), [mixes, recipes]);
  const catalog = usePaintCatalog();
  /**
   * The colour to show and save for a paint that isn't on My paints yet: the built-in list's, when it
   * knows the paint (a recipe step has no brand, so any single match counts), else whatever the mix had.
   */
  const swatchOf = (use: PaintUse) => {
    const listed = catalog?.find(use.brand, use.name) ?? (use.brand ? undefined : catalog?.findByName(use.name).at(0));
    return listed?.swatch ?? use.swatch;
  };
  const shelf = useMemo(() => new PaintShelf(paints), [paints]);
  const shopping = useMemo(() => shoppingList(paints, uses), [paints, uses]);
  const unlisted = useMemo(() => uses.filter((use) => !shelf.find(use.brand, use.name) && (!brandParam || use.brand === brandParam)), [uses, shelf, brandParam]);
  const usageOf = (paint: OwnedPaint) => uses.find((use) => shelf.find(use.brand, use.name)?.id === paint.id);

  const grouped = useMemo(() => {
    const search = query.trim().toLowerCase();
    const groups = new Map<string, OwnedPaint[]>();
    const order = sort === "recent"
      ? (a: OwnedPaint, b: OwnedPaint) => paintLastUsed(b, recent) - paintLastUsed(a, recent) || a.name.localeCompare(b.name)
      : (a: OwnedPaint, b: OwnedPaint) => a.name.localeCompare(b.name);
    for (const paint of [...paints].sort(order)) {
      if (statusFilter && paint.status !== statusFilter) continue;
      if (search && !`${paint.name} ${paint.brand}`.toLowerCase().includes(search)) continue;
      const brand = paint.brand || "No brand";
      if (brandParam && brand !== brandParam) continue;
      // On a brand's page, paints are grouped by their range (from the built-in list); elsewhere by brand.
      const group = brandParam ? paint.range || catalog?.find(paint.brand, paint.name)?.range || OTHER_RANGE : brand;
      groups.set(group, [...(groups.get(group) || []), paint]);
    }
    // Alphabetical, with paints the list doesn't know last.
    return [...groups].sort((a, b) => Number(a[0] === OTHER_RANGE) - Number(b[0] === OTHER_RANGE) || a[0].localeCompare(b[0]));
  }, [paints, query, statusFilter, brandParam, catalog, sort, recent]);

  // Each brand as a card: its paints and how many are running low or on the wishlist.
  const brandCards = useMemo(() => {
    const groups = new Map<string, OwnedPaint[]>();
    for (const paint of [...paints].sort((a, b) => a.name.localeCompare(b.name))) groups.set(paint.brand || "No brand", [...(groups.get(paint.brand || "No brand") || []), paint]);
    return [...groups].sort((a, b) => a[0].localeCompare(b[0])).map(([brand, list]) => ({
      brand,
      paints: list,
      low: list.filter((paint) => paint.status === "low").length,
      want: list.filter((paint) => paint.status === "want").length,
    }));
  }, [paints]);
  // With no brand chosen and nothing searched or filtered, My paints shows the brand cards;
  // a search or a status filter looks across every brand at once.
  const showBrandCards = tab === "shelf" && !brandParam && !query.trim() && !statusFilter;
  const brandPaints = brandParam ? paints.filter((paint) => (paint.brand || "No brand") === brandParam) : paints;

  // Select mode covers the paints on screen; one hidden by the search or a filter is never removed unseen.
  const visiblePaints = useMemo(() => (showBrandCards ? [] : grouped.flatMap(([, list]) => list)), [grouped, showBrandCards]);
  const visibleIds = useMemo(() => visiblePaints.map((paint) => paint.id), [visiblePaints]);
  const selection = useSelection(tab === "shelf" ? visibleIds : []);
  const selectedPaints = visiblePaints.filter((paint) => selection.selected.includes(paint.id));

  async function removeSelected() {
    if (await archive.deletePaints(selectedPaints.map((paint) => paint.id))) {
      showNotice(`${plural(selectedPaints.length, "paint")} removed from My paints.`);
      setDialog(null);
      selection.stop();
    }
  }

  function openForm(paint: OwnedPaint | null, initial?: Partial<PaintInput>) {
    archive.setError("");
    setDialog({ type: "form", paint, initial });
  }

  async function save(values: PaintInput) {
    if (dialog?.type !== "form") return;
    const saved = await archive.savePaint(values, dialog.paint);
    if (saved) {
      markPaintUsed(saved);
      setDialog(null);
      showNotice(dialog.paint ? "Paint updated." : `${values.name} added to My paints.`);
    }
  }

  async function setStatus(paint: OwnedPaint, status: PaintStatus) {
    markPaintUsed(paint);
    if (await archive.savePaint({ ...paint, status }, paint)) showNotice(`${paint.name}: ${STATUS_LABELS[status].toLowerCase()}.`);
  }

  async function addFromUse(use: PaintUse, status: PaintStatus) {
    const saved = await archive.savePaint({ name: use.name, brand: use.brand, range: catalog?.find(use.brand, use.name)?.range ?? "", swatch: swatchOf(use) || "#8593aa", status }, null);
    if (saved) showNotice(status === "want" ? `${use.name} added to your wishlist.` : `${use.name} added to My paints.`);
  }

  async function addAllUnlisted() {
    let added = 0;
    for (const use of unlisted) {
      if (!await archive.savePaint({ name: use.name, brand: use.brand, range: catalog?.find(use.brand, use.name)?.range ?? "", swatch: swatchOf(use) || "#8593aa", status: "have" }, null)) break;
      added += 1;
    }
    if (added) showNotice(`${plural(added, "paint")} added to My paints.`);
  }

  /** Deletes a range you added for this brand: its paints go back to no range. */
  async function deleteRange(brand: string, range: string) {
    const changed = await archive.deleteRange(brand, range);
    if (changed !== null) showNotice(`Range “${range}” deleted. ${plural(changed, "paint")} moved out of it.`);
    return changed;
  }

  /** A range you typed yourself (not from the built-in list), which can be deleted. */
  const isYourRange = (range: string) => Boolean(brandParam) && range !== OTHER_RANGE
    && !(catalog?.rangesFor(brandParam ?? "") ?? []).includes(range)
    && brandPaints.some((paint) => (paint.range ?? "").trim() === range);

  function remove(paint: OwnedPaint) {
    archive.deleteWithUndo({ message: `${paint.name} removed from My paints.`, hidden: { paints: [paint.id] }, commit: () => archive.deletePaint(paint.id) });
  }

  async function copyList() {
    try {
      await navigator.clipboard.writeText(shoppingListText(shopping));
      showNotice("Shopping list copied. Paste it into a note or a message.", 4000);
    } catch {
      archive.setError("The list couldn't be copied. Your browser may have blocked the clipboard.");
    }
  }

  return (
    <>
      <PageHeading
        eyebrow={brandParam ? "MY PAINTS" : "YOUR PAINT SHELF"}
        title={brandParam ?? (tab === "shelf" ? "My paints" : "Shopping list")}
        subtitle={brandParam
          ? `${plural(brandPaints.length, "paint")} from ${brandParam} on your list.`
          : tab === "shelf"
          ? "The paints you own. Mixes and recipes mark anything you don't have."
          : "Paints running low, on your wishlist, or used in your mixes but missing from your shelf."}
        action={tab === "shelf"
          // On a brand's page, a new paint starts with that brand chosen (it can still be changed).
          ? <button className="primary-button" onClick={() => openForm(null, brandParam && brandParam !== "No brand" ? { brand: brandParam } : undefined)} disabled={archive.loading}><Plus size={18} strokeWidth={2.4} /> Add paint</button>
          : shopping.length > 0 && <button className="primary-button" onClick={copyList}><ClipboardCopy size={17} /> Copy list</button>}
      />

      <nav className="page-tabs" aria-label="Paints">
        <NavLink to="/paints" end className={({ isActive }) => `page-tab ${isActive ? "active" : ""}`}><PaintBucket size={15} /> My paints <span className="filter-count">{paints.filter((paint) => paint.status !== "want").length}</span></NavLink>
        <NavLink to="/paints/shopping" className={({ isActive }) => `page-tab ${isActive ? "active" : ""}`}><ShoppingCart size={15} /> Shopping list <span className="filter-count">{shopping.length}</span></NavLink>
      </nav>

      <PageBanners errors={errors} notice={notice} />

      {archive.loading ? (
        <div className="archive-loading" role="status"><LoaderCircle size={22} className="spin" /><span>Loading your paints…</span></div>
      ) : tab === "shelf" ? (
        <>
          <section className="collection-section">
            {brandParam && <Link className="back-link" to="/paints"><ArrowLeft size={15} /> All brands</Link>}
            {paints.length > 0 && (
              <div className="archive-filters">
                <div className="filter-row">
                  <label className="search-box">
                    <Search size={16} />
                    <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={brandParam ? `Search ${brandParam}...` : "Search all paints..."} aria-label="Search paints" />
                    {query && <button className="clear-search" onClick={() => setQuery("")} aria-label="Clear search"><X size={14} /></button>}
                  </label>
                  {!showBrandCards && (
                    <label className="select-control">
                      <span className="sr-only">Sort paints</span>
                      <select value={sort} onChange={(event) => setSort(event.target.value as PaintSort)}>
                        <option value="name">Name A–Z</option>
                        <option value="recent">Recently used</option>
                      </select>
                      <ChevronDown size={14} aria-hidden="true" />
                    </label>
                  )}
                  {visiblePaints.length > 0 && !selection.active && <button className="sort-button" onClick={selection.start}><ListChecks size={15} /> Select</button>}
                </div>
                <div className="family-chips" role="group" aria-label="Filter by status">
                  <button className={`family-chip ${statusFilter ? "" : "on"}`} aria-pressed={!statusFilter} onClick={() => setStatusFilter(null)}>All</button>
                  {STATUSES.map((status) => (
                    <button key={status} className={`family-chip ${statusFilter === status ? "on" : ""}`} aria-pressed={statusFilter === status} onClick={() => setStatusFilter((current) => (current === status ? null : status))}>
                      <i className={`status-dot-${status}`} aria-hidden="true" />{STATUS_LABELS[status]} <span className="filter-count">{brandPaints.filter((paint) => paint.status === status).length}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {showBrandCards && brandCards.length > 0 ? (
              <div className="project-grid brand-grid">
                {brandCards.map(({ brand, paints: list, low, want }) => (
                  <Link className="project-card brand-card" to={`/paints?brand=${encodeURIComponent(brand)}`} key={brand} aria-label={`${brand}: ${plural(list.length, "paint")}`}>
                    <span className="project-cover brand-cover">
                      <BrandLogo brand={brand} size="cover" />
                    </span>
                    <span className="project-card-body brand-card-body">
                      <span className="brand-card-copy">
                        <strong>{brand}</strong>
                        <small>{[plural(list.length, "paint"), low && `${low} running low`, want && `${want} on the wishlist`].filter(Boolean).join(" · ")}</small>
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            ) : grouped.length > 0 ? (
              <div className="paint-groups">
                {grouped.map(([brand, list]) => (
                  <section className="paint-group" key={brand} aria-label={brand}>
                    <h3>
                      {!brandParam && <BrandLogo brand={brand} />} {brand} <span className="mix-total">{list.length}</span>
                      {isYourRange(brand) && !selection.active && (
                        <button className="sort-button group-delete" onClick={() => setDialog({ type: "deleteRange", range: brand })} aria-label={`Delete range ${brand}`}>
                          <Trash2 size={14} /> Delete range
                        </button>
                      )}
                    </h3>
                    <ul className="paint-rows">
                      {list.map((paint) => (
                        <li
                          className={`paint-row status-${paint.status} ${selection.active ? "selecting" : ""} ${selection.isSelected(paint.id) ? "selected" : ""}`}
                          key={paint.id}
                          // In select mode the whole row picks the paint, except its own controls.
                          onClick={selection.active
                            ? (event) => { if (!(event.target as HTMLElement).closest("input, select, label, button")) selection.toggle(paint.id); }
                            : openRow(paint)}
                        >
                          {selection.active && (
                            <label className="row-select">
                              <input type="checkbox" checked={selection.isSelected(paint.id)} onChange={() => selection.toggle(paint.id)} aria-label={`Select ${paint.name}`} />
                            </label>
                          )}
                          <span className="paint-swatch" style={{ backgroundColor: paint.swatch }} aria-hidden="true" />
                          <span className="paint-row-copy"><strong>{selection.active ? paint.name : nameButton(paint)}</strong><small>{usageText(usageOf(paint))}</small></span>
                          {!selection.active && <label className="select-control status-select">
                            <span className="sr-only">Status of {paint.name}</span>
                            <select value={paint.status} onChange={(event) => setStatus(paint, event.target.value as PaintStatus)} disabled={busy}>
                              {(Object.keys(STATUS_LABELS) as PaintStatus[]).map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}
                            </select>
                            <ChevronDown size={14} aria-hidden="true" />
                          </label>}
                          {selection.active
                            ? <span className="row-status">{STATUS_LABELS[paint.status]}</span>
                            : (
                              <span className="paint-row-actions">
                                <button className="edit-button" onClick={() => openForm(paint)} aria-label={`Edit ${paint.name}`} title={`Edit ${paint.name}`}><Pencil size={14} /></button>
                                <button className="delete-button" onClick={() => remove(paint)} aria-label={`Remove ${paint.name}`} title={`Remove ${paint.name}`}><Trash2 size={14} /></button>
                              </span>
                            )}
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            ) : paints.length > 0 ? (
              <div className="empty-search">
                <Search size={22} />
                <h3>No paints found</h3>
                <p>Try a different name or brand.</p>
                <button className="text-button" onClick={() => { setQuery(""); setStatusFilter(null); if (brandParam) setSearchParams({}); }}>Clear filters</button>
              </div>
            ) : (
              <div className="empty-search page-empty">
                <PaintBucket size={23} />
                <h3>Put your shelf on the list</h3>
                <p>Add the paints you own. Then your mixes and recipes can show what you’re missing, and the shopping list fills itself in.</p>
                <button className="primary-button" onClick={() => openForm(null)}><Plus size={16} /> Add paint</button>
              </div>
            )}
          </section>

          {unlisted.length > 0 && (
            <section className="collection-section unlisted-section">
              <div className="section-title-row">
                <div>
                  <h2>In your mixes, not on your list <span className="mix-total">{unlisted.length}</span></h2>
                  <p>Add the ones you own, or put them on your wishlist.</p>
                </div>
                <div className="collection-controls">
                  <button className="sort-button" onClick={addAllUnlisted} disabled={busy}><Check size={15} /> I own all of these</button>
                </div>
              </div>
              <ul className="paint-rows unlisted">
                {unlisted.map((use) => (
                  <li className="paint-row" key={use.key} onClick={openRow(use)}>
                    <span className={`paint-swatch ${swatchOf(use) ? "" : "unknown"}`} style={swatchOf(use) ? { backgroundColor: swatchOf(use) } : undefined} aria-hidden="true" />
                    <span className="paint-row-copy"><strong>{nameButton(use)}</strong><small>{[use.brand, usageText(use)].filter(Boolean).join(" · ")}</small></span>
                    <span className="paint-row-actions wide">
                      <button className="sort-button" onClick={() => addFromUse(use, "have")} disabled={busy} aria-label={`I own ${use.name}`}><Check size={14} /> I own it</button>
                      <button className="sort-button" onClick={() => addFromUse(use, "want")} disabled={busy} aria-label={`Add ${use.name} to wishlist`}><ShoppingCart size={14} /> Wishlist</button>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      ) : (
        <section className="collection-section">
          {shopping.length > 0 ? (
            <ul className="paint-rows shopping-rows">
              {shopping.map((item) => {
                const name = item.kind === "missing" ? item.use.name : item.paint.name;
                const brand = item.kind === "missing" ? item.use.brand : item.paint.brand;
                const swatch = item.kind === "missing" ? swatchOf(item.use) : item.paint.swatch;
                const reason = item.kind === "low" ? "Running low" : item.kind === "want" ? "Wishlist" : "Not on your shelf";
                return (
                  <li className={`paint-row shopping-${item.kind}`} key={item.kind === "missing" ? item.use.key : item.paint.id} onClick={openRow({ brand, name })}>
                    <span className={`paint-swatch ${swatch ? "" : "unknown"}`} style={swatch ? { backgroundColor: swatch } : undefined} aria-hidden="true" />
                    <span className="paint-row-copy">
                      <strong>{nameButton({ brand, name })}</strong>
                      <small>{[brand, item.use ? usageText(item.use) : ""].filter(Boolean).join(" · ")}</small>
                    </span>
                    <span className={`shopping-reason reason-${item.kind}`}>{reason}</span>
                    <span className="paint-row-actions wide">
                      <button
                        className="sort-button"
                        disabled={busy}
                        aria-label={`Bought ${name}`}
                        onClick={() => (item.kind === "missing" ? addFromUse(item.use, "have") : setStatus(item.paint, "have"))}
                      >
                        <Check size={14} /> Bought
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="empty-search page-empty">
              <ShoppingCart size={23} />
              <h3>Nothing to buy</h3>
              <p>Mark a paint as running low or put one on your wishlist, and it shows up here. Once My paints has your shelf on it, paints your mixes need that you don’t own appear here too.</p>
            </div>
          )}
        </section>
      )}

      {dialog?.type === "form" && (
        <PaintForm
          paint={dialog.paint}
          initial={dialog.initial}
          paints={paints}
          busy={busy}
          saveError={archive.kind === "cloud" ? archive.error : ""}
          onSave={save}
          onDeleteRange={deleteRange}
          onClose={() => { if (!busy) setDialog(null); }}
        />
      )}
      {tab === "shelf" && selection.active && (
        <SelectionBar
          count={selectedPaints.length}
          noun={["paint", "paints"]}
          total={visiblePaints.length}
          busy={busy}
          onSelectAll={() => selection.selectAll(visibleIds)}
          onClearAll={() => selection.selectAll([])}
          onDelete={() => setDialog({ type: "deleteMany" })}
          onCancel={selection.stop}
        />
      )}
      {dialog?.type === "deleteRange" && brandParam && (
        <ConfirmDialog
          id="delete-range"
          icon={<Trash2 size={18} />}
          title="Delete this range?"
          description={(() => {
            const count = brandPaints.filter((paint) => (paint.range ?? "").trim() === dialog.range).length;
            return <><strong>{dialog.range}</strong> will be taken off {count === 1 ? "the 1 paint that uses it" : `the ${count} paints that use it`}. The paints stay on My paints, grouped by the paint list's best guess.</>;
          })()}
          onClose={() => setDialog(null)}
          actions={(
            <>
              <button autoFocus onClick={() => setDialog(null)} disabled={busy}>Cancel</button>
              <button className="confirm-delete" onClick={async () => { if ((await deleteRange(brandParam, dialog.range)) !== null) setDialog(null); }} disabled={busy}>
                {busy ? "Deleting…" : "Delete range"}
              </button>
            </>
          )}
        />
      )}
      {dialog?.type === "deleteMany" && (
        <ConfirmDialog
          id="delete-paints"
          icon={<Trash2 size={18} />}
          title={`Remove ${plural(selectedPaints.length, "paint")}?`}
          description={(
            <>
              {selectedPaints.length <= 3
                ? <strong>{selectedPaints.map((paint) => paint.name).join(", ")}</strong>
                : <><strong>{selectedPaints.slice(0, 3).map((paint) => paint.name).join(", ")}</strong> and {plural(selectedPaints.length - 3, "other")}</>}
              {" "}will be taken off My paints. Mixes that use them keep them.
            </>
          )}
          onClose={() => setDialog(null)}
          actions={(
            <>
              <button autoFocus onClick={() => setDialog(null)} disabled={busy}>Cancel</button>
              <button className="confirm-delete" onClick={removeSelected} disabled={busy}>{busy ? "Removing…" : `Remove ${plural(selectedPaints.length, "paint")}`}</button>
            </>
          )}
        />
      )}
    </>
  );
}
