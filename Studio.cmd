@echo off
setlocal
chdir /d "%~dp0"
set "BM_SIEC="
echo BiegaMy Studio
echo Otworz w przegladarce adres podany pod kodami.
echo Bez kamery i dostepu z sieci. Ctrl+C zatrzymuje serwer.
node ".\czeslaw-next\strefy\serwer.mjs"
if errorlevel 1 pause
