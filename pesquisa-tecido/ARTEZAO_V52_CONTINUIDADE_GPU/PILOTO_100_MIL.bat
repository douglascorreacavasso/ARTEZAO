@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title ARTEZAO V52 - Piloto GPU 100 mil
call PREPARAR_AMBIENTE.bat
if errorlevel 1 goto fail
".venv\Scripts\python.exe" -u busca.py --cycles 100000
if errorlevel 1 goto fail
echo Veja ARTEZAO_V52_RELATORIO_FINAL.zip. Meta piloto: 100000.
echo Para continuar ate 100 milhoes, use EXECUTAR_100_MILHOES.bat.
pause
exit /b 0
:fail
echo Falha. Preserve V52_progresso e consulte a mensagem acima.
pause
exit /b 1
