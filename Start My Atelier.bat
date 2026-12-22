@echo off
title My Atelier Launcher
cd /d "%~dp0"

:: Check if My Atelier server is already running on port 8765
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:8765/api/health' -TimeoutSec 1; exit 0 } catch { exit 1 }"
if %errorlevel%==0 (
  echo My Atelier is already running! Opening browser...
  start "" "http://localhost:8765"
  exit /b 0
)

echo Starting My Atelier server for PC + Phone (same Wi-Fi)...
start /b "" pythonw "%~dp0server.py"
if errorlevel 1 (
  start /min "" python "%~dp0server.py"
)

timeout /t 2 /nobreak >nul
start "" "http://localhost:8765"
exit /b 0
