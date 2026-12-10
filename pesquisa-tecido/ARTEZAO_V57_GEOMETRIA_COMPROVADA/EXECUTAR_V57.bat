@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" py -3.11 -m venv .venv
if errorlevel 1 goto erro
".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 goto erro
".venv\Scripts\python.exe" relevo.py
if errorlevel 1 goto erro
".venv\Scripts\python.exe" verificar.py
if errorlevel 1 goto erro
echo Concluido. Resultados na pasta resultados.
pause
exit /b 0
:erro
echo Falha. Verifique a mensagem acima. Requer Python 3.11.
pause
exit /b 1
