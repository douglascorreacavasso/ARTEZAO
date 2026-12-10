@echo off
setlocal
cd /d "%~dp0"
if exist ".venv_newton\Scripts\python.exe" goto check
where py >nul 2>&1
if errorlevel 1 goto python
py -3 -m venv .venv_newton
if not errorlevel 1 goto check
:python
python -m venv .venv_newton
if errorlevel 1 exit /b 1
:check
set "P=.venv_newton\Scripts\python.exe"
"%P%" -m pip --version >nul 2>&1
if errorlevel 1 (
  echo Ambiente pip corrompido. Feche outros executores e renomeie .venv_newton para .venv_newton_backup.
  exit /b 1
)
"%P%" -c "import importlib.metadata as m; import newton, warp, numpy, matplotlib, PIL, scipy; assert m.version('newton')=='1.8.0'" >nul 2>&1
if not errorlevel 1 exit /b 0
"%P%" -m pip install --disable-pip-version-check "newton==1.8.0" "warp-lang==1.17.0" numpy matplotlib pillow scipy
if errorlevel 1 exit /b 1
"%P%" -m pip check
exit /b %errorlevel%
