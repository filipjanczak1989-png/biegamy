@echo off
cd /d "%~dp0.." || exit /b 1
where node.exe >nul 2>nul || (echo Brak Node.js 24.12.0 & pause & exit /b 1)
node one/klik.mjs
if errorlevel 1 pause
