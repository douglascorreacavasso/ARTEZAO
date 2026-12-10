@echo off
title Artezao
cd /d "%~dp0"
rem 1) executavel pronto (usa o Edge do Windows)
if exist "%~dp0Artezao.exe" ( start "" "%~dp0Artezao.exe" & exit /b )
rem 2) Python
where python >nul 2>nul && ( python servidor.py & exit /b )
where py >nul 2>nul && ( py servidor.py & exit /b )
rem 3) Node
where node >nul 2>nul && ( node tools\servidor.mjs & exit /b )
echo Nao achei Artezao.exe, Python nem Node. Instale o Python (python.org) ou use o instalador em instalador\saida.
pause
