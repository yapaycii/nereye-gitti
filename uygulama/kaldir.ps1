# Nereye Gitti: Ayarlar'daki "Uygulamayı kaldır". Sunucu bunu geçici klasöre kopyalayıp çalıştırır.
# Yalnız uygulamanın kendi dosyaları ve bu klasörü gösteren kısayollar, hepsi Geri Dönüşüm Kutusu'na gider. veri klasörü yalnız -VeriDe ile.
param([Parameter(Mandatory)][string]$Kok, [Parameter(Mandatory)][string]$Exe, [Parameter(Mandatory)][string]$Kayit, [Parameter(Mandatory)][string]$Acilis, [int]$Port = 4190, [switch]$VeriDe, [string]$Test)
$ErrorActionPreference = 'Stop'
$Kok = [IO.Path]::GetFullPath($Kok).TrimEnd('\')
if (-not (Test-Path -LiteralPath (Join-Path $Kok 'uygulama\server.js')) -or (Test-Path -LiteralPath (Join-Path $Kok '.git'))) { exit 1 }
Add-Type -AssemblyName Microsoft.VisualBasic
function Kutuya($yol) {
  if (Test-Path -LiteralPath $yol -PathType Container) { [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteDirectory($yol, 'OnlyErrorDialogs', 'SendToRecycleBin') }
  elseif (Test-Path -LiteralPath $yol) { [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($yol, 'OnlyErrorDialogs', 'SendToRecycleBin') }
}
# Sunucu ve pencere kapanana kadar beklenir; açık dosya taşınamaz.
for ($i = 0; $i -lt 40; $i++) { try { Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$Port/api/ben" -TimeoutSec 1 | Out-Null } catch { break }; Start-Sleep -Milliseconds 500 }
for ($i = 0; $i -lt 40 -and (Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $Exe }); $i++) { Start-Sleep -Milliseconds 500 }
# Pencerenin web süreçleri ondan birkaç saniye sonra kapanır; o zamana kadar kayıt klasörü kilitlidir.
for ($i = 0; $i -lt 60 -and (Get-CimInstance Win32_Process -Filter "Name='msedgewebview2.exe'" | Where-Object { "$($_.CommandLine)".IndexOf($Kayit, [StringComparison]::OrdinalIgnoreCase) -ge 0 }); $i++) { Start-Sleep -Milliseconds 500 }
Start-Sleep -Seconds 2
$ad = [IO.Path]::GetFileNameWithoutExtension($Exe) + '.lnk'
$baslat = if ($Test) { Join-Path $Test 'baslat' } else { [Environment]::GetFolderPath('Programs') }
$masa = if ($Test) { Join-Path $Test 'masaustu' } else { [Environment]::GetFolderPath('DesktopDirectory') }
$kabuk = New-Object -ComObject WScript.Shell
foreach ($l in (Join-Path $baslat $ad), (Join-Path $masa $ad), (Join-Path $Acilis 'Nereye Gitti sunucu.lnk')) {
  if (-not (Test-Path -LiteralPath $l)) { continue }
  # Aynı adlı başka bir kısayol (Edge'inki, ikinci bir kopyanınki) yerinde kalır.
  $k = $kabuk.CreateShortcut($l)
  if ($k.TargetPath -eq $Exe -or $k.WorkingDirectory -eq (Join-Path $Kok 'uygulama')) { Kutuya $l }
}
$dosyalar = 'uygulama', 'Mac', ([IO.Path]::GetFileName($Exe)), 'Claude ile kur.exe', 'Claude olmadan kur.exe', 'BENIOKU.txt', 'CLAUDE.md', 'LISANS.txt', 'LICENSE'
if ($VeriDe) { $dosyalar += 'veri' }
foreach ($d in $dosyalar) { Kutuya (Join-Path $Kok $d) }
if (-not (Get-ChildItem -LiteralPath $Kok -Force)) { Kutuya $Kok }
# En sonda: burada takılırsa uygulama yine de kalkmış olur.
$kurulu = Join-Path $Kayit 'kurulu.txt'
if ((Test-Path -LiteralPath $kurulu) -and [IO.File]::ReadAllText($kurulu).Trim() -eq $Exe) { Kutuya $Kayit }
Remove-Item -LiteralPath $PSCommandPath
