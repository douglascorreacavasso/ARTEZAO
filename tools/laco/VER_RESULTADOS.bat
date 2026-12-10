@echo off
cd /d "%~dp0..\.."
node tools\laco\selecionar-v48.mjs --quantas 12 --fotos
start "" "%~dp0VARREDURA.html"
pause
