import { useState } from "react";
import type { AppSettings, CloseBehavior, UpdateStatus } from "../data/types";

interface SettingsDialogProps {
  settings: AppSettings;
  updateStatus: UpdateStatus;
  onCancel: () => void;
  onSave: (settings: AppSettings) => Promise<void>;
  onCheckForUpdates: () => Promise<UpdateStatus>;
  onInstallUpdate: () => Promise<void>;
}

export function SettingsDialog({
  settings,
  updateStatus,
  onCancel,
  onSave,
  onCheckForUpdates,
  onInstallUpdate,
}: SettingsDialogProps) {
  const [closeBehavior, setCloseBehavior] = useState<CloseBehavior>(settings.closeBehavior);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setSaving(true);
    setError("");
    try {
      await onSave({ closeBehavior });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save your settings.");
      setSaving(false);
    }
  }

  async function checkUpdates() {
    setError("");
    try {
      await onCheckForUpdates();
    } catch {
      // Transport errors can include response headers; keep those out of the UI.
      setError("Could not check GitHub Releases. Check your connection and try again.");
    }
  }

  async function installUpdate() {
    setError("");
    try {
      await onInstallUpdate();
    } catch {
      setError("Could not install the update. Close the app and try again.");
    }
  }

  return (
    <div
      className="dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onCancel();
      }}
    >
      <section aria-labelledby="settings-title" aria-modal="true" className="dialog-card settings-card" role="dialog">
        <header className="dialog-header">
          <div>
            <p className="eyebrow">App preferences</p>
            <h2 id="settings-title">Settings</h2>
          </div>
          <button className="icon-close" type="button" aria-label="Close settings" onClick={onCancel} disabled={saving}>
            ×
          </button>
        </header>

        <fieldset className="settings-group">
          <legend>When I close the window</legend>
          <label className={`setting-choice ${closeBehavior === "quit" ? "selected" : ""}`}>
            <input
              type="radio"
              name="close-behavior"
              value="quit"
              checked={closeBehavior === "quit"}
              onChange={() => setCloseBehavior("quit")}
            />
            <span className="setting-radio" aria-hidden="true" />
            <span className="setting-copy">
              <strong>Quit Gacha Hub</strong>
              <small>Close the window and exit the app.</small>
            </span>
          </label>
          <label className={`setting-choice ${closeBehavior === "tray" ? "selected" : ""}`}>
            <input
              type="radio"
              name="close-behavior"
              value="tray"
              checked={closeBehavior === "tray"}
              onChange={() => setCloseBehavior("tray")}
            />
            <span className="setting-radio" aria-hidden="true" />
            <span className="setting-copy">
              <strong>Minimize to system tray</strong>
              <small>Keep Gacha Hub running in the notification area.</small>
            </span>
          </label>
        </fieldset>

        <section className="update-section" aria-labelledby="update-heading">
          <div className="update-heading-row">
            <h3 id="update-heading">App updates</h3>
            <span className={`update-indicator update-${updateStatus.phase}`} aria-hidden="true" />
          </div>
          <p className="update-message">{updateMessage(updateStatus)}</p>
          {updateStatus.phase === "downloading" && (
            <progress className="update-progress" max={100} value={updateStatus.percent} aria-label={`Downloading update: ${updateStatus.percent}%`} />
          )}
          {updateStatus.phase === "error" && <p className="update-detail">{updateStatus.message}</p>}
          <div className="update-actions">
            {updateStatus.phase === "downloaded" ? (
              <button type="button" className="primary-button" onClick={() => void installUpdate()}>
                Restart and install
              </button>
            ) : (
              <button
                type="button"
                className="secondary-button"
                onClick={() => void checkUpdates()}
                disabled={updateStatus.phase === "checking" || updateStatus.phase === "downloading" || updateStatus.phase === "available"}
              >
                {updateStatus.phase === "checking" ? "Checking…" : "Check for updates"}
              </button>
            )}
          </div>
        </section>

        {error && <p className="form-error" role="alert">{error}</p>}
        <footer className="dialog-footer">
          <button type="button" className="secondary-button" onClick={onCancel} disabled={saving}>Cancel</button>
          <button type="button" className="primary-button" onClick={() => void submit()} disabled={saving}>
            {saving ? "Saving…" : "Save settings"}
          </button>
        </footer>
      </section>
    </div>
  );
}

function updateMessage(status: UpdateStatus): string {
  switch (status.phase) {
    case "idle":
      return "Gacha Hub checks for updates automatically when it starts.";
    case "checking":
      return "Checking GitHub Releases…";
    case "available":
      return `Version ${status.version} is available. Downloading in the background…`;
    case "downloading":
      return `Downloading version ${status.version} · ${status.percent}%`;
    case "downloaded":
      return `Version ${status.version} is ready to install.`;
    case "not-available":
      return `You're up to date${status.version ? ` · v${status.version}` : ""}.`;
    case "error":
      return "The update check did not finish. Check your connection and try again.";
  }
}
