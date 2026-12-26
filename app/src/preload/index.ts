import { contextBridge, ipcRenderer } from "electron";
import type { AddItemRequest, AppSettings, GachaHubApi, LibraryData, LibraryKind, UpdateStatus } from "../data/types";

// Only these named operations cross from the page into the privileged process.
const api: GachaHubApi = {
  loadLibrary: () => ipcRenderer.invoke("library:load"),
  saveLibrary: (library: LibraryData) => ipcRenderer.invoke("library:save", library),
  getSettings: () => ipcRenderer.invoke("settings:get"),
  saveSettings: (settings: AppSettings) => ipcRenderer.invoke("settings:save", settings),
  getUpdateStatus: () => ipcRenderer.invoke("updates:get-status"),
  checkForUpdates: () => ipcRenderer.invoke("updates:check"),
  installUpdate: () => ipcRenderer.invoke("updates:install"),
  onUpdateStatus: (callback: (status: UpdateStatus) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, status: UpdateStatus) => callback(status);
    ipcRenderer.on("updates:status", listener);
    return () => ipcRenderer.removeListener("updates:status", listener);
  },
  chooseFile: (kind: "executable" | "icon") => ipcRenderer.invoke("dialog:choose-file", kind),
  addItem: (request: AddItemRequest) => ipcRenderer.invoke("library:add-item", request),
  launchItem: (kind: LibraryKind, executable: string) =>
    ipcRenderer.invoke("item:launch", kind, executable),
  openFolder: (executable: string) => ipcRenderer.invoke("item:open-folder", executable),
  resolveIcon: (iconPath: string) => ipcRenderer.invoke("icon:resolve", iconPath),
};

contextBridge.exposeInMainWorld("gachaHub", api);
