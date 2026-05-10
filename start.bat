@echo off
title 1 Million Checkboxes - Startup

echo ===================================
echo 1 Million Checkboxes - Startup
echo ===================================
echo.

REM Check if Redis is running
redis-cli ping >nul 2>&1
if errorlevel 1 (
    echo [X] Redis is NOT running on localhost:6379
    echo.
    echo QUICK FIX - Choose ONE option:
    echo.
    echo Option 1 - Windows with WSL:
    echo   1. Open PowerShell as Admin
    echo   2. Run: wsl --install -d Ubuntu
    echo   3. In WSL terminal: sudo apt-get update
    echo   4. In WSL terminal: sudo apt-get install redis-server
    echo   5. In WSL terminal: redis-server
    echo.
    echo Option 2 - Direct Windows Download:
    echo   1. Download from: https://github.com/tporadowski/redis/releases
    echo   2. Extract Redis to a folder
    echo   3. Run redis-server.exe from that folder
    echo.
    echo Option 3 - Using Docker:
    echo   1. Install Docker Desktop
    echo   2. Run: docker run -d -p 6379:6379 redis:latest
    echo.
    echo Once Redis is running, run this script again!
    echo.
    pause
    exit /b 1
)

echo [OK] Redis is running!
echo.
echo Starting Node.js server on http://localhost:3000
echo.

cd /d "%~dp0"
node backend/server.js
pause
