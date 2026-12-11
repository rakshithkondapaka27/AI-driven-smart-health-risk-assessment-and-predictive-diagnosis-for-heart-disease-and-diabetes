@echo off
echo Starting Health AI Application...
echo.

:: Check if .venv exists
if exist ".venv\Scripts\python.exe" (
    echo Virtual environment found, activating...
    ".venv\Scripts\python.exe" -m streamlit run App\heart_app.py
) else (
    echo.
    echo ERROR: Virtual environment not found!
    echo Please ensure you run this script from the project root.
    echo.
    pause
    exit /b 1
)

pause
