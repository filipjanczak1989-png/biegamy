@echo off
setlocal
cd /d "%~dp0..\.."
if errorlevel 1 exit /b 1
node -e "if(process.versions.node!=='24.12.0')process.exit(1)"
if errorlevel 1 (
  echo Wymagany Node.js 24.12.0.
  exit /b 1
)
set "BM_DIRECTOR_HOME=%LOCALAPPDATA%"
set "BM_DIRECTOR_OPEN=1"
node one/product-first/director.mjs
if errorlevel 1 pause
