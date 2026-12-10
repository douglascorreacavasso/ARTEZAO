@echo off
REM Laço automático da camiseta (V45). Deixe rodando; Ctrl+C para parar. Retoma sozinho de onde parou.
cd /d "%~dp0"
node laco-v45.mjs %*
pause
