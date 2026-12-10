@echo off
cd /d "%~dp0"
call PREPARAR_AMBIENTE.bat
if errorlevel 1 goto erro
.venv_newton\Scripts\python.exe bancada.py
if errorlevel 1 goto erro
.venv_newton\Scripts\python.exe observador.py
if errorlevel 1 goto erro
echo Envie tambem ARTEZAO_V53B_AUDITORIA.zip.
echo Bancada concluida. Envie ARTEZAO_V53_RELATORIO.zip.
pause
exit /b 0
:erro
echo Falha: confira as mensagens. Checkpoints preservados.
pause
exit /b 1
