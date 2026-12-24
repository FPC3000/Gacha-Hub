import { contextBridge, ipcRenderer } from "electron";
import type { AddItemRequest, GachaHubApi, LibraryData, LibraryKind } from "../data/types";

// Only these named operations cross from the page into the privileged process.
const api: GachaHubApi = {
  loadLibrary: () => ipcRenderer.invoke("library:load"),
  saveLibrary: (library: LibraryData) => ipcRenderer.invoke("library:save", library),
  chooseFile: (kind: "executable" | "icon") => ipcRenderer.invoke("dialog:choose-file", kind),
  addItem: (request: AddItemRequest) => ipcRenderer.invoke("library:add-item", request),
  launchItem: (kind: LibraryKind, executable: string) =>
    ipcRenderer.invoke("item:launch", kind, executable),
  openFolder: (executable: string) => ipcRenderer.invoke("item:open-folder", executable),
  resolveIcon: (iconPath: string) => ipcRenderer.invoke("icon:resolve", iconPath),
};

contextBridge.exposeInMainWorld("gachaHub", api);
