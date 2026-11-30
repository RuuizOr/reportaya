@echo off
title ReportaYa - iniciar
cd /d "%~dp0"
if not exist logs mkdir logs

rem ===== Maven: usa el del PATH o el que trae IntelliJ =====
set "MVN=mvn"
where mvn >nul 2>&1
if errorlevel 1 (
  for /d %%D in ("C:\Program Files\JetBrains\IntelliJ IDEA*") do if exist "%%D\plugins\maven\lib\maven3\bin\mvn.cmd" set "MVN=%%D\plugins\maven\lib\maven3\bin\mvn.cmd"
)
echo Maven: %MVN%

echo.
echo [1/3] Iniciando backend en http://localhost:8080 ...
start "ReportaYa - backend" /min cmd /c ""%MVN%" -f backend\pom.xml spring-boot:run > logs\backend.log 2>&1"

echo [2/3] Instalando dependencias del frontend (solo la primera vez tarda)...
cd frontend
if not exist node_modules call npm install > ..\logs\npm-install.log 2>&1
cd ..
start "ReportaYa - frontend" /min cmd /c "cd frontend && npm run dev > ..\logs\frontend.log 2>&1"

echo [3/3] Esperando a que el backend termine de arrancar...
set /a intentos=0
:esperar
timeout /t 3 /nobreak >nul
set /a intentos+=1
netstat -ano | findstr /r /c:":8080 .*LISTENING" >nul
if errorlevel 1 (
  if %intentos% lss 100 goto esperar
  echo El backend no arranco. Revisa logs\backend.log
  pause
  exit /b 1
)

echo Listo. Abriendo http://localhost:5173
start "" http://localhost:5173
echo.
echo Para detener todo usa detener-local.bat
timeout /t 5 >nul
