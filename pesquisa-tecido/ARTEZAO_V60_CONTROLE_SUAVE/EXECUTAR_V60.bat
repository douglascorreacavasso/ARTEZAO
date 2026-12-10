@echo off
setlocal
cd /d "%~dp0"
set OPENBLAS_NUM_THREADS=1
set OMP_NUM_THREADS=1
if not exist .venv\Scripts\python.exe py -3 -m venv .venv
if errorlevel 1 goto erro
.venv\Scripts\python.exe -m pip install numpy scipy pillow opencv-python numba
if errorlevel 1 goto erro
.venv\Scripts\python.exe v60.py
if errorlevel 1 goto erro
echo Concluido.
pause
exit /b 0
:erro
echo Falha. Confira a mensagem acima.
pause
exit /b 1
