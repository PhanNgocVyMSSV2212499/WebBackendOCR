@echo off
chcp 65001 >nul
title Setup Full Database Schema
color 0A

echo.
echo ========================================
echo   SETUP FULL DATABASE SCHEMA
echo ========================================
echo.

echo Step 1: Running SQL script...
echo.
sqlcmd -S localhost -d OCR_Book_Manager -E -i reset_database_full.sql -f 65001

if %ERRORLEVEL% NEQ 0 (
    echo.
    color 0C
    echo ❌ SQL script failed!
    pause
    exit /b 1
)

echo.
echo Step 2: Hashing passwords...
echo.
node hash_passwords_full.js

if %ERRORLEVEL% NEQ 0 (
    echo.
    color 0C
    echo ❌ Password hashing failed!
    pause
    exit /b 1
)

echo.
color 0A
echo ✅ ========================================
echo ✅   SETUP COMPLETE!
echo ✅ ========================================
echo.
echo 🎉 Database schema with full relationships ready!
echo.
echo 📋 Demo Accounts:
echo   📧 admin@example.com  🔑 admin123  (Admin)
echo   📧 editor@example.com 🔑 user123   (Editor)  
echo   📧 user@example.com   🔑 user123   (User)
echo.
echo 🚀 Start server: node server.js
echo.
pause
