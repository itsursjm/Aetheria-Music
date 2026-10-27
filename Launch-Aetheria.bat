@echo off
title Aetheria Resso Music (Android Edition)
cd /d "%~dp0"
echo ===================================================
echo   Aetheria Resso Music - Android Edition
echo   Full-Screen Vibes ^| Synchronized Lyrics ^| FLAC
echo ===================================================
echo [1/2] Verifying build...
if not exist "dist\index.html" (
    echo Building production bundle...
    call npm.cmd run build
)
echo [2/2] Launching Aetheria Desktop Application...
call npx.cmd electron .
