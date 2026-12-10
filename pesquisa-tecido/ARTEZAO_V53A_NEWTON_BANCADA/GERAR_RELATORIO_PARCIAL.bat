@echo off
cd /d "%~dp0"
if not exist .venv_newton\Scripts\python.exe goto erro
.venv_newton\Scripts\python.exe bancada.py --report
if errorlevel 1 goto erro
echo Confira ARTEZAO_V53_RELATORIO.zip.
pause
exit /b 0
:erro
echo Falha ao gerar relatorio.
pause
exit /b 1
