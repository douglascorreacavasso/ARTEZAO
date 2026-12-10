@echo off
setlocal
cd /d "%~dp0"
call PREPARAR_OBSERVADOR.bat
if errorlevel 1 goto fail
set "REPORT=%~1"
if not defined REPORT set "REPORT=%~dp0ARTEZAO_V53_RELATORIO.zip"
if not exist "%REPORT%" goto fail
.venv_visual\Scripts\python.exe ajuste_v55.py "%REPORT%" --out V55_ajustes --steps 140
if errorlevel 1 goto fail
echo Correcao concluida. Resultados em V55_ajustes.
pause
exit /b 0
:fail
echo Falha no preparo ou na correcao. Confira as mensagens.
pause
exit /b 1
