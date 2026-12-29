# Masaüstüne "Nereye Gitti" kısayolunu koyar (simgesiyle) ya da -Baslat ile uygulamayı başlatır.
# Kurulum betikleri ve Claude bunu kullanır. Kısayol kökteki "Nereye Gitti.exe" dosyasını açar; o yoksa uygulama\Baslat.cmd'yi.
param([switch]$Baslat, [string]$Klasor = [Environment]::GetFolderPath('Desktop'), [int]$Port = 4190)
$kok = Split-Path $PSScriptRoot -Parent
$exe = Join-Path $kok 'Nereye Gitti.exe'
if ($Baslat) {
  # -WorkingDirectory köşeli parantezi joker sayar.
  if (Test-Path -LiteralPath $exe) { Start-Process -FilePath $exe -WorkingDirectory ([WildcardPattern]::Escape($kok)) }
  else { Start-Process -FilePath (Join-Path $PSScriptRoot 'Baslat.cmd') -WorkingDirectory ([WildcardPattern]::Escape($PSScriptRoot)) -WindowStyle Hidden }
  return
}
$k = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $Klasor 'Nereye Gitti.lnk'))
if (Test-Path -LiteralPath $exe) { $k.TargetPath = $exe; $k.WindowStyle = 1; if ($Port -ne 4190) { $k.Arguments = "--port=$Port" } }
else { $k.TargetPath = Join-Path $PSScriptRoot 'Baslat.cmd'; $k.WindowStyle = 7 }
$k.WorkingDirectory = $kok
$ico = Join-Path $PSScriptRoot 'ikon.ico'
if (Test-Path -LiteralPath $ico) { $k.IconLocation = "$ico,0" }
$k.Description = 'Nereye Gitti'
$k.Save()
