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
rem Usluga dla One: slucha na lokalnym potoku, bez portu sieciowego. Dane w %LOCALAPPDATA%\BiegaMy\Wieslaw. Zatrzymanie: Ctrl+C.
set "POTOK=\\.\pipe\biegamy-wieslaw"
if not "%BM_POMOCNIK_GNIAZDO%"=="" set "POTOK=%BM_POMOCNIK_GNIAZDO%"
node usluga.mjs "%POTOK%" --katalog "%LOCALAPPDATA%\BiegaMy\Wieslaw" %*
if errorlevel 1 pause
