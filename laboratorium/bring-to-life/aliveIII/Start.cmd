@echo off
setlocal
cd /d "%~dp0"
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)"
if errorlevel 1 (
 echo Wymagany Node.js 24 LTS lub nowszy.
 pause
 exit /b 1
)
set ANTHROPIC_API_KEY=
node server.mjs --open
if errorlevel 1 pause
