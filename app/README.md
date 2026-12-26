# Gacha Hub desktop app

Gacha Hub is a Windows desktop library for organizing and launching gacha games and their companion launchers. It keeps the Quarto version's dark dashboard, neon accents, icon-derived tile colors, subtle background motion, and keyboard and reduced-motion behavior.

## Install the development tools

You need Windows 10 or later, Node.js 22.12 or later, and pnpm 11.25.0. Visual Studio Code and Git are recommended for editing and cloning the repository.

1. Install the current **LTS** release of [Node.js](https://nodejs.org/en/download/) with the Windows Installer (`.msi`). It installs npm too. Restart VS Code after installation so its terminal picks up the new PATH.
2. In a new PowerShell terminal, install the pnpm version pinned by this project:

   ```powershell
   npm install --global pnpm@11.25.0
   ```

3. If you need them, install [Visual Studio Code](https://code.visualstudio.com/Download) and [Git for Windows](https://git-scm.com/download/win).
4. Confirm the tools are available:

   ```powershell
   node --version
   pnpm --version
   git --version
   ```

Node.js 22.12 or newer satisfies the app's toolchain requirement. The Node.js download page offers a newer LTS release; that works too.

## Get the project and run it

If you have not cloned the repository yet:

```powershell
git clone https://github.com/FPC3000/Gacha-Hub.git
cd Gacha-Hub\app
```

If you already have the repository, open its `app/` folder in VS Code and open a terminal there. Then install the project dependencies and start the desktop app:

```powershell
pnpm install
pnpm dev
```

On the first launch, Electron downloads its Windows runtime. Internet access to the Electron download host is needed for that first launch. Later launches use the downloaded runtime.

## Commands

Run these commands from `app/`:

```powershell
pnpm dev          # Start the Vite renderer and Electron window
pnpm typecheck    # Check TypeScript without producing output
pnpm build        # Build the desktop app files
pnpm package:win  # Build a Windows NSIS installer into release/
```

The installer is written to `release/Gacha Hub Setup 1.1.0.exe`. After installing it, you can launch Gacha Hub from the Start menu; Node.js and pnpm are only needed for development and packaging.

## Automatic updates

Installed builds check the public GitHub Releases page when they start. When a newer stable release is available, Gacha Hub downloads it in the background. Open **Settings** to see progress and choose **Restart and install** after the download finishes. Development builds do not check for updates.

The update feed uses public releases for `FPC3000/Gacha-Hub`, so the repository and its Releases page must be publicly accessible to installed copies. The current app version is **1.1.0**. The previously built **1.0.0** installer has no updater code; install 1.1.0 once manually before later releases can update themselves.

After the `1.1.0` source changes are committed and pushed, publish this first updater-enabled release by pushing its matching tag:

```powershell
git tag v1.1.0
git push origin v1.1.0
```

For each later release, update `version` in `package.json`, commit and push the change, then push a matching version tag. For example, after setting the app version to `1.1.1`:

```powershell
git tag v1.1.1
git push origin v1.1.1
```

The GitHub Actions workflow in `.github/workflows/release-windows.yml` builds the Windows NSIS installer and its update metadata, creates a draft GitHub Release, uploads the installer, blockmap, and `latest.yml`, then publishes the release. Creating the release before uploading keeps parallel uploads from racing to create the same release. Installed copies read `latest.yml` to find later versions. The tag must match the app version. To repair an incomplete existing release, use **Actions → Publish Windows release → Run workflow**, select the `master` branch, and enter its existing tag (for example, `v1.1.0`).

If an update check says **Cannot find latest.yml in the latest release artifacts**, open the latest GitHub Release and check that it includes `latest.yml`, the setup `.exe`, and its `.blockmap`. A release is incomplete if any of these are missing. Rebuild and upload all three files to that release before relying on its updater feed.

## Organize your library

The first launch copies the starter library from `resources/default-data.json`. It includes the entries and icons from the archived Quarto app. The executable paths are the paths from the original setup, so edit an entry or add it again if a game is on another drive or has moved.

Use the **Games** and **Launchers** tabs to launch an entry, add one, open its containing folder, reorder it, or remove it from the library. Adding an item copies its icon into Electron's per-user data folder. Removing an item leaves its game or launcher files on disk and removes a custom icon only when no remaining item refers to it.

Open **Settings** from the top bar and choose what the window's close button does. **Quit Gacha Hub** exits the app. **Minimize to system tray** hides the window but keeps Gacha Hub running; click the tray icon to reopen it, or right-click it and choose **Quit Gacha Hub** to exit. The tray preference is saved with the rest of the app settings.

The live library, close preference, and custom icons are stored in Electron's per-user data folder under `%APPDATA%` on Windows. The source copy in `resources/default-data.json` is only used to initialize a fresh profile.

## Source layout

```text
src/
  main/          Electron main process: persistence, dialogs, file access, and launching
  preload/       Narrow typed bridge from the UI to the main process
  components/    Shared library tile and add-item dialog
  data/          Shared TypeScript data and API types
  styles/        Dashboard styles
  App.tsx        Views, library state, status, and dialogs
  main.tsx       Renderer entry point
public/assets/   App logo and starter game/launcher images
  resources/       App icon and starter library copied on first launch
```

The app does not depend on the retired Quarto project. A local reference copy may be kept under `../archive/quarto-local/`; that folder is ignored by Git and is not included in public clones or app releases.
