import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router";
import type { Archive, Collection, CollectionInput, Mix, MixInput, OwnedPaint, PaintInput, PaintStatus, ShareTarget } from "./types";
import { SetPasswordDialog } from "./components/auth/SetPasswordDialog";
import { SignInDialog } from "./components/auth/SignInDialog";
import { ImportBackupDialog } from "./components/backup/ImportBackupDialog";
import { MoveArchiveDialog } from "./components/backup/MoveArchiveDialog";
import { CollectionForm } from "./components/collections/CollectionForm";
import { Sidebar } from "./components/layout/Sidebar";
import { Topbar } from "./components/layout/Topbar";
import { MatchDialog } from "./components/mixes/MatchDialog";
import { MixDetail } from "./components/mixes/MixDetail";
import { MixForm } from "./components/mixes/MixForm";
import { PaintDetail } from "./components/paints/PaintDetail";
import { PaintForm } from "./components/paints/PaintForm";
import { SearchDialog } from "./components/SearchDialog";
import { ShareDialog } from "./components/sharing/ShareDialog";
import { SharedPage } from "./components/sharing/SharedPage";
import { UndoToast } from "./components/UndoToast";
import { useArchive } from "./hooks/useArchive";
import { useAuth } from "./hooks/useAuth";
import { useBackups } from "./hooks/useBackups";
import { useMoveOffer } from "./hooks/useMoveOffer";
import { useNotice } from "./hooks/useNotice";
import { usePageTransition } from "./hooks/usePageTransition";
import { useScrollMemory } from "./hooks/useScrollMemory";
import { useSearchShortcut } from "./hooks/useSearchShortcut";
import { useSectionTitle } from "./hooks/useSectionTitle";
import { useSharedLink } from "./hooks/useSharedLink";
import { useSharing } from "./hooks/useSharing";
import { useTheme } from "./hooks/useTheme";
import { isArchiveEmpty } from "./lib/archive";
import { imageToDataUrl } from "./lib/images";
import { paintsInUse, PaintShelf, shoppingList, STATUS_LABELS, type PaintRef } from "./lib/paints";
import { markMixUsed, markPaintUsed } from "./lib/recent";
import { hasStoredSession } from "./lib/supabase";
import { plural } from "./lib/validation";
import { CollectionsPage } from "./pages/CollectionsPage";
import { HomePage } from "./pages/HomePage";
import { MixesPage } from "./pages/MixesPage";
import { PaintsPage } from "./pages/PaintsPage";
import { ProfilePage } from "./pages/ProfilePage";
import { ProjectPage } from "./pages/ProjectPage";
import { ProjectsPage } from "./pages/ProjectsPage";
import { RecipesPage } from "./pages/RecipesPage";

/** Only one dialog is ever open; this says which, with what it needs. */
type Dialog =
  | null
  | { type: "mix"; mix: Mix | null; initial?: MixInput }
  | { type: "collection"; collection: Collection | null }
  | { type: "search" }
  | { type: "import"; archive: Archive }
  | { type: "share"; target: ShareTarget }
  | { type: "match" }
  | { type: "paint"; paint: OwnedPaint }
  | { type: "signIn" };

