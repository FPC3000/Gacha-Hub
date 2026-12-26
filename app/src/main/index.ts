import { app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, shell, Tray } from "electron";
import { autoUpdater } from "electron-updater";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { copyFile, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { AddItemRequest, AppSettings, CloseBehavior, LibraryData, LibraryItem, LibraryKind, UpdateStatus } from "../data/types";

const currentDirectory = dirname(fileURLToPath(import.meta.url));
const libraryFile = () => join(app.getPath("userData"), "library.json");
const settingsFile = () => join(app.getPath("userData"), "settings.json");
const userIconRoot = () => join(app.getPath("userData"), "icons");
const validImageExtensions = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".ico"]);
const defaultSettings: AppSettings = { closeBehavior: "quit" };

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let settings: AppSettings = defaultSettings;
let isQuitting = false;
let updateStatus: UpdateStatus = { phase: "idle" };
let updateCheckInFlight = false;
let availableUpdateVersion = "";

function isLibraryKind(value: unknown): value is LibraryKind {
  return value === "game" || value === "launcher";
}

function kindKey(kind: LibraryKind): "games" | "launchers" {
  return kind === "game" ? "games" : "launchers";
}

function validateLibrary(value: unknown): LibraryData {
  if (!value || typeof value !== "object") throw new Error("Library data is missing.");
  const record = value as Record<string, unknown>;

  const readItems = (key: "games" | "launchers"): LibraryItem[] => {
    const items = record[key];
    if (!Array.isArray(items)) throw new Error(`The ${key} list is invalid.`);
    return items.map((item) => {
      if (!item || typeof item !== "object") throw new Error(`A ${key} entry is invalid.`);
      const candidate = item as Record<string, unknown>;
      if (
        typeof candidate.name !== "string" ||
        !candidate.name.trim() ||
        typeof candidate.launch !== "string" ||
        !candidate.launch.trim() ||
        typeof candidate.icon !== "string" ||
        !candidate.icon.trim()
      ) {
        throw new Error(`A ${key} entry is missing its name, executable, or icon.`);
      }
      return {
        name: candidate.name.trim(),
        launch: candidate.launch.trim(),
        icon: candidate.icon.trim().replaceAll("\\", "/"),
      };
    });
  };

  return { games: readItems("games"), launchers: readItems("launchers") };
}

async function writeLibrary(next: LibraryData): Promise<void> {
  const target = libraryFile();
  await mkdir(dirname(target), { recursive: true });
  const temporary = `${target}.${randomUUID()}.tmp`;
  await writeFile(temporary, `${JSON.stringify(next, null, 2)}\n`, "utf8");
  await rename(temporary, target);
}

async function loadLibrary(): Promise<LibraryData> {
  const target = libraryFile();
  if (!existsSync(target)) {
    const defaults = app.isPackaged
      ? join(process.resourcesPath, "default-data.json")
      : join(app.getAppPath(), "resources", "default-data.json");
    const starter = validateLibrary(JSON.parse(await readFile(defaults, "utf8")));
    await writeLibrary(starter);
    return starter;
  }
  return validateLibrary(JSON.parse(await readFile(target, "utf8")));
}

function validateSettings(value: unknown): AppSettings {
  if (!value || typeof value !== "object") return { ...defaultSettings };
  const behavior = (value as Record<string, unknown>).closeBehavior;
  if (behavior !== "quit" && behavior !== "tray") return { ...defaultSettings };
  return { closeBehavior: behavior as CloseBehavior };
}

async function loadSettings(): Promise<AppSettings> {
  const target = settingsFile();
  if (!existsSync(target)) return { ...defaultSettings };
  try {
    return validateSettings(JSON.parse(await readFile(target, "utf8")));
  } catch {
    return { ...defaultSettings };
  }
}

async function saveSettings(input: unknown): Promise<AppSettings> {
  const next = validateSettings(input);
  const target = settingsFile();
  await mkdir(dirname(target), { recursive: true });
  const temporary = `${target}.${randomUUID()}.tmp`;
  await writeFile(temporary, `${JSON.stringify(next, null, 2)}\n`, "utf8");
  await rename(temporary, target);
  settings = next;

  if (settings.closeBehavior === "quit" && tray) {
    tray.destroy();
    tray = null;
  }
  return next;
}

