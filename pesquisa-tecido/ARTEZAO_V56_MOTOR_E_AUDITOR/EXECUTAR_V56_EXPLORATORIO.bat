@echo off
cd /d "%~dp0"
call PREPARAR_OBSERVADOR.bat
if errorlevel 1 goto fail
.venv_visual\Scripts\python.exe -c "import numba"
if errorlevel 1 .venv_visual\Scripts\python.exe -m pip install --disable-pip-version-check numba
if errorlevel 1 goto fail
.venv_visual\Scripts\python.exe pinca_v56.py --video-mold --refine --attempts 6 --explore --out V56_exploratorio
if errorlevel 1 goto fail
pause
exit /b 0
:fail
echo Falha. Confira a mensagem e preserve os checkpoints.
pause
exit /b 1
