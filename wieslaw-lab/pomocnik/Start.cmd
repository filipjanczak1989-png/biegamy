@echo off
setlocal
cd /d "%~dp0"
if exist "%~dp0..\..\win-x64\node.exe" set "PATH=%~dp0..\..\win-x64;%PATH%"
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)"
if errorlevel 1 (
 echo Wymagany Node.js 24 lub nowszy.
 pause
 exit /b 1
)
rem Symulator: bez klucza, bez sieci, bez kosztow.
set ANTHROPIC_API_KEY=
set WIESLAW_LAB_PLATNE=
echo.
echo  1  Pisze i czytam (bez mikrofonu i lektora)
echo  2  Pisze i slucham (lokalny lektor Windows, bez mikrofonu)
echo  3  Mowie i slucham
echo.
set "TRYB=pisze"
set /p WYBOR=Wybierz 1, 2 albo 3 [1]: 
if "%WYBOR%"=="2" set "TRYB=pisze-glos"
if "%WYBOR%"=="3" set "TRYB=rozmowa"
node pokaz.mjs --open --tryb %TRYB% %*
if errorlevel 1 pause
