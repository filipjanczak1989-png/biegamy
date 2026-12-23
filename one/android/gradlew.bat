@echo off
node "%~dp0build.mjs" %*
exit /b %errorlevel%
