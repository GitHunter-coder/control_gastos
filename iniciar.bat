@echo off
cd /d "%~dp0"
rem Opcional: set BANXICO_TOKEN=pega_aqui_tu_token
if "%PORT%"=="" set PORT=8080
start "" http://localhost:%PORT%/?v=16
py server.py
pause
