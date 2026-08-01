@echo off
title Axon Application Launcher
cls
echo ======================================================================
echo                     AXON - Application Launcher                       
echo ======================================================================
echo.

set "SCRIPT_DIR=%~dp0"
cd /d "%SCRIPT_DIR%"

if not exist "axon.jar" (
    if exist "target\axon.jar" (
        echo [INFO] Copying target\axon.jar to root directory...
        copy "target\axon.jar" "axon.jar" >nul
    ) else (
        echo [WARNING] axon.jar not found! Building project with Maven...
        call mvn clean package
        if errorlevel 1 (
            echo [ERROR] Maven build failed. Exiting.
            pause
            exit /b 1
        )
    )
)

echo [INFO] Opening Axon Web Dashboard at http://localhost:8080...
start "" "http://localhost:8080"

echo [INFO] Starting Axon Application Server...
echo [INFO] Press Ctrl+C in this window to stop the server.
echo.

java -jar "axon.jar"

if errorlevel 1 (
    echo.
    echo [ERROR] Axon server stopped with an error.
    pause
)
