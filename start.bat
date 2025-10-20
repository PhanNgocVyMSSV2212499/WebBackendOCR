@echo off
title WebOCR - Book Management System
color 0A

echo.
echo ========================================
echo   WebOCR - Book Management System
echo ========================================
echo.

cd /d "%~dp0"

echo [INFO] Starting server...
echo.

node server.js

pause
