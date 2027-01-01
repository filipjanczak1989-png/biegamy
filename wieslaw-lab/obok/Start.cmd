@echo off
rem Wieslaw obok uruchomionego One. Symulator, bez kosztow, na poczatku wylaczony.
rem Uzycie: Start.cmd --one http://127.0.0.1:PORT
cd /d "%~dp0"
node --version >nul 2>nul || (echo Potrzebny Node 24. & pause & exit /b 1)
node uruchom.mjs %*
pause
