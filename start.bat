@echo off
rem Start the money-app local server (all messages are shown by serve.ps1)
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1"
pause