function safeUserIconPath(iconPath: string): string {
  const normalized = iconPath.replaceAll("\\", "/");
  if (!normalized.startsWith("user:images/")) {
    throw new Error("That icon is not in the app's custom icon folder.");
  }
  const suffix = normalized.slice("user:".length);
  const absolutePath = resolve(userIconRoot(), suffix);
  const relativePath = relative(userIconRoot(), absolutePath);
  if (relativePath.startsWith(`..${sep}`) || relativePath === ".." || isAbsolute(relativePath)) {
    throw new Error("The icon path is outside the app's custom icon folder.");
  }
  return absolutePath;
}

async function removeUnusedIcons(previous: LibraryData, next: LibraryData): Promise<void> {
  const stillUsed = new Set([...next.games, ...next.launchers].map((item) => item.icon));
  const removed = [...previous.games, ...previous.launchers]
    .map((item) => item.icon)
    .filter((icon) => icon.startsWith("user:") && !stillUsed.has(icon));

  for (const icon of removed) {
    try {
      await rm(safeUserIconPath(icon), { force: true });
    } catch {
      // Stale or invalid icon paths should never prevent a library update.
    }
  }
}

function resolvePackagedIcon(iconPath: string): string {
  const normalized = iconPath.replaceAll("\\", "/");
  if (!normalized.startsWith("assets/images/")) {
    throw new Error("The built-in icon path is invalid.");
  }
  const iconRoot = app.isPackaged
    ? join(app.getAppPath(), "out", "renderer")
    : join(app.getAppPath(), "public");
  const result = resolve(iconRoot, normalized);
  const relativePath = relative(iconRoot, result);
  if (relativePath.startsWith(`..${sep}`) || relativePath === ".." || isAbsolute(relativePath)) {
    throw new Error("The icon path is outside the app's image folder.");
  }
  return result;
}

function resolveIconPath(iconPath: string): string {
  return iconPath.startsWith("user:")
    ? safeUserIconPath(iconPath)
    : resolvePackagedIcon(iconPath);
}

function toPowerShellEncodedCommand(command: string): string {
  return Buffer.from(command, "utf16le").toString("base64");
}

function showMainWindow(): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    void createWindow();
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function setUpdateStatus(next: UpdateStatus): void {
  updateStatus = next;
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("updates:status", next);
  }
}

/** Keep updater transport details (including response headers) out of the renderer. */
function safeUpdateError(reason: unknown): string {
  const error = reason as { message?: unknown; statusCode?: unknown } | null;
  const message = typeof error?.message === "string" ? error.message : "";
  const statusCode = error?.statusCode;

  if (statusCode === 404 || /\b404\b/.test(message)) {
    return "GitHub did not find a public release feed. Check that the release was published and the repository's Releases page is public.";
  }

  return "Could not check GitHub Releases. Check your connection and try again.";
}

async function checkForUpdates(): Promise<UpdateStatus> {
  if (!app.isPackaged) {
    return { phase: "error", message: "Update checks are available in the installed app." };
  }
  if (updateCheckInFlight || updateStatus.phase === "downloading") return updateStatus;

  updateCheckInFlight = true;
  setUpdateStatus({ phase: "checking" });
  try {
    await autoUpdater.checkForUpdates();
  } catch (reason) {
    setUpdateStatus({ phase: "error", message: safeUpdateError(reason) });
  } finally {
    updateCheckInFlight = false;
  }
  return updateStatus;
}

function configureAutoUpdates(): void {
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = false;

  autoUpdater.on("checking-for-update", () => setUpdateStatus({ phase: "checking" }));
  autoUpdater.on("update-available", (info) => {
    availableUpdateVersion = info.version;
    setUpdateStatus({ phase: "available", version: info.version });
  });
  autoUpdater.on("download-progress", (progress) => {
    setUpdateStatus({
      phase: "downloading",
      version: availableUpdateVersion,
      percent: Math.round(progress.percent),
    });
  });
  autoUpdater.on("update-downloaded", (info) => {
    setUpdateStatus({ phase: "downloaded", version: info.version });
  });
  autoUpdater.on("update-not-available", (info) => {
    setUpdateStatus({ phase: "not-available", version: info.version });
  });
  autoUpdater.on("error", (reason) => {
    setUpdateStatus({ phase: "error", message: safeUpdateError(reason) });
  });
}

