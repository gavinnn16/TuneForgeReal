@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required only on this developer/build computer.
  echo End users do not need Node.js to install or run TuneForge.
  pause
  exit /b 1
)
if not exist "node_modules" (
  echo Run npm install first on this developer/build computer.
  pause
  exit /b 1
)
npm run typecheck
if errorlevel 1 goto fail
npm test
if errorlevel 1 goto fail
npm run package:win
if errorlevel 1 goto fail
echo Installer is in the release folder.
pause
exit /b 0
:fail
echo Build failed. Review the error above.
pause
exit /b 1
