@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (echo Instale Python 3.11 ou 3.12 e tente novamente.& pause & exit /b 1)
if not exist .venv\Scripts\python.exe py -3 -m venv .venv
if errorlevel 1 goto erro
.venv\Scripts\python.exe -m pip install -r requirements.txt
if errorlevel 1 goto erro
.venv\Scripts\python.exe v59.py
if errorlevel 1 goto erro
.venv\Scripts\python.exe diagnostico_contorno.py
if errorlevel 1 goto erro
.venv\Scripts\python.exe verificar_v59.py
if errorlevel 1 goto erro
echo Resultados em v59_resultados e arquivos PNG/CSV/JSON desta pasta.
pause
exit /b 0
:erro
echo Falha na execucao. Confira a mensagem acima.
pause
exit /b 1
