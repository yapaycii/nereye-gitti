# Windows acilisinda uygulamayi pencere acmadan baslatan kisayolu ekler. Kaldirmak icin: -Kaldir
param([switch]$Kaldir, [string]$Acilis = [Environment]::GetFolderPath('Startup'))
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force -Path $Acilis | Out-Null
# Ad, Edge'in kendi acilis kisayolundan (Nereye Gitti.lnk) farkli olmali; ayni olunca Edge bunun ustune yaziyordu.
$yol = Join-Path $acilis 'Nereye Gitti sunucu.lnk'
$kabuk = New-Object -ComObject WScript.Shell
# 1.1.0 ve oncesinin kisayolu eski addaydi; Edge'inki ise dokunulmaz.
$eski = Join-Path $acilis 'Nereye Gitti.lnk'
if ((Test-Path -LiteralPath $eski) -and $kabuk.CreateShortcut($eski).Arguments -like '*server.js*') { Remove-Item -LiteralPath $eski }
if ($Kaldir) { if (Test-Path -LiteralPath $yol) { Remove-Item -LiteralPath $yol }; 'KALDIRILDI'; return }
$node = (Get-Command node).Source
# Yoldaki kesme isareti (Ali'nin klasoru) komutu bolmesin, koseli parantez joker sayilmasin.
$n = $node -replace "'", "''"; $kl = [WildcardPattern]::Escape($PSScriptRoot) -replace "'", "''"
$k = $kabuk.CreateShortcut($yol)
$k.TargetPath = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$k.Arguments = "-NoProfile -WindowStyle Hidden -Command `"Start-Process -FilePath '$n' -ArgumentList 'server.js' -WorkingDirectory '$kl' -WindowStyle Hidden`""
$k.WorkingDirectory = $PSScriptRoot
$k.WindowStyle = 7
$k.Save()
"EKLENDI: $yol"
