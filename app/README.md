# Gacha Hub desktop app

Gacha Hub keeps a personal library of games and launchers in a Windows desktop window. The React interface carries over the Quarto dashboard's dark palette, neon accents, icon-derived tile colors, subtle background motion, and keyboard and reduced-motion behavior.

## Requirements

- Windows 10 or later
- Node.js 22.12 or later
- pnpm 10 or later

Install Node.js from the official installer, then enable pnpm with Corepack (`corepack enable`). From this folder, install dependencies and start the development app:

```powershell
pnpm install
pnpm dev
```

Electron downloads its Windows runtime the first time it is launched, so that first launch needs access to the Electron download host.

## Common commands

```powershell
pnpm dev          # Start the Vite renderer and Electron window
pnpm typecheck    # Check TypeScript without producing output
pnpm build        # Build the desktop app files
pnpm package:win  # Build a Windows installer into release/
```

## Library and icons

The first launch copies the starter library from `resources/default-data.json`. It includes the entries and icons from the archived Quarto app. The paths in that starter data are the paths from the original setup, so edit an entry or add it again if an executable has moved or is on another drive.

The live library is saved in Electron's per-user data folder under `%APPDATA%` on Windows. New icon files are copied there too, so adding an item does not modify the source tree. Removing a library item leaves the executable alone and deletes a user-added icon only if no remaining item refers to it.

Games launch with a Windows administrator permission prompt, matching the old dashboard behavior. Launchers start normally. The folder control opens the executable's containing folder.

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
public/assets/   Packaged app logo and starter game/launcher images
  resources/       App icon and starter library copied on first launch
```

The previous Quarto project remains in `../archive/quarto/` as a reference.
