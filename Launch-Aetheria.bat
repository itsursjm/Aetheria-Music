@echo off
title Aetheria Cloud Music
cd /d "%~dp0"
echo ===================================================
echo   Aetheria Cloud Music - Hi-Res Lossless Player
echo ===================================================
echo [1/2] Checking build status...
if not exist "dist\index.html" (
    echo Building production bundle...
    call npm.cmd run build
)
echo [2/2] Launching Aetheria Desktop Application...
call npx.cmd electron .
