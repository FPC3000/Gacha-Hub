# Test Results

Run date: 2026-12-21

## Commands

```powershell
& $PythonPath -m unittest discover -s tests -v
& $PythonPath -m py_compile app.py
$env:QUARTO_PYTHON = $PythonPath
quarto render main.qmd
```

`$PythonPath` was the interpreter configured for this project: Python 3.14.7.

## Results

- Unit tests: **3 passed, 0 failed**.
  - Library collections have the expected fields and every icon path resolves to the correct asset folder.
  - Pointer background handling is passive and frame-throttled.
  - The stylesheet no longer defines the continuous gradient animation and retains reduced-motion handling.
- `app.py` syntax compilation: **passed**.
- Quarto render: **passed**; regenerated `app.py` and `main.html`.
- The render emitted Python 3.14 deprecation warnings from Quarto's Jupyter launcher on the initial run. The final render completed without those warnings.

These checks do not launch game executables or reproduce the intermittent visual issue in a live browser.
