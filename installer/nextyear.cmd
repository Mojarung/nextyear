@echo off
"%~dp0..\runtime\node.exe" "%~dp0..\cli.js" %*
exit /b %errorlevel
