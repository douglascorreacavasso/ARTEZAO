@echo off
cd /d "%~dp0"
call PREPARAR_OBSERVADOR.bat
if errorlevel 1 goto erro
if "%~1"=="" (
 .venv_visual\Scripts\python.exe observador.py
) else (
 .venv_visual\Scripts\python.exe observador.py --images %*
)
if errorlevel 1 goto erro
echo Envie ARTEZAO_V53B_AUDITORIA.zip.
pause
exit /b 0
:erro
echo Falha. Para comparar imagens, arraste arquivos PNG sobre este BAT.
pause
exit /b 1
