@echo off
title BIRD GAME: ORKESTR
cd /d "%~dp0"
set PORT=4173
if exist "dist\index.html" cd /d "%~dp0dist"
where python >nul 2>nul && (
  start "" http://127.0.0.1:%PORT%/
  python -m http.server %PORT% --bind 127.0.0.1
  exit /b
)
where py >nul 2>nul && (
  start "" http://127.0.0.1:%PORT%/
  py -m http.server %PORT% --bind 127.0.0.1
  exit /b
)
where npx >nul 2>nul && (
  start "" http://127.0.0.1:%PORT%/
  npx --yes serve -l %PORT% .
  exit /b
)
echo [!] Install Python 3 or Node.js to launch http://127.0.0.1:%PORT%/
pause
