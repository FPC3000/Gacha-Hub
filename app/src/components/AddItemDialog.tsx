import { useState } from "react";
import type { FormEvent } from "react";
import type { AddItemRequest, LibraryKind } from "../data/types";

interface AddItemDialogProps {
  kind: LibraryKind;
  onCancel: () => void;
  onSave: (request: AddItemRequest) => Promise<void>;
}

export function AddItemDialog({ kind, onCancel, onSave }: AddItemDialogProps) {
  const label = kind === "game" ? "game" : "launcher";
  const [name, setName] = useState("");
  const [launch, setLaunch] = useState("");
  const [iconSource, setIconSource] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function browseExecutable() {
    try {
      const selected = await window.gachaHub.chooseFile("executable");
      if (selected) setLaunch(selected);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not open the file picker.");
    }
  }

  async function browseIcon() {
    try {
      const selected = await window.gachaHub.chooseFile("icon");
      if (selected) setIconSource(selected);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not open the file picker.");
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await onSave({ kind, name, launch, iconSource });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : `Could not add the ${label}.`);
      setSaving(false);
    }
  }

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !saving) onCancel();
    }}>
      <section
        aria-labelledby="add-dialog-title"
        aria-modal="true"
        className="dialog-card"
        role="dialog"
      >
        <header className="dialog-header">
          <div>
            <p className="eyebrow">Library setup</p>
            <h2 id="add-dialog-title">Add a {label}</h2>
          </div>
          <button className="icon-close" type="button" aria-label="Close dialog" onClick={onCancel} disabled={saving}>
            ×
          </button>
        </header>
        <form onSubmit={submit}>
          <p className="dialog-intro">Choose the app files from your PC. They stay where they are; Gacha Hub only saves their paths.</p>
          <label className="field-label" htmlFor="item-name">{label[0].toUpperCase() + label.slice(1)} name</label>
          <input
            autoFocus
            id="item-name"
            className="text-input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={kind === "game" ? "Example: Genshin Impact" : "Example: HoYoPlay"}
            maxLength={100}
            required
          />

          <label className="field-label" htmlFor="item-executable">Executable path</label>
          <div className="field-picker">
            <button type="button" className="browse-button" onClick={browseExecutable}>Browse…</button>
            <input
              id="item-executable"
              className="text-input"
              value={launch}
              onChange={(event) => setLaunch(event.target.value)}
              placeholder={String.raw`E:\Games\Example\App.exe`}
              required
            />
          </div>

          <label className="field-label" htmlFor="item-icon">Icon image</label>
          <div className="field-picker">
            <button type="button" className="browse-button" onClick={browseIcon}>Choose image…</button>
            <input
              id="item-icon"
              className="text-input readonly-input"
              value={iconSource}
              readOnly
              placeholder="PNG, JPG, WEBP, GIF, BMP, or ICO"
              required
            />
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}
          <footer className="dialog-footer">
            <button type="button" className="secondary-button" onClick={onCancel} disabled={saving}>Cancel</button>
            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? "Adding…" : `Add ${label}`}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
