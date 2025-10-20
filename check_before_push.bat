@echo off
echo ========================================
echo   KIEM TRA TRUOC KHI PUSH LEN GITHUB
echo ========================================
echo.

echo [1] Kiem tra file .env...
if exist .env (
    echo    [WARNING] File .env ton tai - Kiem tra .gitignore!
    findstr /C:".env" .gitignore >nul
    if errorlevel 1 (
        echo    [ERROR] .env CHUA duoc them vao .gitignore!
        echo    Them dong ".env" vao file .gitignore NGAY!
        pause
        exit /b 1
    ) else (
        echo    [OK] .env da duoc ignore
    )
) else (
    echo    [WARNING] Khong tim thay .env - Dam bao da tao .env.example
)
echo.

echo [2] Kiem tra .env.example...
if exist .env.example (
    echo    [OK] .env.example da ton tai
) else (
    echo    [ERROR] Chua co .env.example!
    echo    Tao file .env.example tu .env (xoa password truoc)
    pause
    exit /b 1
)
echo.

echo [3] Kiem tra node_modules...
if exist node_modules (
    findstr /C:"node_modules" .gitignore >nul
    if errorlevel 1 (
        echo    [ERROR] node_modules CHUA duoc ignore!
        pause
        exit /b 1
    ) else (
        echo    [OK] node_modules da duoc ignore
    )
) else (
    echo    [WARNING] Khong tim thay node_modules - Chay npm install truoc
)
echo.

echo [4] Kiem tra uploads...
findstr /C:"public/uploads" .gitignore >nul
if errorlevel 1 (
    echo    [WARNING] uploads chua duoc ignore - Them vao .gitignore
) else (
    echo    [OK] uploads da duoc ignore
)
echo.

echo [5] Kiem tra documentation...
if exist README.md (echo    [OK] README.md) else (echo    [ERROR] Thieu README.md)
if exist LICENSE (echo    [OK] LICENSE) else (echo    [WARNING] Thieu LICENSE)
if exist API_DOCUMENTATION.md (echo    [OK] API_DOCUMENTATION.md) else (echo    [WARNING] Thieu API_DOCUMENTATION.md)
echo.

echo [6] Kiem tra Git...
git --version >nul 2>&1
if errorlevel 1 (
    echo    [ERROR] Git chua duoc cai dat!
    echo    Tai Git tai: https://git-scm.com/download/win
    pause
    exit /b 1
) else (
    echo    [OK] Git da duoc cai dat
)
echo.

echo [7] Kiem tra Git repository...
if exist .git (
    echo    [OK] Da khoi tao Git repository
    git remote -v
) else (
    echo    [INFO] Chua khoi tao Git. Chay lenh:
    echo           git init
    echo           git add .
    echo           git commit -m "Initial commit"
)
echo.

echo ========================================
echo   KIEM TRA HOAN TAT
echo ========================================
echo.
echo Neu tat ca [OK], ban co the push len GitHub:
echo.
echo   1. Tao repository tren GitHub
echo   2. git remote add origin [URL]
echo   3. git push -u origin main
echo.
echo Chi tiet xem file: GITHUB_GUIDE.md
echo.
pause
