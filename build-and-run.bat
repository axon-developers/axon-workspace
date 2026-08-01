@echo off
title Axon Build & Launcher
cls
echo ======================================================================
echo                  AXON - Full Build & Launcher                         
echo ======================================================================
echo.

set "SCRIPT_DIR=%~dp0"
cd /d "%SCRIPT_DIR%"

echo [INFO] Running Maven build and packaging frontend & backend...
call mvn clean package
if errorlevel 1 (
    echo.
    echo [ERROR] Build failed! Please check error messages above.
    pause
    exit /b 1
)

echo.
echo [INFO] Opening Axon Web Dashboard at http://localhost:8080...
start "" "http://localhost:8080"

echo [INFO] Launching Axon Server...
echo [INFO] Press Ctrl+C in this window to stop the server.
echo.

java -jar "axon.jar"

if errorlevel 1 (
    echo.
    echo [ERROR] Axon server stopped with an error.
    pause
)
