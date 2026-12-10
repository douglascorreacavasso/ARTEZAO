@echo off
setlocal
cd /d "%~dp0"
call PREPARAR_OBSERVADOR.bat
if errorlevel 1 goto fail
if "%~1"=="" (
  echo Arraste uma pasta de quadros ordenados 288x540 ou ROI 288x278 para este BAT.
  echo Por padrao usa a referencia espiral. Para outras tecnicas use --technique na linha de comando Python.
  pause
  exit /b 2
)
".venv_visual\Scripts\python.exe" observador_temporal.py --images "%~1"
if errorlevel 1 goto fail
pause
exit /b 0
:fail
echo Falha na auditoria. Confira as mensagens.
pause
exit /b 1
