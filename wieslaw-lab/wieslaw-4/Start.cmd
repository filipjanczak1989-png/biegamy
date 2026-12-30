@echo off
setlocal
cd /d "%~dp0"
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)"
if errorlevel 1 (
 echo Wymagany Node.js 22 LTS lub nowszy.
 pause
 exit /b 1
)
rem Symulator: bez klucza, bez sieci, bez kosztow.
set ANTHROPIC_API_KEY=
set WIESLAW_LAB_PLATNE=
node serwer.mjs --open %*
if errorlevel 1 pause
