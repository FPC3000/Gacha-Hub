# Project guidance

## Repository layout

- `app/` is the source workspace for the new desktop app.
- `archive/quarto/` preserves the previous Quarto and Shiny project as a reference.
- Do not edit generated Quarto output in `archive/quarto/_build/`.

## New app direction

- Use TypeScript, React, Vite, and Electron for the Windows desktop app.
- Keep presentation in reusable React components and CSS under `app/src/`.
- Keep game and launcher images in `app/public/assets/images/games/` and `app/public/assets/images/launchers/`.
- Migrate the current data and visual styling from `archive/quarto/assets/` deliberately; preserve tile, placeholder, hover, keyboard focus, and reduced-motion behavior.
- Keep Windows executable launching in the Electron main process or a narrowly scoped preload API. Do not expose unrestricted Node APIs to the renderer.
- Keep app-specific scripts and setup instructions inside `app/` and document requirements there.

## GitHub repository

Keep this repository root as the GitHub project root. Preserve the Quarto project under `archive/quarto/` rather than removing it or creating a nested Git repository.
