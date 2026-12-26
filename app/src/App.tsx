import { useEffect, useMemo, useState } from "react";
import { AddItemDialog } from "./components/AddItemDialog";
import { LibraryTile } from "./components/LibraryTile";
import { SettingsDialog } from "./components/SettingsDialog";
import type { AddItemRequest, AppSettings, LibraryData, LibraryItem, LibraryKind, LibraryView, UpdateStatus } from "./data/types";

type Toast = { message: string; tone: "success" | "error" };
type PendingRemove = { kind: LibraryKind; index: number; item: LibraryItem } | null;

const emptyLibrary: LibraryData = { games: [], launchers: [] };
const defaultSettings: AppSettings = { closeBehavior: "quit" };

function displayError(reason: unknown): string {
  return reason instanceof Error ? reason.message : "Something went wrong. Please try again.";
}

export default function App() {
  const [library, setLibrary] = useState<LibraryData>(emptyLibrary);
  const [view, setView] = useState<LibraryView>("games");
  const [dialogKind, setDialogKind] = useState<LibraryKind | null>(null);
  const [pendingRemove, setPendingRemove] = useState<PendingRemove>(null);
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus>({ phase: "idle" });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [iconUrls, setIconUrls] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<Toast | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    window.gachaHub.loadLibrary()
      .then((loaded) => {
        if (active) setLibrary(loaded);
      })
      .catch((reason: unknown) => {
        if (active) setToast({ message: displayError(reason), tone: "error" });
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    const unsubscribe = window.gachaHub.onUpdateStatus((status) => {
      if (!active) return;
      setUpdateStatus(status);
      if (status.phase === "downloaded") {
        setToast({ message: `Gacha Hub ${status.version} is ready to install from Settings.`, tone: "success" });
      }
    });
    window.gachaHub.getUpdateStatus()
      .then((status) => {
        if (active) setUpdateStatus(status);
      })
      .catch(() => undefined);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    window.gachaHub.getSettings()
      .then((saved) => {
        if (active) setSettings(saved);
      })
      .catch((reason: unknown) => {
        if (active) setToast({ message: `Could not load settings: ${displayError(reason)}`, tone: "error" });
      });
    return () => { active = false; };
  }, []);

  const currentKind: LibraryKind = view === "games" ? "game" : "launcher";
  const currentItems = library[view];

  useEffect(() => {
    let active = true;
    const icons = [...library.games, ...library.launchers].map((item) => item.icon);
    const missing = [...new Set(icons)].filter((icon) => !iconUrls[icon]);
    if (missing.length === 0) return;

    Promise.all(missing.map(async (icon) => [icon, await window.gachaHub.resolveIcon(icon)] as const))
      .then((resolved) => {
        if (!active) return;
        setIconUrls((current) => ({
          ...current,
          ...Object.fromEntries(resolved),
        }));
      })
      .catch((reason: unknown) => {
        if (active) setToast({ message: `Could not load an icon: ${displayError(reason)}`, tone: "error" });
      });

    return () => { active = false; };
  }, [library, iconUrls]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const statusText = useMemo(() => {
    const gameLabel = `${library.games.length} ${library.games.length === 1 ? "game" : "games"}`;
    const launcherLabel = `${library.launchers.length} ${library.launchers.length === 1 ? "launcher" : "launchers"}`;
    return `${gameLabel} · ${launcherLabel}`;
  }, [library.games.length, library.launchers.length]);

  async function save(next: LibraryData): Promise<boolean> {
    try {
      await window.gachaHub.saveLibrary(next);
      setLibrary(next);
      return true;
    } catch (reason) {
      setToast({ message: displayError(reason), tone: "error" });
      return false;
    }
  }

  async function addItem(request: AddItemRequest) {
    try {
      const next = await window.gachaHub.addItem(request);
      setLibrary(next);
      setDialogKind(null);
      setToast({ message: `Added ${request.name.trim()} to ${request.kind === "game" ? "Games" : "Launchers"}.`, tone: "success" });
    } catch (reason) {
      throw reason;
    }
  }

  async function launch(kind: LibraryKind, item: LibraryItem) {
    try {
      await window.gachaHub.launchItem(kind, item.launch);
      setToast({
        message: kind === "game" ? `Started ${item.name}.` : `Opened ${item.name}.`,
        tone: "success",
      });
    } catch (reason) {
      setToast({ message: displayError(reason), tone: "error" });
    }
  }

  async function openFolder(item: LibraryItem) {
    try {
      await window.gachaHub.openFolder(item.launch);
      setToast({ message: `Opened the ${item.name} folder.`, tone: "success" });
    } catch (reason) {
      setToast({ message: displayError(reason), tone: "error" });
    }
  }

  async function removeItem() {
    if (!pendingRemove) return;
    const { kind, index } = pendingRemove;
    const key = kind === "game" ? "games" : "launchers";
    const next = {
      ...library,
      [key]: library[key].filter((_, itemIndex) => itemIndex !== index),
    };
    if (await save(next)) {
      setToast({ message: `Removed ${pendingRemove.item.name} from the dashboard.`, tone: "success" });
      setPendingRemove(null);
    }
  }

  async function moveItem(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= currentItems.length) return;
    const reordered = [...currentItems];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    const key = view;
    await save({ ...library, [key]: reordered });
  }

  async function saveSettings(next: AppSettings) {
    try {
      const saved = await window.gachaHub.saveSettings(next);
      setSettings(saved);
      setIsSettingsOpen(false);
      setToast({ message: "Settings saved.", tone: "success" });
    } catch (reason) {
      throw reason;
    }
  }

  async function checkForUpdates(): Promise<UpdateStatus> {
    const status = await window.gachaHub.checkForUpdates();
    setUpdateStatus(status);
    return status;
  }

  async function installUpdate() {
    await window.gachaHub.installUpdate();
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand-lockup">
          <img className="navbar-logo" src="assets/images/logo.png" alt="" />
          <span className="brand-name">Gacha Hub</span>
          <span className="brand-author">FPC3000</span>
        </div>
        <nav className="main-nav" aria-label="Library sections">
          <button
            className={`nav-link ${view === "games" ? "active" : ""}`}
            type="button"
            aria-current={view === "games" ? "page" : undefined}
            onClick={() => setView("games")}
          >
            Games <span className="nav-count">{library.games.length}</span>
          </button>
          <button
            className={`nav-link ${view === "launchers" ? "active" : ""}`}
            type="button"
            aria-current={view === "launchers" ? "page" : undefined}
            onClick={() => setView("launchers")}
          >
            Launchers <span className="nav-count">{library.launchers.length}</span>
          </button>
        </nav>
        <button
          className="settings-button"
          type="button"
          aria-label="Open settings"
          title="Settings"
          onClick={() => setIsSettingsOpen(true)}
        >
          <SettingsIcon />
        </button>
      </header>

      <main className="page-content">
        <section className="library-panel" aria-labelledby="page-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Your collection</p>
              <h1 id="page-title">{view}</h1>
            </div>
            <span className="section-note">Select a tile to launch</span>
          </div>

          {isLoading ? (
            <div className="loading-state" role="status">Loading your library…</div>
          ) : (
            <div className="game-grid">
              {currentItems.map((item, index) => (
                <LibraryTile
                  key={`${item.name}-${index}`}
                  item={item}
                  kind={currentKind}
                  iconSource={iconUrls[item.icon]}
                  onLaunch={() => void launch(currentKind, item)}
                  onAdd={() => setDialogKind(currentKind)}
                  onOpenFolder={() => void openFolder(item)}
                  onRemove={() => setPendingRemove({ kind: currentKind, index, item })}
                  onMove={(direction) => void moveItem(index, direction)}
                  canMoveUp={index > 0}
                  canMoveDown={index < currentItems.length - 1}
                />
              ))}
              <LibraryTile
                item={null}
                kind={currentKind}
                onLaunch={() => undefined}
                onAdd={() => setDialogKind(currentKind)}
              />
            </div>
          )}
        </section>

        <section className="status-panel" aria-label="Dashboard status">
          <div>
            <p className="eyebrow">Dashboard diagnostics</p>
            <div className="status-ready"><span className="status-dot" />Ready</div>
          </div>
          <div className="status-counts">
            <div className="debug-item"><span>Games</span><strong>{library.games.length}</strong></div>
            <div className="debug-item"><span>Launchers</span><strong>{library.launchers.length}</strong></div>
          </div>
          <p className="status-source">{statusText} saved on this PC</p>
        </section>
      </main>

      {toast && (
        <div className={`toast toast-${toast.tone}`} role={toast.tone === "error" ? "alert" : "status"}>
          <span className="toast-mark" aria-hidden="true">{toast.tone === "success" ? "✓" : "!"}</span>
          <span>{toast.message}</span>
          <button type="button" className="toast-close" aria-label="Dismiss message" onClick={() => setToast(null)}>×</button>
        </div>
      )}

      {dialogKind && (
        <AddItemDialog kind={dialogKind} onCancel={() => setDialogKind(null)} onSave={addItem} />
      )}

      {isSettingsOpen && (
        <SettingsDialog
          settings={settings}
          updateStatus={updateStatus}
          onCancel={() => setIsSettingsOpen(false)}
          onSave={saveSettings}
          onCheckForUpdates={checkForUpdates}
          onInstallUpdate={installUpdate}
        />
      )}

      {pendingRemove && (
        <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setPendingRemove(null);
        }}>
          <section aria-labelledby="remove-title" aria-modal="true" className="dialog-card confirm-card" role="dialog">
            <header className="dialog-header">
              <div>
                <p className="eyebrow">Remove from library</p>
                <h2 id="remove-title">Remove {pendingRemove.item.name}?</h2>
              </div>
              <button className="icon-close" type="button" aria-label="Close dialog" onClick={() => setPendingRemove(null)}>×</button>
            </header>
            <p className="dialog-intro">This only removes the {pendingRemove.kind} from Gacha Hub. Its game files will stay on your PC.</p>
            <footer className="dialog-footer">
              <button type="button" className="secondary-button" onClick={() => setPendingRemove(null)}>Cancel</button>
              <button type="button" className="danger-button" onClick={() => void removeItem()}>Remove</button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}

function SettingsIcon() {
  return (
    <span className="settings-glyph" aria-hidden="true">⚙</span>
  );
}
