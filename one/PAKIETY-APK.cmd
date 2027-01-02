@echo off
set "pakiety=%~dp0android\.cache\wersje"
if not exist "%pakiety%\" if exist "%~dp0..\WERSJA.txt" set "pakiety=%~dp0..\..\..\android\.cache\wersje"
if exist "%pakiety%\" (start "" "%pakiety%") else (echo Brak lokalnych pakietow APK. & pause)
