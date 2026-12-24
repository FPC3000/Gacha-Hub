# Gacha Hub

Gacha Hub is a Windows desktop library for organizing and launching gacha games and their companion launchers. The new app uses TypeScript, React, Vite, and Electron. Its visual design and starter library come from the earlier Quarto version.

## Run the desktop app

See [`app/README.md`](app/README.md) for the development setup, commands, and data-storage details. In short, install Node.js and pnpm, then run `pnpm install` and `pnpm dev` from `app/`.

## Project layout

```text
app/                    TypeScript, React, and Electron desktop app
  src/main/             Windows file, launch, and library operations
  src/preload/          Small, explicit API exposed to the UI
  src/components/       Reusable tiles and add-item dialog
  src/data/             Shared library types
  src/styles/           Dark neon dashboard styling
  public/assets/images/ Game, launcher, and app icons
  resources/            Starter library copied on first launch
archive/quarto/         Preserved Quarto and Shiny project
```

The app's library and user-added icons are saved in Electron's per-user data folder. The original Quarto project remains in [`archive/quarto/`](archive/quarto/) for reference.
