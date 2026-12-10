@echo off
cd /d "%~dp0"
call PREPARAR_AMBIENTE.bat
if errorlevel 1 goto erro
.venv_newton\Scripts\python.exe bancada.py --smoke
if errorlevel 1 goto erro
.venv_newton\Scripts\python.exe observador.py --smoke
if errorlevel 1 goto erro
echo Envie tambem ARTEZAO_V53B_AUDITORIA.zip.
echo Teste concluido. Envie ARTEZAO_V53_RELATORIO_TESTE.zip.
pause
exit /b 0
:erro
echo Falha: confira as mensagens. Nao ha fallback silencioso para CPU.
pause
exit /b 1
