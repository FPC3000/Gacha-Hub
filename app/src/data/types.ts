export type LibraryKind = "game" | "launcher";
export type LibraryView = "games" | "launchers";
export type CloseBehavior = "quit" | "tray";

export interface AppSettings {
  closeBehavior: CloseBehavior;
}

export type UpdateStatus =
  | { phase: "idle" }
  | { phase: "checking" }
  | { phase: "available"; version: string }
  | { phase: "downloading"; version: string; percent: number }
  | { phase: "downloaded"; version: string }
  | { phase: "not-available"; version: string }
  | { phase: "error"; message: string };

/** Paths use forward slashes so data stays portable across Windows APIs. */
export interface LibraryItem {
  name: string;
  launch: string;
  /** Packaged icons use assets/...; imported icons use user:images/... */
  icon: string;
}

export interface LibraryData {
  games: LibraryItem[];
  launchers: LibraryItem[];
}

export interface AddItemRequest {
  kind: LibraryKind;
  name: string;
  launch: string;
  iconSource: string;
}

export interface GachaHubApi {
  loadLibrary(): Promise<LibraryData>;
  saveLibrary(library: LibraryData): Promise<void>;
  getSettings(): Promise<AppSettings>;
  saveSettings(settings: AppSettings): Promise<AppSettings>;
  getUpdateStatus(): Promise<UpdateStatus>;
  checkForUpdates(): Promise<UpdateStatus>;
  installUpdate(): Promise<void>;
  onUpdateStatus(callback: (status: UpdateStatus) => void): () => void;
  chooseFile(kind: "executable" | "icon"): Promise<string | null>;
  addItem(request: AddItemRequest): Promise<LibraryData>;
  launchItem(kind: LibraryKind, executable: string): Promise<void>;
  openFolder(executable: string): Promise<void>;
  resolveIcon(iconPath: string): Promise<string>;
}

declare global {
  interface Window {
    gachaHub: GachaHubApi;
  }
}
