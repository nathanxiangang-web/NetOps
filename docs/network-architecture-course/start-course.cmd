@echo off
setlocal
cd /d "%~dp0"
py -3 -c "import sys; raise SystemExit(sys.version_info < (3, 10))" 1>nul 2>nul
if not errorlevel 1 (
  py -3 "source\tools\serve.py" "%CD%"
  exit /b
)
where python.exe 1>nul 2>nul
if not errorlevel 1 (
  python -c "import sys; raise SystemExit(sys.version_info < (3, 10))" 1>nul 2>nul
  if not errorlevel 1 (
    python "source\tools\serve.py" "%CD%"
    exit /b
  )
)
echo Python 3.10+ was not found. Opening the offline index in your browser.
echo Some browsers limit sharing progress between local files.
start "" "%CD%\index.html"
