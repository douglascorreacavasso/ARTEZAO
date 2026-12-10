@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title ARTEZAO V51.2 - Busca GPU 100 milhoes
call PREPARAR_AMBIENTE.bat
if errorlevel 1 goto fail
".venv\Scripts\python.exe" -u busca.py %*
if errorlevel 1 goto fail
echo Execucao encerrada. Veja o ZIP final ou parcial nesta pasta.
pause
exit /b 0
:fail
echo Execucao falhou. Confira a mensagem acima e eventual checkpoint/relatorio parcial.
pause
exit /b 1
