# Project guidance

## Repository layout

- `app/` is the active TypeScript, React, Vite, and Electron app.
- The active app is self-contained under `app/`. The retired Quarto project is kept locally under the ignored `archive/quarto-local/` folder and is not part of the public repository.
- Keep the GitHub repository root at this level; do not make a nested repository in `app/`.

## App design and behavior

- Use TypeScript and keep renderer UI under `app/src/`; keep Windows file access, persistence, dialogs, and process launching in `app/src/main/`.
- Expose only named, validated operations through `app/src/preload/`. Keep Electron context isolation, renderer sandboxing, and disabled Node integration enabled.
- Keep game and launcher images in `app/public/assets/images/games/` and `app/public/assets/images/launchers/`. User-added icons belong in Electron's per-user data directory.
- Preserve the shared tile, placeholder, hover, keyboard focus, icon accent, and reduced-motion behavior across Games and Launchers.
- Keep library updates on disk and avoid deleting a user icon still referenced by another item.
- Keep user preferences in Electron's per-user data folder. The close-to-tray option must retain a tray menu command that fully quits the app.
- When changing window lifecycle behavior, make sure the app still exits cleanly on explicit quit and Windows shutdown/restart.
- Auto-updates must only be configured for packaged builds and must use the public GitHub Releases feed. Release tags must match `app/package.json`'s version.
- Windows executable launching and folder opening are platform-specific.

## Change workflow

- Update `app/README.md` and the root `README.md` when setup, behavior, or folder structure changes.
- Keep comments focused on reasoning or behavior that may not be obvious from the code.
- Run `pnpm typecheck` and `pnpm build` from `app/` after source changes when the dependencies are available.
- Do not add the local `archive/quarto-local/` reference copy to Git.
