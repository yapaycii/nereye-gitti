# Uygulamayı penceresiyle başlatır (kur.ps1 kullanır). Kısayolları pencere ilk açılışta kendisi kurar.
param([switch]$Baslat)
$kok = Split-Path $PSScriptRoot -Parent
$exe = Join-Path $kok 'Nereye Gitti.exe'
# -WorkingDirectory köşeli parantezi joker sayar.
if (Test-Path -LiteralPath $exe) { Start-Process -FilePath $exe -WorkingDirectory ([WildcardPattern]::Escape($kok)) }
else { Start-Process -FilePath (Join-Path $PSScriptRoot 'Baslat.cmd') -WorkingDirectory ([WildcardPattern]::Escape($PSScriptRoot)) -WindowStyle Hidden }
