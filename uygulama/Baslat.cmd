@echo off
rem Nereye Gitti uygulamasini arka planda baslatir ve penceresini acar (Windows).
rem Normalde kokteki "Nereye Gitti.exe" kullanilir; bu dosya onun yedegi.
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js bulunamadi. Once kokteki "Claude olmadan kur" dosyasini calistir.
  pause
  exit /b 1
)
set "NEREYE_KLASOR=%~dp0"
powershell -NoProfile -WindowStyle Hidden -Command "Start-Process node -ArgumentList 'server.js','--ac' -WorkingDirectory ([WildcardPattern]::Escape($env:NEREYE_KLASOR)) -WindowStyle Hidden"
