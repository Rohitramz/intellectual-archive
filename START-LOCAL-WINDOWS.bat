@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install Node.js 20.9 or later from https://nodejs.org/
  pause
  exit /b 1
)
node -e "const [a,b]=process.versions.node.split('.').map(Number); if(a<20 || (a===20 && b<9)){console.error('Node.js 20.9 or later is required. Current version: '+process.version);process.exit(1)}"
if errorlevel 1 (
  pause
  exit /b 1
)
if not exist node_modules (
  echo Installing project dependencies. This is a one-time step...
  call npm install
  if errorlevel 1 (
    echo Dependency installation failed. Check your internet connection and try npm install manually.
    pause
    exit /b 1
  )
)
echo Starting The Intellectual Archive at http://localhost:3000
call npm run dev
pause
