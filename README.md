# Gacha-Hub

A local Windows dashboard for launching games and their companion launchers. The interface is built with Quarto and Shiny for Python; the library entries live in JSON.

## Start the app

Double-click [`START_GACHA_HUB.bat`](START_GACHA_HUB.bat) in the project root. It renders `main.qmd`, starts the local Shiny server, and opens the dashboard in the default browser. The server closes when the dashboard window closes.

The batch file currently points to the Python interpreter configured for this workspace. If Python is installed elsewhere, update the `PYTHON` path in the batch file. Quarto must also be installed and available on `PATH`.

## Project layout

```text
START_GACHA_HUB.bat       Main entry point
scripts/
  lock_hub_window.ps1     Starts/stops the server and sizes the browser window
main.qmd                  Editable dashboard source
assets/
  data/data.json          Games and launcher entries
  images/games/           Game icon images
  images/launchers/       Launcher icon images
  css/gacha.css           Dashboard appearance
  js/background.js        Background pointer effect
_build/                   Generated Quarto output; do not edit directly
  app.py
  main.html
  main.quarto_ipynb
  main_files/
```

## Data format

Each item in `assets/data/data.json` has a display name, an executable path, and a project-relative icon path:

```json
{
  "name": "Example",
  "launch": "E:/Apps/Example/Example.exe",
  "icon": "./assets/images/games/example.png"
}
```

Games belong in the `games` array and use `assets/images/games/`. Launchers belong in the `launchers` array and use `assets/images/launchers/`. The dashboard’s add flow places uploaded icons in the matching folder and removes an unused icon when its game is removed.

## Editing and rendering

Edit `main.qmd`, `assets/css/gacha.css`, `assets/js/background.js`, or `assets/data/data.json`. Quarto writes generated files to `_build/`, which is ignored by Git so the repository stays focused on editable source and assets. Run the root batch file to render and launch the app. To render without launching it, run `quarto render main.qmd` from the project directory with `QUARTO_PYTHON` set to the Python interpreter that has the project dependencies installed.

The Python environment needs Quarto-compatible Jupyter support, Shiny for Python, and Pillow. Use the same interpreter for Quarto rendering and the Shiny server.

## Checks

Run the dependency-free project checks with the configured Python interpreter:

```powershell
& $PythonPath -m unittest discover -s tests -v
$env:QUARTO_PYTHON = $PythonPath
quarto render main.qmd
```

The test cases validate library data and icon paths, plus the browser background behavior and reduced-motion styling. The latest run is recorded in [`TEST_RESULTS.md`](TEST_RESULTS.md).
