# New app workspace

This folder is the home for the replacement desktop app. The proposed stack is TypeScript, React, Vite, and Electron: TypeScript and React are well supported in VSCode, CSS can carry over the existing visual design, and Electron can provide a controlled Windows integration for launching executables.

## Planned layout

```text
app/
  public/assets/images/
    games/       Game icons
    launchers/   Launcher icons
  scripts/       App maintenance and packaging scripts
  src/
    components/  Shared tiles, grids, controls, and status UI
    data/        App data access and validation
    styles/      Ported visual system and page styles
```

This is a directory scaffold only. The Quarto implementation and original assets remain in `../archive/quarto/`. When implementation starts, migrate assets and data from there, then add the package manifest and Electron/Vite configuration in this folder.

## Visual migration

Port `../archive/quarto/assets/css/gacha.css` and `../archive/quarto/assets/js/background.js` into this app in small pieces. Preserve the existing dark palette, tile styling, icon-derived accents, placeholder, hover and keyboard-focus states, and reduced-motion handling. Keep image paths relative to `public/` so the app can serve them consistently.
