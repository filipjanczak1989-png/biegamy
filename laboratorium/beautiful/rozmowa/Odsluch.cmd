@echo off
setlocal
cd /d "%~dp0"
set "ANTHROPIC_API_KEY="
set "WIESLAW_LAB_PLATNE="
set "RUNTIME=node"
if exist "win-x64\node.exe" set "RUNTIME=%~dp0win-x64\node.exe"
"%RUNTIME%" -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)"
if errorlevel 1 (
 echo Rozpakuj caly pakiet Windows x64 lub zainstaluj Node.js 24 LTS.
 pause
 exit /b 1
)
"%RUNTIME%" server.mjs --local --open
if errorlevel 1 pause
