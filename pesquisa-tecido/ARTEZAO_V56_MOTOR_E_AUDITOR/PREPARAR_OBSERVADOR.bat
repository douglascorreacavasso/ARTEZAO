@echo off
cd /d "%~dp0"
if exist .venv_visual\Scripts\python.exe goto check
py -3 -m venv .venv_visual
if not errorlevel 1 goto check
python -m venv .venv_visual
if errorlevel 1 exit /b 1
:check
.venv_visual\Scripts\python.exe -c "import numpy, scipy, PIL, matplotlib" >nul 2>&1
if not errorlevel 1 exit /b 0
.venv_visual\Scripts\python.exe -m pip install --disable-pip-version-check numpy scipy pillow matplotlib
exit /b %errorlevel%
