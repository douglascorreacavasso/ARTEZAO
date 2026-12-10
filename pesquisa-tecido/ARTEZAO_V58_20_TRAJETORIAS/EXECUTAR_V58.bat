@echo off
setlocal
cd /d "%~dp0"
if not exist .venv\Scripts\python.exe py -3 -m venv .venv
if errorlevel 1 goto fail
.venv\Scripts\python.exe -m pip install numpy scipy pillow numba
if errorlevel 1 goto fail
.venv\Scripts\python.exe v58.py
if errorlevel 1 goto fail
.venv\Scripts\python.exe verificar_v58.py
if errorlevel 1 goto fail
echo Concluido.
pause
exit /b 0
:fail
echo Falha. Confira a mensagem acima.
pause
exit /b 1
