# Nereye Gitti: uygulama içinden güncelleme. Sunucu bunu indirilen Nereye-Gitti.zip ile çalıştırır.
# Yalnız uygulama dosyaları (uygulama/ ve Nereye Gitti.exe) değişir; veri klasörü olduğu gibi kalır, üzerine yazılan dosyalar yedeklenir.
param([Parameter(Mandatory)][string]$Zip, [Parameter(Mandatory)][string]$Kok, [Parameter(Mandatory)][string]$Node, [int]$Port = 4190)
$ErrorActionPreference = 'Stop'
$Kok = $Kok.TrimEnd('\')
if (-not (Test-Path -LiteralPath (Join-Path $Kok 'uygulama\server.js'))) { exit 1 }
$exeAd = 'Nereye Gitti.exe'
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$z = [IO.Compression.ZipFile]::OpenRead($Zip)
try {
  $giris = @($z.Entries | Where-Object { $_.Name } | ForEach-Object { [pscustomobject]@{ E = $_; Yol = ($_.FullName -replace '^[^/]+/', '') } } | Where-Object { $_.Yol -like 'uygulama/*' -or $_.Yol -eq $exeAd })
  if (-not ($giris | Where-Object { $_.Yol -eq 'uygulama/server.js' })) { exit 2 }
  try { Invoke-WebRequest -UseBasicParsing -Method Post -Uri "http://127.0.0.1:$Port/api/kapat" -Headers @{ Origin = "http://127.0.0.1:$Port" } -ContentType 'application/json' -Body '{}' -TimeoutSec 5 | Out-Null } catch {}
  for ($i = 0; $i -lt 20; $i++) { Start-Sleep -Milliseconds 500; try { Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$Port/api/ben" -TimeoutSec 1 | Out-Null } catch { break } }
  # Açık pencere exe'yi ve dll'leri kilitler. Sayfa güncelleme başlayınca pencereyi kapatır; kapanana kadar beklenir.
  $exeYol = Join-Path $Kok $exeAd
  for ($i = 0; $i -lt 40 -and (Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $exeYol }); $i++) { Start-Sleep -Milliseconds 500 }
  Start-Sleep -Seconds 1
  $yedek = Join-Path $Kok ('veri\yedek-guncelleme-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
  # Bir dosya yazılamazsa (kilitli, disk dolu) eskiler geri konur; yarısı yeni yarısı eski uygulama kalmaz.
  try { foreach ($g in $giris) {
    $hedef = Join-Path $Kok ($g.Yol -replace '/', '\')
    if (Test-Path -LiteralPath $hedef) { $y = Join-Path $yedek ($g.Yol -replace '/', '\'); New-Item -ItemType Directory -Force -Path (Split-Path $y) | Out-Null; Copy-Item -LiteralPath $hedef -Destination $y -Force }
    New-Item -ItemType Directory -Force -Path (Split-Path $hedef) | Out-Null
    [IO.Compression.ZipFileExtensions]::ExtractToFile($g.E, $hedef, $true)
  } } catch {
    if (Test-Path -LiteralPath $yedek) { Get-ChildItem -LiteralPath $yedek -Recurse -File | ForEach-Object { try { Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $Kok $_.FullName.Substring($yedek.Length + 1)) -Force } catch {} } }
  }
} finally { $z.Dispose() }
# -WorkingDirectory köşeli parantezi joker sayar; kaçırılmazsa öyle bir klasörde uygulama açılmaz.
$cd = [WildcardPattern]::Escape($Kok)
if (Test-Path -LiteralPath $exeYol) { if ($Port -ne 4190) { Start-Process -FilePath $exeYol -ArgumentList "--port=$Port" -WorkingDirectory $cd } else { Start-Process -FilePath $exeYol -WorkingDirectory $cd } }
else { Start-Process -FilePath $Node -ArgumentList "server.js --port=$Port --ac" -WorkingDirectory ([WildcardPattern]::Escape((Join-Path $Kok 'uygulama'))) -WindowStyle Hidden }
