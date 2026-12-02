import { Download, LogIn, Monitor, Moon, PanelLeftClose, PanelLeftOpen, Search, Sun, Upload } from "lucide-react";
import { useRef, type ChangeEvent } from "react";
import { Link } from "react-router";
import type { ThemeChoice, useTheme } from "../../hooks/useTheme";
import { LookMenu } from "./LookMenu";

const MODE_LABELS: Record<ThemeChoice, { label: string; next: string }> = {
  system: { label: "Light or dark: matches your device", next: "light" },
  light: { label: "Light or dark: light", next: "dark" },
  dark: { label: "Light or dark: dark", next: "your device's setting" },
};

interface TopbarProps {
  /** Shown after "My archive /" when inside a collection or the profile; null on the archive itself. */
  sectionTitle: string | null;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  canExport: boolean;
  onExport: () => void;
  onImportFile: (file: File) => void;
  account: null | { displayName: string; email: string; syncing: boolean; onProfile: boolean };
  /** False when accounts aren't configured, which hides Sign in. */
  accountsEnabled: boolean;
  onSignIn: () => void;
  /** Opens the search across everything. */
  onSearch: () => void;
  /** The look (Workbench, Lamplight, Atelier) and its light or dark mode. */
  theme: ReturnType<typeof useTheme>;
}

export function Topbar({ sectionTitle, sidebarOpen, onToggleSidebar, canExport, onExport, onImportFile, account, accountsEnabled, onSignIn, onSearch, theme }: TopbarProps) {
  // Mac keyboards show ⌘ for the shortcut; everything else shows Ctrl.
  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K";
  const ModeIcon = theme.choice === "dark" ? Moon : theme.choice === "light" ? Sun : Monitor;
  const modeTitle = `${MODE_LABELS[theme.choice].label}. Switch to ${MODE_LABELS[theme.choice].next}`;
  const fileInput = useRef<HTMLInputElement>(null);

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) onImportFile(file);
  }

  return (
    <header className="topbar">
      <button
        className="desktop-sidebar-toggle"
        aria-label={sidebarOpen ? "Collapse collections sidebar" : "Expand collections sidebar"}
        title={sidebarOpen ? "Collapse collections sidebar" : "Expand collections sidebar"}
        onClick={onToggleSidebar}
      >
        {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
      </button>
      <div className="breadcrumb">
        {sectionTitle && (
          <>
            <Link className="breadcrumb-home" to="/">My archive</Link>
            <span className="crumb-slash">/</span>
          </>
        )}
        <strong>{sectionTitle || "My archive"}</strong>
      </div>
      <div className="topbar-right">
        <button className="search-button" onClick={onSearch} aria-label="Search everything" aria-keyshortcuts="Control+K Meta+K /" title={`Search everything (${shortcut} or /)`}>
          <Search size={15} /><span className="search-button-label">Search</span><kbd>{shortcut}</kbd>
        </button>
        <div className="backup-actions" role="group" aria-label="Backup">
          <button className="backup-button" onClick={onExport} disabled={!canExport} aria-label="Export backup" title="Download a backup file of your archive">
            <Download size={15} /><span>Export</span>
          </button>
          <button className="backup-button" onClick={() => fileInput.current?.click()} aria-label="Import backup" title="Load mixes from a backup file">
            <Upload size={15} /><span>Import</span>
          </button>
          <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={chooseFile} />
        </div>
        <span className="topbar-divider" />
        {account ? (
          <>
            <span className={`saved-status ${account.syncing ? "syncing" : "synced"}`} title={`Signed in as ${account.email}`}>
              <span className="status-dot" /> {account.syncing ? "Syncing…" : "Synced to your account"}
            </span>
            <Link
              className={`account-button ${account.onProfile ? "active" : ""}`}
              to="/profile"
              title={`Signed in as ${account.email}. Open your profile`}
              aria-label={`Open profile for ${account.displayName}`}
              aria-current={account.onProfile ? "page" : undefined}
            >
              <span className="account-initial" aria-hidden="true">{account.displayName.charAt(0).toUpperCase()}</span>
              <span className="account-label">{account.displayName}</span>
            </Link>
          </>
        ) : (
          <>
            <span className="saved-status"><span className="status-dot" /> Saved in this browser</span>
            {accountsEnabled && (
              <button className="account-button sign-in" onClick={onSignIn} aria-label="Sign in to sync your archive">
                <LogIn size={15} /><span className="account-label">Sign in</span>
              </button>
            )}
          </>
        )}
        <LookMenu look={theme.look} scheme={theme.scheme} onChange={theme.setLook} />
        <button className="theme-button" onClick={theme.cycleMode} aria-label={modeTitle} title={modeTitle}>
          <ModeIcon size={16} />
        </button>
        <span className="topbar-divider" />
        <span className="date-label">YOUR PAINT DESK</span>
      </div>
    </header>
  );
}
