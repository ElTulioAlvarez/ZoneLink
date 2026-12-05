@echo off
setlocal
set "NODE_OPTIONS="
set "NODE_PATH="
set "WS_NO_BUFFER_UTIL=1"
set "WS_NO_UTF_8_VALIDATE=1"
"%~dp0runtime\node\node.exe" "%~dp0start.mjs"
if errorlevel 1 pause
