@echo off
setlocal
cd /d "%~dp0"

rem Render the latest Quarto source into the Shiny app files.
set "QUARTO_PYTHON=C:\Users\filip\AppData\Local\Python\pythoncore-3.14-64\python.exe"
quarto render main.qmd
if errorlevel 1 (
    echo Quarto render failed.
    pause
    exit /b 1
)

set "PYTHON=C:\Users\filip\AppData\Local\Python\pythoncore-3.14-64\python.exe"
if not exist "%PYTHON%" (
    echo Python was not found at the interpreter configured for this project.
    pause
    exit /b 1
)

rem Run the server and its window watcher without leaving a console behind.
start "" /b powershell -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "%~dp0scripts\lock_hub_window.ps1" -PythonPath "%PYTHON%"
endlocal

