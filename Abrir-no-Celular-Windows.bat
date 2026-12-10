@echo off
title Artezao no celular
cd /d "%~dp0"
echo Deixe esta janela aberta. No celular, conectado no mesmo Wi-Fi, abra o endereco mostrado abaixo.
where python >nul 2>nul && ( python servidor.py --lan & exit /b )
where py >nul 2>nul && ( py servidor.py --lan & exit /b )
where node >nul 2>nul && ( node tools\servidor.mjs --lan & exit /b )
echo Precisa de Python ou Node para servir ao celular.
pause
