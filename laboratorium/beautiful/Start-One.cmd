@echo off
setlocal
cd /d "%~dp0"
if not exist "Wieslaw\win-x64\node.exe" exit /b 1
set "NODE=%CD%\Wieslaw\win-x64\node.exe"
set "REPO=%~1"
if not defined REPO set /p "REPO=Katalog roboczy One Beautiful z przygotowanymi zaleznosciami: "
if not exist "%REPO%\one\product-first\director.mjs" exit /b 2
cd /d "%REPO%" || exit /b 2
git merge-base --is-ancestor 288af679cffec530949adbc08f86fe8c434adb20 HEAD || exit /b 3
git diff --quiet 288af679cffec530949adbc08f86fe8c434adb20 -- one || exit /b 4
set "BM_DIRECTOR_HOME=%TEMP%\BiegaMy-UX-%RANDOM%-%RANDOM%"
mkdir "%BM_DIRECTOR_HOME%" || exit /b 5
set "BM_DIRECTOR_OPEN=1"
set "BM_ONE_ALPHA=%CD%\one\alpha\mobile\przyklad.json"
set "ANTHROPIC_API_KEY="
set "WIESLAW_LAB_PLATNE="
"%NODE%" one\product-first\director.mjs
if errorlevel 1 pause
