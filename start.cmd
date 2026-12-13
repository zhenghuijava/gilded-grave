@echo off
setlocal
cd /d "%~dp0"
title GILDED GRAVE - 鎏金墓穴
node launch.js
if errorlevel 1 pause
endlocal
