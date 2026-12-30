@echo off
setlocal
cd /d "%~dp0"
rem Proba glosu bez sprzetu: atrapy mikrofonu i lektora, baza w pamieci.
set ANTHROPIC_API_KEY=
set WIESLAW_LAB_PLATNE=
node serwer.mjs --open --proba --widok technika
if errorlevel 1 pause
