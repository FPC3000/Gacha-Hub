# Gacha Hub

Gacha Hub is a Windows desktop app for organizing and launching gacha games and their companion launchers. It uses TypeScript, React, Vite, and Electron, with its visual design and starter library based on the earlier Quarto version.

## Get started

Install the current LTS release of [Node.js](https://nodejs.org/en/download/) and then install the project-pinned pnpm version with `npm install --global pnpm@11.25.0`. Open `app/` in VS Code and run:

```powershell
pnpm install
pnpm dev
```

The first launch downloads Electron's Windows runtime. See the [app setup guide](app/README.md) for the full instructions, troubleshooting, packaging, library storage, and Windows administrator behavior.

## Project layout

```text
app/                    TypeScript, React, and Electron desktop app
  src/main/             Windows file, launch, and library operations
  src/preload/          Small, explicit API exposed to the UI
  src/components/       Reusable tiles and add-item dialog
  src/data/             Shared library types
  src/styles/           Dark neon dashboard styling
  public/assets/images/ Game, launcher, and app icons
  resources/            App icon and starter library
archive/quarto/         Preserved Quarto and Shiny project
```

The app's live library, settings, and user-added icons are saved in Electron's per-user data folder. The Settings menu lets you choose whether closing the window quits Gacha Hub or leaves it running in the system tray, and it shows update status. Published releases update through GitHub Releases. See [app/README.md](app/README.md) for the install and release steps. The original Quarto project remains in [`archive/quarto/`](archive/quarto/) for reference.
