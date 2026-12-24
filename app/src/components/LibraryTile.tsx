import { useState } from "react";
import type { CSSProperties, SyntheticEvent } from "react";
import type { LibraryItem, LibraryKind } from "../data/types";

interface LibraryTileProps {
  item: LibraryItem | null;
  kind: LibraryKind;
  onLaunch: () => void;
  onAdd: () => void;
  onOpenFolder?: () => void;
  onRemove?: () => void;
  onMove?: (direction: -1 | 1) => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  iconSource?: string;
}

function estimateAccent(image: HTMLImageElement): string {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 32;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return "#18d9ec";
    context.drawImage(image, 0, 0, 32, 32);
    const pixels = context.getImageData(0, 0, 32, 32).data;
    let bestScore = -1;
    let bestColor = "#18d9ec";
    for (let offset = 0; offset < pixels.length; offset += 16) {
      const red = pixels[offset] / 255;
      const green = pixels[offset + 1] / 255;
      const blue = pixels[offset + 2] / 255;
      const high = Math.max(red, green, blue);
      const low = Math.min(red, green, blue);
      const saturation = high === 0 ? 0 : (high - low) / high;
      if (saturation < 0.18 || high < 0.16 || high > 0.97) continue;
      const score = saturation * (0.5 + high);
      if (score > bestScore) {
        bestScore = score;
        const channels = [red, green, blue].map((channel) =>
          Math.round(Math.max(0, Math.min(1, channel * 0.9 + 0.1)) * 255),
        );
        bestColor = `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
      }
    }
    return bestColor;
  } catch {
    // Tainted or unreadable image data falls back to the shared cyan accent.
    return "#18d9ec";
  }
}

export function LibraryTile({
  item,
  kind,
  onLaunch,
  onAdd,
  onOpenFolder,
  onRemove,
  onMove,
  canMoveUp = false,
  canMoveDown = false,
  iconSource,
}: LibraryTileProps) {
  const [accent, setAccent] = useState("#18d9ec");
  const kindLabel = kind === "game" ? "game" : "launcher";

  function updateAccent(event: SyntheticEvent<HTMLImageElement>) {
    setAccent(estimateAccent(event.currentTarget));
  }

  const style = { "--game-accent": accent } as CSSProperties;

  if (!item) {
    return (
      <div className="game-tile empty-tile">
        <button
          className="game-button empty-slot"
          type="button"
          title={`Add a ${kindLabel}`}
          aria-label={`Add a ${kindLabel}`}
          onClick={onAdd}
        />
      </div>
    );
  }

  return (
    <div className="game-tile" style={style}>
      <button
        className="game-button"
        type="button"
        title={`Launch ${item.name}`}
        aria-label={`Launch ${item.name}`}
        onClick={onLaunch}
      >
        <img src={iconSource} alt={item.name} onLoad={updateAccent} />
      </button>
      <div className="game-tools" aria-label={`${item.name} actions`}>
        <div className="tile-tool-row">
          <button
            className="tile-tool folder-tool"
            type="button"
            title={`Open ${item.name} folder`}
            aria-label={`Open ${item.name} folder`}
            onClick={onOpenFolder}
          >
            <FolderIcon />
          </button>
          <button
            className="tile-tool remove-tool"
            type="button"
            title={`Remove ${item.name}`}
            aria-label={`Remove ${item.name}`}
            onClick={onRemove}
          >
            <TrashIcon />
          </button>
        </div>
        <div className="tile-tool-row">
          <button
            className="tile-tool move-tool"
            type="button"
            title="Move up"
            aria-label={`Move ${item.name} up`}
            disabled={!canMoveUp}
            onClick={() => onMove?.(-1)}
          >
            <ArrowIcon direction="up" />
          </button>
          <button
            className="tile-tool move-tool"
            type="button"
            title="Move down"
            aria-label={`Move ${item.name} down`}
            disabled={!canMoveDown}
            onClick={() => onMove?.(1)}
          >
            <ArrowIcon direction="down" />
          </button>
        </div>
      </div>
    </div>
  );
}

function FolderIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3.5 6.5h6l2 2h9v9.8a1.7 1.7 0 0 1-1.7 1.7H5.2a1.7 1.7 0 0 1-1.7-1.7z" />
      <path d="M3.5 10h17M12 12.5v5m-2.2-2.8 2.2-2.2 2.2 2.2" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4.5 7h15M9 7V4.5h6V7m2.5 0-.8 13h-9L6.9 7m3.1 3.2v6.2m4-6.2v6.2" />
    </svg>
  );
}

function ArrowIcon({ direction }: { direction: "up" | "down" }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`arrow-${direction}`}>
      <path d="M12 19V5m-5.5 5.5L12 5l5.5 5.5" />
    </svg>
  );
}