/** The app's frame: navigation, top bar, the page for the address, and the dialogs over it. */
export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const shared = useSharedLink();
  const auth = useAuth();
  const [startsSignedIn] = useState(hasStoredSession);
  const archive = useArchive({ user: auth.user, authReady: auth.ready, startsSignedIn });
  const { notice, showNotice } = useNotice();
  const theme = useTheme();
  const signedIn = Boolean(auth.user);
  useScrollMemory();
  const appShell = useRef<HTMLDivElement>(null);
  const pageContent = useRef<HTMLElement>(null);
  const pageBar = useRef<HTMLDivElement>(null);
  usePageTransition({ shell: appShell, content: pageContent, bar: pageBar });

  const [dialog, setDialog] = useState<Dialog>(null);
  const closeDialog = useCallback(() => setDialog(null), []);
  // The mix details window opens on top of whatever is open (e.g. Match a colour), so it has its own state.
  const [viewingMixId, setViewingMixId] = useState<string | null>(null);
  const viewingMix = archive.mixes.find((mix) => mix.id === viewingMixId) ?? null;
  // A paint's profile works the same way. Moving between a mix and a paint swaps one window for the other.
  const [viewingPaint, setViewingPaint] = useState<PaintRef | null>(null);
  const viewMix = useCallback((mix: Mix) => { markMixUsed(mix.id); setViewingPaint(null); setViewingMixId(mix.id); }, []);
  const viewPaint = useCallback((paint: PaintRef) => { markPaintUsed(paint); setViewingMixId(null); setViewingPaint(paint); }, []);

  const { sectionTitle, onProfile, collectionId, selectedCollection } = useSectionTitle(archive.archive, signedIn);
  const backups = useBackups({ archive, showNotice, onBackupReady: (backup) => setDialog({ type: "import", archive: backup }) });
  const sharing = useSharing({ archive, signedIn, shared, showNotice });
  const moveOffer = useMoveOffer({ archive, userId: auth.user?.id, showNotice });
  useSearchShortcut(useCallback(() => setDialog({ type: "search" }), []));

  // My paints, shared by every page that marks paints you don't own.
  const shelf = useMemo(() => new PaintShelf(archive.paints), [archive.paints]);
  const shoppingCount = useMemo(() => shoppingList(archive.paints, paintsInUse(archive.mixes, archive.recipes)).length, [archive.paints, archive.mixes, archive.recipes]);

  // Leaving a collection that no longer exists (deleted, replaced by an import) returns to the list.
  const missingCollection = Boolean(collectionId) && !selectedCollection && !archive.loading;
  useEffect(() => {
    if (missingCollection) navigate("/collections", { replace: true });
  }, [missingCollection, navigate]);

  // ---------- Mixes ----------
  function openMixForm(mix: Mix | null, initial?: MixInput) {
    if (archive.kind === "cloud") archive.setError("");
    setDialog({ type: "mix", mix, initial });
  }

  async function saveMix(values: MixInput) {
    if (dialog?.type !== "mix") return;
    const saved = await archive.saveMix(values, dialog.mix);
    if (!saved) return;
    markMixUsed(saved.id);
    setDialog(null);
    showNotice(dialog.mix ? "Mix updated." : "Mix saved to your archive.");
  }

  function deleteMix(mix: Mix) {
    archive.deleteWithUndo({ message: `“${mix.name}” deleted.`, hidden: { mixes: [mix.id] }, commit: () => archive.deleteMix(mix) });
  }

  async function deleteMixes(mixes: Mix[]) {
    const done = await archive.deleteMixes(mixes);
    if (done) showNotice(`${plural(mixes.length, "mix", "mixes")} removed from your archive.`);
    return done;
  }

  /** Opens the form as a new mix filled in from this one, photo included, to save a variation. */
  async function duplicateMix(mix: Mix) {
    markMixUsed(mix.id);
    // A photo stored in the account is copied, so the new mix gets its own.
    const image = mix.image && !mix.image.startsWith("data:") ? await imageToDataUrl(mix.image).catch(() => "") : mix.image;
    openMixForm(null, { name: `${mix.name} (copy)`.slice(0, 70), color: mix.color, notes: mix.notes, image, paints: mix.paints.map((paint) => ({ ...paint })) });
  }

  async function toggleFavorite(mix: Mix) {
    markMixUsed(mix.id);
    const saved = await archive.setFavorite(mix, !mix.favorite);
    if (saved) showNotice(saved.favorite ? `“${mix.name}” added to favourites.` : `“${mix.name}” removed from favourites.`);
  }

  const { undoDelete } = archive;
  const undo = useCallback(() => {
    if (undoDelete()) showNotice("Undone. It’s back where it was.");
  }, [undoDelete, showNotice]);

  // ---------- Paints (from a paint's profile) ----------
  async function setPaintStatus(paint: OwnedPaint, status: PaintStatus) {
    markPaintUsed(paint);
    if (await archive.savePaint({ ...paint, status }, paint)) showNotice(`${paint.name}: ${STATUS_LABELS[status].toLowerCase()}.`);
  }

  async function addPaint(paint: PaintRef & { range: string; swatch: string }, status: PaintStatus) {
    const saved = await archive.savePaint({ name: paint.name, brand: paint.brand, range: paint.range, swatch: paint.swatch, status }, null);
    if (saved) showNotice(status === "want" ? `${paint.name} added to your wishlist.` : `${paint.name} added to My paints.`);
  }

  async function savePaintEdit(values: PaintInput) {
    if (dialog?.type !== "paint") return;
    const saved = await archive.savePaint(values, dialog.paint);
    if (!saved) return;
    markPaintUsed(saved);
    setDialog(null);
    showNotice("Paint updated.");
    setViewingPaint({ brand: saved.brand, name: saved.name });
  }

  function removePaint(paint: OwnedPaint) {
    setViewingPaint(null);
    archive.deleteWithUndo({ message: `${paint.name} removed from My paints.`, hidden: { paints: [paint.id] }, commit: () => archive.deletePaint(paint.id) });
  }

  // ---------- Collections ----------
  async function saveCollection(values: CollectionInput) {
    if (dialog?.type !== "collection") return;
    const saved = await archive.saveCollection(values, dialog.collection);
    if (!saved) return;
    setDialog(null);
    navigate(`/collections/${saved.id}`);
    showNotice(dialog.collection ? "Collection updated." : "Collection created.");
  }

  function deleteCollection(collection: Collection) {
    archive.deleteWithUndo({
      message: `“${collection.name}” deleted. Its mixes are still in your archive.`,
      hidden: { collections: [collection.id] },
      commit: () => archive.deleteCollection(collection.id),
    });
    navigate("/collections");
  }

  // ---------- Sharing and account ----------
  function share(target: ShareTarget) {
    setDialog({ type: "share", target });
  }

  async function signOut() {
    try {
      await auth.signOut();
      navigate("/");
      showNotice("Signed out. You're now seeing the archive saved in this browser.", 4000);
    } catch (error) {
      console.error("Could not sign out:", error);
      archive.setError("You couldn't be signed out. Check your connection and try again.");
    }
  }

  const banners = useMemo(() => [archive.error, backups.error, auth.linkError], [archive.error, backups.error, auth.linkError]);

  if (shared) return <SharedPage state={shared} notice={notice} error={archive.error} onSave={sharing.saveSharedRecipe} />;

  const busy = archive.busy;
  const dialogError = archive.kind === "cloud" ? archive.error : "";
  const closeUnlessBusy = () => { if (!busy) closeDialog(); };

  return (
    <div className="app-shell" ref={appShell}>
      <Sidebar shoppingCount={shoppingCount} />

      <main className="main-content" id="archive">
        <div className="page-bar" ref={pageBar} aria-hidden="true" />
        <Topbar
          sectionTitle={sectionTitle}
          canExport={!isArchiveEmpty(archive.archive)}
          onExport={backups.exportBackup}
          onImportFile={backups.chooseBackupFile}
          account={auth.user ? { displayName: auth.displayName, email: auth.user.email || "", syncing: archive.loading || busy, onProfile } : null}
          accountsEnabled={auth.enabled}
          onSignIn={() => setDialog({ type: "signIn" })}
          onSearch={() => setDialog({ type: "search" })}
          theme={theme}
        />

        <section className="page-content" ref={pageContent}>
          <Routes>
            <Route
              path="/"
              element={(
                <HomePage
                  archive={archive}
                  shelf={shelf}
                  errors={banners}
                  notice={notice}
                  onViewMix={viewMix}
                  onNewMix={() => openMixForm(null)}
                  onImportFile={backups.chooseBackupFile}
                  onLoadSample={backups.loadSample}
                />
              )}
            />
            {["/mixes", "/collections/:collectionId"].map((path) => (
              <Route
                key={path}
                path={path}
                element={(
                  <MixesPage
                    key={selectedCollection?.id ?? "all"}
                    mixes={archive.mixes}
                    collection={selectedCollection}
                    shelf={shelf}
                    loading={archive.loading}
                    loadFailed={archive.loadFailed}
                    errors={banners}
                    notice={notice}
                    onRetry={archive.reload}
                    onNewMix={() => openMixForm(null)}
                    onEditMix={openMixForm}
                    onViewMix={viewMix}
                    onDeleteMix={deleteMix}
                    onDeleteMixes={deleteMixes}
                    busy={busy}
                    onShareMix={(mix) => share({ kind: "mix", title: mix.name, mixes: [mix] })}
                    onToggleFavorite={toggleFavorite}
                    onMatchColor={() => setDialog({ type: "match" })}
                    onShareCollection={(collection, mixes) => share({ kind: "collection", title: collection.name, mixes })}
                    onManageCollection={() => setDialog({ type: "collection", collection: selectedCollection })}
                    onDeleteCollection={deleteCollection}
                  />
                )}
              />
            ))}
            <Route
              path="/collections"
              element={(
                <CollectionsPage
                  collections={archive.collections}
                  mixes={archive.mixes}
                  loading={archive.loading}
                  errors={banners}
                  notice={notice}
                  onNewCollection={() => setDialog({ type: "collection", collection: null })}
                />
              )}
            />
            <Route path="/recipes" element={<RecipesPage archive={archive} shelf={shelf} errors={banners} notice={notice} showNotice={showNotice} onViewMix={viewMix} onViewPaint={viewPaint} />} />
            <Route path="/projects" element={<ProjectsPage archive={archive} errors={banners} notice={notice} showNotice={showNotice} />} />
            <Route path="/projects/:projectId" element={<ProjectPage archive={archive} shelf={shelf} errors={banners} notice={notice} showNotice={showNotice} onViewMix={viewMix} onViewPaint={viewPaint} />} />
            <Route path="/paints" element={<PaintsPage key="shelf" tab="shelf" archive={archive} errors={banners} notice={notice} showNotice={showNotice} onViewPaint={viewPaint} />} />
            <Route path="/paints/shopping" element={<PaintsPage key="shopping" tab="shopping" archive={archive} errors={banners} notice={notice} showNotice={showNotice} onViewPaint={viewPaint} />} />
            <Route
              path="/profile"
              element={!auth.ready ? null : auth.user ? (
                <ProfilePage
                  user={auth.user}
                  displayName={auth.displayName}
                  mixes={archive.mixes}
                  collections={archive.collections}
                  onUpdateUser={auth.updateUser}
                  onExport={backups.exportBackup}
                  onSignOut={signOut}
                  onViewMix={viewMix}
                />
              ) : <Navigate to="/" replace />}
            />
            <Route path="*" element={<Navigate to={{ pathname: "/", hash: location.hash }} replace />} />
          </Routes>

        </section>
      </main>

      {dialog?.type === "mix" && (
        <MixForm mix={dialog.mix} initial={dialog.initial} ownedPaints={archive.paints} busy={busy} saveError={dialogError} onSave={saveMix} onClose={closeUnlessBusy} />
      )}
      {dialog?.type === "match" && <MatchDialog mixes={archive.mixes} onOpenMix={viewMix} onClose={closeDialog} />}
      {dialog?.type === "collection" && (
        <CollectionForm mixes={archive.mixes} collections={archive.collections} collection={dialog.collection} busy={busy} saveError={dialogError} onSave={saveCollection} onClose={closeUnlessBusy} />
      )}
      {dialog?.type === "import" && (
        <ImportBackupDialog
          backup={dialog.archive}
          currentMixes={archive.mixes.length}
          signedIn={signedIn}
          busy={busy}
          error={archive.error}
          onImport={async (mode) => { if (await backups.importBackup(dialog.archive, mode)) setDialog(null); }}
          onClose={closeDialog}
        />
      )}
      {moveOffer.offer && !dialog && !auth.recovering && (
        <MoveArchiveDialog local={moveOffer.offer} busy={busy} error={archive.error} onMove={moveOffer.move} onKeep={moveOffer.keep} onClose={moveOffer.dismiss} />
      )}
      {dialog?.type === "share" && (
        <ShareDialog target={dialog.target} signedIn={signedIn} onCreate={sharing.createShareLink} onSignIn={() => setDialog({ type: "signIn" })} onClose={closeDialog} />
      )}
      {dialog?.type === "signIn" && <SignInDialog onClose={closeDialog} />}
      {viewingMix && (
        <MixDetail
          mix={viewingMix}
          shelf={shelf}
          collections={archive.collections}
          recipes={archive.recipes}
          projects={archive.projects}
          busy={busy}
          onToggleFavorite={toggleFavorite}
          // Editing or sharing replaces whatever was open underneath, such as Match a colour.
          onEdit={(mix) => { setViewingMixId(null); openMixForm(mix); }}
          onShare={(mix) => { setViewingMixId(null); share({ kind: "mix", title: mix.name, mixes: [mix] }); }}
          onDuplicate={(mix) => { setViewingMixId(null); void duplicateMix(mix); }}
          onViewPaint={viewPaint}
          onClose={() => setViewingMixId(null)}
        />
      )}
      {viewingPaint && (
        <PaintDetail
          paint={viewingPaint}
          archive={archive.archive}
          shelf={shelf}
          busy={busy}
          onViewMix={viewMix}
          onEdit={(paint) => { setViewingPaint(null); archive.setError(""); setDialog({ type: "paint", paint }); }}
          onSetStatus={setPaintStatus}
          onRemove={removePaint}
          onAdd={addPaint}
          onClose={() => setViewingPaint(null)}
        />
      )}
      {dialog?.type === "paint" && (
        <PaintForm
          paint={dialog.paint}
          paints={archive.paints}
          busy={busy}
          saveError={dialogError}
          onSave={savePaintEdit}
          onDeleteRange={async (brand, range) => {
            const changed = await archive.deleteRange(brand, range);
            if (changed !== null) showNotice(`Range “${range}” deleted. ${plural(changed, "paint")} moved out of it.`);
            return changed;
          }}
          onClose={closeUnlessBusy}
        />
      )}
      {dialog?.type === "search" && (
        <SearchDialog archive={archive.archive} onViewMix={viewMix} onViewPaint={viewPaint} onGo={(to) => navigate(to)} onClose={closeDialog} />
      )}
      {archive.pendingDelete && <UndoToast message={archive.pendingDelete.message} onUndo={undo} />}
      {auth.recovering && (
        // A password-reset email signed someone in: ask for the new password.
        <SetPasswordDialog
          onClose={auth.endRecovery}
          onSave={async (password) => {
            await auth.updateUser({ password });
            auth.endRecovery();
            showNotice("Your new password is saved. Use it next time you sign in.", 5000);
          }}
        />
      )}
    </div>
  );
}
