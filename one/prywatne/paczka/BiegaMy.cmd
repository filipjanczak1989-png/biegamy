@echo off
cd /d "%~dp0"
start "BiegaMy" /min "%~dp0runtime\node.exe" --no-warnings "%~dp0uruchom.mjs"