function installDownloadedUpdate(): void {
  if (updateStatus.phase !== "downloaded") {
    throw new Error("There is no downloaded update to install.");
  }
  isQuitting = true;
  autoUpdater.quitAndInstall(false, true);
}

function ensureTray(): void {
  if (tray) return;
  const iconPath = app.isPackaged
    ? join(process.resourcesPath, "app.ico")
    : join(app.getAppPath(), "resources", "app.ico");
  const icon = nativeImage.createFromPath(iconPath);
  if (icon.isEmpty()) throw new Error(`Could not load the tray icon: ${iconPath}`);

  tray = new Tray(icon.resize({ width: 16, height: 16 }));
  tray.setToolTip("Gacha Hub");
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: "Open Gacha Hub", click: showMainWindow },
    { type: "separator" },
    { label: "Quit Gacha Hub", click: () => app.quit() },
  ]));
  tray.on("click", showMainWindow);
  tray.on("double-click", showMainWindow);
}

async function launchItem(kind: LibraryKind, executable: string): Promise<void> {
  if (!isLibraryKind(kind) || !isAbsolute(executable) || !existsSync(executable)) {
    throw new Error(`Could not find the selected executable: ${executable}`);
  }

  if (kind === "game") {
    const encodedPath = Buffer.from(executable, "utf8").toString("base64");
    const command = [
      `$path = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${encodedPath}'))`,
      "Start-Process -FilePath $path -WorkingDirectory (Split-Path -LiteralPath $path) -Verb RunAs",
    ].join("; ");
    const child = spawn(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand", toPowerShellEncodedCommand(command)],
      { windowsHide: true, stdio: "ignore" },
    );
    await new Promise<void>((resolvePromise, rejectPromise) => {
      child.once("error", rejectPromise);
      child.once("exit", (code) => {
        if (code === 0) resolvePromise();
        else rejectPromise(new Error("Windows could not start the game. The permission prompt may have been cancelled."));
      });
    });
    return;
  }

  const child = spawn(executable, [], {
    cwd: dirname(executable),
    detached: true,
    stdio: "ignore",
    windowsHide: true,
  });
  await new Promise<void>((resolvePromise, rejectPromise) => {
    child.once("error", rejectPromise);
    child.once("spawn", resolvePromise);
  });
  child.unref();
}

async function addItem(request: AddItemRequest): Promise<LibraryData> {
  if (!request || !isLibraryKind(request.kind)) throw new Error("Choose a game or launcher.");
  const name = request.name.trim();
  const executable = request.launch.trim().replace(/^"(.*)"$/, "$1");
  const iconSource = request.iconSource.trim();
  if (!name || !executable || !iconSource) {
    throw new Error("Enter a name, choose an executable, and choose an icon.");
  }
  if (!isAbsolute(executable) || !existsSync(executable)) {
    throw new Error(`Could not find the executable: ${executable}`);
  }
  if (!isAbsolute(iconSource) || !existsSync(iconSource)) {
    throw new Error("Could not find the selected icon image.");
  }

  const extension = extname(iconSource).toLowerCase();
  if (!validImageExtensions.has(extension)) {
    throw new Error("Choose a PNG, JPG, WEBP, GIF, BMP, or ICO image.");
  }
  if (nativeImage.createFromPath(iconSource).isEmpty()) {
    throw new Error("The selected file could not be read as an image.");
  }

  const kindFolder = request.kind === "game" ? "games" : "launchers";
  const fileName = `${randomUUID()}${extension}`;
  const destination = join(userIconRoot(), "images", kindFolder, fileName);
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(iconSource, destination);

  try {
    const library = await loadLibrary();
    library[kindKey(request.kind)].push({
      name,
      launch: executable,
      icon: `user:images/${kindFolder}/${fileName}`,
    });
    await writeLibrary(library);
    return library;
  } catch (error) {
    await rm(destination, { force: true });
    throw error;
  }
}

