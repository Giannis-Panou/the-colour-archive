/*
 * The home page (/): a welcome for an empty archive, otherwise a dashboard.
 * Why: an empty dashboard tells a newcomer nothing, so they get three ways to start instead. Everyone else gets
 * back to what they were doing.
 */

import { ArrowRight, BookOpen, Camera, Folder, Hammer, LoaderCircle, PaintBucket, Palette, Plus, ShoppingCart, Sparkles, Upload } from "lucide-react";
import { useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { Link } from "react-router";
import type { Collection, Mix, Project, Recipe } from "../types";
import type { ArchiveApi } from "../hooks/useArchive";
import { isArchiveEmpty } from "../lib/archive";
import { paintsInUse, shoppingList, type PaintShelf } from "../lib/paints";
import { mixLastUsed, projectLastUsed, recipeLastUsed, useRecentUse, type RecentUse } from "../lib/recent";
import { recipePath } from "../lib/paths";
import { projectCover } from "../lib/projects";
import { PageBanners, PageHeading } from "../components/PageHeading";

const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short" });
/** "1 mix" or "3 mixes". */
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** What the parent passes in. */
interface HomePageProps {
  archive: ArchiveApi;
  shelf: PaintShelf;
  errors: string[];
  notice: string;
  onViewMix: (mix: Mix) => void;
  onNewMix: () => void;
  onImportFile: (file: File) => void;
  /** Loads sample-archive.json into the (empty) archive. Resolves when it's done or has failed. */
  onLoadSample: () => Promise<void>;
}

/** Something used lately, and when (`at`). */
type Recent =
  | { kind: "project"; item: Project; at: number }
  | { kind: "recipe"; item: Recipe; at: number }
  | { kind: "mix"; item: Mix; at: number };

/** The front door: a tile for each part of the archive, and where you left off. */
export function HomePage({ archive, shelf, errors, notice, onViewMix, onNewMix, onImportFile, onLoadSample }: HomePageProps) {
  const recent = useRecentUse();

  if (archive.loading) {
    return <div className="archive-loading" role="status"><LoaderCircle size={22} className="spin" /><span>Loading your archive…</span></div>;
  }
  if (archive.loadFailed) {
    return (
      <>
        <PageHeading title="My archive" />
        <PageBanners errors={errors} notice={notice} />
        <div className="empty-search">
          <h3>Your archive didn’t load</h3>
          <p>Check your internet connection, then try again.</p>
          <button className="sort-button" onClick={archive.reload}>Try again</button>
        </div>
      </>
    );
  }
  if (isArchiveEmpty(archive.archive)) {
    return <Welcome errors={errors} notice={notice} onNewMix={onNewMix} onImportFile={onImportFile} onLoadSample={onLoadSample} />;
  }
  return <Dashboard archive={archive} shelf={shelf} recent={recent} errors={errors} notice={notice} onViewMix={onViewMix} onNewMix={onNewMix} />;
}

// ---------- First visit ----------

/** Shown while the archive is empty: start a mix, load the sample, or import a backup. */
function Welcome({ errors, notice, onNewMix, onImportFile, onLoadSample }: Pick<HomePageProps, "errors" | "notice" | "onNewMix" | "onImportFile" | "onLoadSample">) {
  const [loadingSample, setLoadingSample] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  /** Loads the sample, with the button disabled until it's done. */
  async function loadSample() {
    setLoadingSample(true);
    try { await onLoadSample(); } finally { setLoadingSample(false); }
  }

  /** Passes on a chosen backup file. */
  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) onImportFile(file);
  }

  return (
    <div className="home-page">
      <PageHeading title="My archive" />
      <PageBanners errors={errors} notice={notice} />
      <div className="welcome-grid">
        <section className="welcome-tile">
          <span className="welcome-icon"><Palette size={20} /></span>
          <h2>Start your first mix</h2>
          <button className="primary-button" onClick={onNewMix}><Plus size={16} /> New colour mix</button>
        </section>
        <section className="welcome-tile featured">
          <span className="welcome-icon"><Sparkles size={20} /></span>
          <h2>Try the sample archive</h2>
          <button className="primary-button" onClick={loadSample} disabled={loadingSample}>
            {loadingSample ? <LoaderCircle size={16} className="spin" /> : <Sparkles size={16} />} {loadingSample ? "Loading the sample…" : "Load the sample"}
          </button>
        </section>
        <section className="welcome-tile">
          <span className="welcome-icon"><Upload size={20} /></span>
          <h2>Import a backup</h2>
          <button className="sort-button" onClick={() => fileInput.current?.click()}><Upload size={15} /> Choose a backup file</button>
          <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={chooseFile} />
        </section>
      </div>
    </div>
  );
}

