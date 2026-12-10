@echo off
title Varredura 50 mil - camiseta
cd /d "%~dp0..\.."
rem Roda 50.000 combinacoes da "estrela de 8 vincos" usando quase todos os nucleos do PC.
rem Pode fechar e abrir de novo: continua de onde parou.
set /a PARTES=%NUMBER_OF_PROCESSORS%-1
if %PARTES% LSS 1 set PARTES=1
set /a ULT=%PARTES%-1
echo Abrindo %PARTES% simuladores em paralelo...
for /L %%p in (0,1,%ULT%) do start "Varredura parte %%p" /min node tools\laco\laco-v48.mjs --n 50000 --parte %%p --de %PARTES%
echo.
echo Os simuladores estao minimizados na barra de tarefas.
echo Para ver as fotos das mais diferentes a qualquer momento, rode VER_RESULTADOS.bat
pause
