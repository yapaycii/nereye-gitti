@echo off
rem Abonelik Avcisi uygulamasini arka planda baslatir ve penceresini acar (Windows).
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js bulunamadi. Once nodejs.org adresinden kur.
  pause
  exit /b 1
)
set "ABONELIK_KLASOR=%~dp0uygulama"
powershell -NoProfile -WindowStyle Hidden -Command "Start-Process node -ArgumentList 'server.js','--ac' -WorkingDirectory $env:ABONELIK_KLASOR -WindowStyle Hidden"