// ---------- The dashboard ----------

/** What the parent passes in. */
interface DashboardProps {
  archive: ArchiveApi;
  shelf: PaintShelf;
  recent: RecentUse;
  errors: string[];
  notice: string;
  onViewMix: (mix: Mix) => void;
  onNewMix: () => void;
}

/** The tiles. Mixes, recipes and projects are sorted by when you last used them. */
function Dashboard({ archive, shelf, recent, errors, notice, onViewMix, onNewMix }: DashboardProps) {
  const { mixes, collections, recipes, projects, paints } = archive;
  const mixesById = useMemo(() => new Map(mixes.map((mix) => [mix.id, mix])), [mixes]);

  // Projects, recipes and mixes in one list, newest use first. Most tiles below pick from it.
  const byRecent = useMemo(() => {
    const items: Recent[] = [
      ...projects.map((item) => ({ kind: "project" as const, item, at: projectLastUsed(item, recent) })),
      ...recipes.map((item) => ({ kind: "recipe" as const, item, at: recipeLastUsed(item, recent) })),
      ...mixes.map((item) => ({ kind: "mix" as const, item, at: mixLastUsed(item, recent) })),
    ];
    return items.sort((a, b) => b.at - a.at);
  }, [projects, recipes, mixes, recent]);

  // A project or recipe is what you come back to; a mix only when there's nothing bigger yet.
  const current = byRecent.find((entry) => entry.kind !== "mix") ?? byRecent[0];
  const alsoRecent = byRecent.filter((entry) => entry !== current).slice(0, 3);
  const latestMixes = byRecent.filter((entry): entry is Extract<Recent, { kind: "mix" }> => entry.kind === "mix").slice(0, 12).map((entry) => entry.item);
  const recentProjects = byRecent.filter((entry): entry is Extract<Recent, { kind: "project" }> => entry.kind === "project" && entry !== current).slice(0, 3).map((entry) => entry.item);
  const recentRecipes = byRecent.filter((entry): entry is Extract<Recent, { kind: "recipe" }> => entry.kind === "recipe" && entry !== current).slice(0, 3).map((entry) => entry.item);

  /** A recipe's colours in order; null where the colour isn't known. */
  const stepColors = (recipe: Recipe) => recipe.steps.map((step) => (step.mixId ? mixesById.get(step.mixId)?.color : shelf.find("", step.paint)?.swatch) ?? null);
  /** The projects a recipe is part of. */
  const usedIn = (recipe: Recipe) => projects.filter((project) => project.recipeIds.includes(recipe.id));

  return (
    <div className="home-page">
      <PageHeading
        title="My archive"
        action={<button className="primary-button" onClick={onNewMix}><Plus size={16} /> New colour mix</button>}
      />
      <PageBanners errors={errors} notice={notice} />

      <div className={`home-grid ${current ? "" : "no-current"}`}>
        {current && (
          <ContinueTile entry={current} alsoRecent={alsoRecent} stepColors={stepColors} usedIn={usedIn} onViewMix={onViewMix} />
        )}

        <PaintsTile paints={paints} mixes={mixes} recipes={recipes} />

        <Tile className="tile-mixes" icon={<Palette size={16} />} title="Mixes" count={mixes.length} to="/mixes" more="All mixes">
          {latestMixes.length ? (
            <>
              <ul className="mix-mosaic" aria-label="Your latest mixes">
                {latestMixes.map((mix) => (
                  <li key={mix.id}>
                    <button style={{ backgroundColor: mix.color }} onClick={() => onViewMix(mix)} aria-label={`View ${mix.name}`} title={`${mix.name} · ${mix.color.toUpperCase()}`} />
                  </li>
                ))}
              </ul>
              {mixes.some((mix) => mix.favorite) && <p className="tile-note">{plural(mixes.filter((mix) => mix.favorite).length, "favourite", "favourites")}</p>}
            </>
          ) : (
            <TileEmpty text="No mixes yet. Save the first colour you mix and it appears here." action={<button className="text-button" onClick={onNewMix}>New colour mix</button>} />
          )}
        </Tile>

        <Tile className="tile-projects" icon={<Hammer size={16} />} title="Projects" count={projects.length} to="/projects" more="All projects">
          {recentProjects.length ? (
            <ul className="home-projects">
              {recentProjects.map((project) => {
                const cover = projectCover(project);
                return (
                  <li key={project.id}>
                    <Link to={`/projects/${project.id}`} className="home-project">
                      <span className="home-project-cover">{cover?.image ? <img src={cover.image} alt="" /> : <Hammer size={18} />}</span>
                      <span className="home-item-copy"><strong>{project.name}</strong><small>{plural(project.photos.length, "photo", "photos")}</small></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <TileEmpty
              text={projects.length ? "Your only project is the one you’re working on, above." : "Keep a model’s recipes, mixes and progress photos together."}
              action={<Link className="text-button" to="/projects">{projects.length ? "See projects" : "Start a project"}</Link>}
            />
          )}
        </Tile>

        <Tile className="tile-recipes" icon={<BookOpen size={16} />} title="Recipes" count={recipes.length} to="/recipes" more="All recipes">
          {recentRecipes.length ? (
            <ul className="home-recipes">
              {recentRecipes.map((recipe) => (
                <li key={recipe.id}>
                  <Link to={recipePath(recipe.id)} className="home-recipe">
                    <span className="home-item-copy"><strong>{recipe.name}</strong><small>{plural(recipe.steps.length, "step", "steps")}</small></span>
                    <StepStrip colors={stepColors(recipe)} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <TileEmpty
              text={recipes.length ? "Your only recipe is the one you’re working on, above." : "Save a paint scheme step by step, from primer to varnish."}
              action={<Link className="text-button" to="/recipes">{recipes.length ? "See recipes" : "Write a recipe"}</Link>}
            />
          )}
        </Tile>

        <Tile className="tile-collections" icon={<Folder size={16} />} title="Collections" count={collections.length} to="/collections" more="All collections">
          {collections.length ? (
            <ul className="home-collections">
              {collections.slice(0, 4).map((collection) => <CollectionFan key={collection.id} collection={collection} mixesById={mixesById} />)}
            </ul>
          ) : (
            <TileEmpty text="Group mixes by army, project or palette." action={<Link className="text-button" to="/collections">Make a collection</Link>} />
          )}
        </Tile>
      </div>
    </div>
  );
}

// ---------- Tiles ----------

/** The frame every tile shares: icon, title, count, and a link to the full page. */
function Tile({ className, icon, title, count, to, more, children }: { className: string; icon: ReactNode; title: string; count: number; to: string; more: string; children: ReactNode }) {
  return (
    <section className={`home-tile ${className}`} aria-labelledby={`${className}-title`}>
      <header className="home-tile-header">
        <h2 id={`${className}-title`}><span className="home-tile-icon">{icon}</span>{title} <span className="mix-total">{count}</span></h2>
        <Link className="home-tile-more" to={to}>{more} <ArrowRight size={14} /></Link>
      </header>
      {children}
    </section>
  );
}

/** A tile with nothing in it yet: a line of text and what to do about it. */
function TileEmpty({ text, action }: { text: string; action: ReactNode }) {
  return <p className="tile-empty">{text} {action}</p>;
}

/** A recipe as a bar of its step colours, primer to final highlight. */
function StepStrip({ colors }: { colors: (string | null)[] }) {
  return (
    <span className="step-strip" aria-hidden="true">
      {colors.map((color, index) => <span key={index} className={color ? "" : "unknown"} style={color ? { backgroundColor: color } : undefined} />)}
    </span>
  );
}

/** A collection as up to five overlapping swatches. */
function CollectionFan({ collection, mixesById }: { collection: Collection; mixesById: Map<string, Mix> }) {
  const colors = collection.mixIds.flatMap((id) => mixesById.get(id)?.color ?? []);
  return (
    <li>
      <Link to={`/collections/${collection.id}`} className="home-collection">
        <span className="swatch-fan" aria-hidden="true">
          {colors.slice(0, 5).map((color, index) => <span key={index} style={{ backgroundColor: color }} />)}
          {!colors.length && <Folder size={16} />}
        </span>
        <span className="home-item-copy"><strong>{collection.name}</strong><small>{plural(colors.length, "mix", "mixes")}</small></span>
      </Link>
    </li>
  );
}

/** My paints in numbers, and the first few things to buy. */
function PaintsTile({ paints, mixes, recipes }: Pick<ArchiveApi, "paints" | "mixes" | "recipes">) {
  const items = useMemo(() => shoppingList(paints, paintsInUse(mixes, recipes)), [paints, mixes, recipes]);
  const owned = paints.filter((paint) => paint.status !== "want").length;
  const low = items.filter((item) => item.kind === "low").length;
  const want = items.filter((item) => item.kind === "want").length;
  const missing = items.filter((item) => item.kind === "missing").length;
  const toBuy = items.slice(0, 8).map((item) => (item.kind === "missing" ? { key: item.use.key, name: item.use.name, swatch: item.use.swatch } : { key: item.paint.id, name: item.paint.name, swatch: item.paint.swatch }));

  return (
    <Tile className="tile-paints" icon={<PaintBucket size={16} />} title="My paints" count={owned} to="/paints" more="Your shelf">
      {paints.length ? (
        <>
          <p className="paints-figure"><strong>{owned}</strong> on the shelf</p>
          <ul className="paints-breakdown">
            <li><span className="paint-dot low" /> {low} running low</li>
            <li><span className="paint-dot want" /> {want} on the wishlist</li>
            <li><span className="paint-dot missing" /> {missing} used but not owned</li>
          </ul>
          {toBuy.length > 0 && (
            <span className="to-buy" aria-hidden="true">
              {toBuy.map((paint) => <span key={paint.key} title={paint.name} className={paint.swatch ? "" : "unknown"} style={paint.swatch ? { backgroundColor: paint.swatch } : undefined} />)}
            </span>
          )}
          <Link className="sort-button shopping-link" to="/paints/shopping"><ShoppingCart size={15} /> Shopping list <span className="filter-count">{items.length}</span></Link>
        </>
      ) : (
        <TileEmpty text="Add the paints you own, and mixes and recipes will show what you’re missing." action={<Link className="text-button" to="/paints">Add paints</Link>} />
      )}
    </Tile>
  );
}

/** The large tile: the last project or recipe you used. Each kind has its own picture and button. */
function ContinueTile({ entry, alsoRecent, stepColors, usedIn, onViewMix }: {
  entry: Recent;
  alsoRecent: Recent[];
  stepColors: (recipe: Recipe) => (string | null)[];
  usedIn: (recipe: Recipe) => Project[];
  onViewMix: (mix: Mix) => void;
}) {
  let cover: ReactNode;
  let kind: string;
  let meta: string;
  let action: ReactNode;
  if (entry.kind === "project") {
    const project = entry.item;
    const latest = project.photos[project.photos.length - 1];
    kind = "PROJECT";
    const shown = projectCover(project);
    cover = shown?.image ? <img src={shown.image} alt={shown.caption || `Cover photo of ${project.name}`} /> : <Hammer size={34} />;
    meta = [
      plural(project.photos.length, "photo", "photos"),
      plural(project.recipeIds.length, "recipe", "recipes"),
      latest ? `latest: ${latest.caption || "a photo"}, ${dateFormat.format(new Date(latest.addedAt))}` : "",
    ].filter(Boolean).join(" · ");
    action = <Link className="primary-button" to={`/projects/${project.id}`}>Continue project <ArrowRight size={16} /></Link>;
  } else if (entry.kind === "recipe") {
    const recipe = entry.item;
    const projects = usedIn(recipe);
    kind = "RECIPE";
    cover = <StepStrip colors={stepColors(recipe)} />;
    meta = [plural(recipe.steps.length, "step", "steps"), projects.length ? `used in ${projects.map((project) => project.name).join(", ")}` : ""].filter(Boolean).join(" · ");
    action = <Link className="primary-button" to={recipePath(recipe.id)}>Open recipe <ArrowRight size={16} /></Link>;
  } else {
    const mix = entry.item;
    kind = "MIX";
    cover = <span className="continue-swatch" style={{ backgroundColor: mix.color }} />;
    meta = `${mix.color.toUpperCase()} · ${plural(mix.paints.length, "paint", "paints")}`;
    action = <button className="primary-button" onClick={() => onViewMix(mix)}>Open mix <ArrowRight size={16} /></button>;
  }

  return (
    <section className={`home-tile tile-continue continue-${entry.kind}`} aria-labelledby="continue-title">
      <div className="continue-cover">{cover}</div>
      <div className="continue-body">
        <div className="eyebrow"><span className="eyebrow-line" /> PICK UP WHERE YOU LEFT OFF · {kind}</div>
        <h2 id="continue-title">{entry.item.name}</h2>
        <p className="continue-meta">{meta}</p>
        {entry.kind !== "mix" && entry.item.notes && <p className="continue-notes">{entry.item.notes}</p>}
        <div className="continue-actions">{action}</div>
        {alsoRecent.length > 0 && (
          <div className="also-recent">
            <span>Also recent</span>
            <ul>
              {alsoRecent.map((other) => (
                <li key={`${other.kind}-${other.item.id}`}>
                  {other.kind === "mix" ? (
                    <button className="also-chip" onClick={() => onViewMix(other.item)}><span className="also-swatch" style={{ backgroundColor: other.item.color }} />{other.item.name}</button>
                  ) : (
                    <Link className="also-chip" to={other.kind === "project" ? `/projects/${other.item.id}` : recipePath(other.item.id)}>
                      {other.kind === "project" ? <Camera size={13} /> : <BookOpen size={13} />}{other.item.name}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
