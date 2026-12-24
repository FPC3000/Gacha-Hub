export type LibraryKind = "game" | "launcher";
export type LibraryView = "games" | "launchers";

/** Paths use forward slashes so data stays portable across Windows APIs. */
export interface LibraryItem {
  name: string;
  launch: string;
  /** Packaged icons use assets/...; imported icons use user:assets/... */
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
