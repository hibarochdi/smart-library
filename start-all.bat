@echo off
echo === Smart Library - Demarrage complet ===

echo.
echo Liberation du port 4000 (backend) si necessaire...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :4000 ^| findstr LISTENING') do (
    taskkill /F /PID %%a >nul 2>&1
)

echo Liberation du port 3000 (frontend) si necessaire...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING') do (
    taskkill /F /PID %%a >nul 2>&1
)

echo.
echo Demarrage du backend (port 4000)...
start "Smart Library - Backend" cmd /k "cd /d %~dp0backend && npm run dev"

echo Demarrage du frontend (port 3000)...
start "Smart Library - Frontend" cmd /k "cd /d %~dp0frontend && npx serve . -l 3000"

echo.
echo Attente du demarrage des serveurs...
timeout /t 4 /nobreak >nul

echo Ouverture du site...
start http://localhost:3000/index.html

echo.
echo Termine ! Les deux serveurs tournent dans des fenetres separees.
