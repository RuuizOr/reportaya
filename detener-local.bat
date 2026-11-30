@echo off
title ReportaYa - detener
echo Deteniendo ReportaYa (puertos 8080 y 5173)...
for /f "tokens=5" %%P in ('netstat -ano ^| findstr /r /c:":8080 .*LISTENING" /c:":5173 .*LISTENING"') do taskkill /PID %%P /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq ReportaYa - backend*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq ReportaYa - frontend*" /T /F >nul 2>&1
echo Listo.
timeout /t 3 >nul