async function createWindow(): Promise<void> {
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 720,
    minHeight: 560,
    backgroundColor: "#020307",
    title: "Gacha Hub",
    icon: app.isPackaged
      ? join(app.getAppPath(), "out", "renderer", "assets", "images", "logo.png")
      : join(app.getAppPath(), "public", "assets", "images", "logo.png"),
    webPreferences: {
      preload: join(currentDirectory, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  mainWindow.webContents.on("will-navigate", (event, url) => {
    const localUrl = process.env.ELECTRON_RENDERER_URL;
    if (localUrl && url.startsWith(localUrl)) return;
    if (url.startsWith("file://")) return;
    event.preventDefault();
  });

  mainWindow.on("close", (event) => {
    if (settings.closeBehavior !== "tray" || isQuitting) return;
    event.preventDefault();
    ensureTray();
    mainWindow?.hide();
  });
  mainWindow.on("session-end", () => {
    // Let Windows restart or shut down the app instead of hiding it in the tray.
    isQuitting = true;
  });

  if (process.env.ELECTRON_RENDERER_URL) {
    await mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    await mainWindow.loadFile(join(currentDirectory, "../renderer/index.html"));
  }
}

function registerIpcHandlers(): void {
  ipcMain.handle("library:load", () => loadLibrary());
  ipcMain.handle("library:save", async (_event, input: unknown) => {
    const next = validateLibrary(input);
    const previous = await loadLibrary();
    await writeLibrary(next);
    await removeUnusedIcons(previous, next);
  });
  ipcMain.handle("settings:get", () => settings);
  ipcMain.handle("settings:save", (_event, input: unknown) => saveSettings(input));
  ipcMain.handle("updates:get-status", () => updateStatus);
  ipcMain.handle("updates:check", () => checkForUpdates());
  ipcMain.handle("updates:install", () => installDownloadedUpdate());
  ipcMain.handle("dialog:choose-file", async (_event, kind: unknown) => {
    if (kind !== "executable" && kind !== "icon") throw new Error("Unknown file type.");
    const result = await dialog.showOpenDialog(mainWindow!, {
      title: kind === "executable" ? "Choose a game or launcher executable" : "Choose an icon image",
      properties: ["openFile"],
      filters: kind === "executable"
        ? [{ name: "Windows applications", extensions: ["exe"] }, { name: "All files", extensions: ["*"] }]
        : [{ name: "Image files", extensions: ["png", "jpg", "jpeg", "webp", "gif", "bmp", "ico"] }],
    });
    return result.canceled ? null : result.filePaths[0] ?? null;
  });
  ipcMain.handle("library:add-item", (_event, request: AddItemRequest) => addItem(request));
  ipcMain.handle("item:launch", (_event, kind: LibraryKind, executable: string) => launchItem(kind, executable));
  ipcMain.handle("item:open-folder", async (_event, executable: string) => {
    if (!isAbsolute(executable) || !existsSync(executable)) {
      throw new Error(`Could not find the selected executable: ${executable}`);
    }
    const result = await shell.openPath(dirname(executable));
    if (result) throw new Error(result);
  });
  ipcMain.handle("icon:resolve", async (_event, iconPath: string) => {
    const filePath = resolveIconPath(iconPath);
    const bytes = await readFile(filePath);
    const extension = extname(filePath).toLowerCase();
    const mimeType = extension === ".jpg"
      ? "image/jpeg"
      : extension === ".ico"
        ? "image/x-icon"
        : `image/${extension.slice(1)}`;
    return `data:${mimeType};base64,${bytes.toString("base64")}`;
  });
}

app.whenReady().then(async () => {
  registerIpcHandlers();
  settings = await loadSettings();
  if (app.isPackaged) configureAutoUpdates();
  await createWindow();
  if (app.isPackaged) {
    setTimeout(() => void checkForUpdates(), 1800);
  }
  app.on("activate", () => {
    showMainWindow();
  });
});

app.on("before-quit", () => {
  isQuitting = true;
  tray?.destroy();
  tray = null;
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
