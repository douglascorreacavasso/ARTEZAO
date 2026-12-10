@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title ARTEZAO V51.2 - Teste GPU
call PREPARAR_AMBIENTE.bat
if errorlevel 1 goto fail
".venv\Scripts\python.exe" -u busca.py --cycles 256 --out TESTE --fresh
if errorlevel 1 goto fail
echo Veja TESTE\ARTEZAO_V51_RELATORIO_FINAL.zip
pause
exit /b 0
:fail
echo Falha no teste. Confira o erro acima.
pause
exit /b 1
