"""Nereye Gitti paketleyici: simgeli başlatıcıları derler, paylaşılacak zip'i yazar.

Çalıştırma:  python paketleme/paketle.py
Çıktı: uygulamalar/_paketler/Nereye-Gitti.zip (içinde tek klasör: "Nereye Gitti/"). Sürüm uygulama/surum.json dosyasında.
Pakete yalnız git'in izlediği ya da izleyeceği dosyalar girer; veri/ .gitignore'da olduğu için giremez.
"""
import os, subprocess, sys, zipfile
from pathlib import Path

UYG = Path(__file__).resolve().parents[1]
HEDEF = UYG.parent / '_paketler' / 'Nereye-Gitti.zip'
CSC = Path(os.environ.get('WINDIR', r'C:\Windows')) / 'Microsoft.NET' / 'Framework64' / 'v4.0.30319' / 'csc.exe'
UST = 'Nereye Gitti'
EXELER = [('Claude olmadan kur.exe', []), ('Claude ile kur.exe', ['/define:CLAUDE'])]
# Pencere ortak klasörde derlenir: python ../ortak/aktar.py <uygulama> --pencere
PENCERE = ['Nereye Gitti.exe', *('uygulama/pencere/' + d for d in ('pencere.json', 'Microsoft.Web.WebView2.Core.dll', 'WebView2Loader.dll', 'WebView2-LICENSE.txt'))]
# Dağıtılan yazı tipi, simge ve web bileşeninin lisans metinleri; biri eksikse paket yazılmaz.
LISANSLAR = ['LICENSE', 'uygulama/public/gabarito-OFL.txt', 'uygulama/public/lucide-LICENSE.txt', 'uygulama/pencere/WebView2-LICENSE.txt']
DISARIDA = ('paketleme/', 'README.md', 'uygulama/test.js', '.git', 'veri/')  # yalnız depoda


def derle():
    if not CSC.exists():
        sys.exit(f'csc.exe bulunamadı: {CSC}')
    for ad, ek in EXELER:
        r = subprocess.run([str(CSC), '/nologo', '/utf8output', '/codepage:65001', '/target:winexe', '/optimize+', f"/win32icon:{UYG / 'uygulama' / 'ikon.ico'}",
                            '/r:System.Windows.Forms.dll', *ek, f'/out:{UYG / ad}', str(Path(__file__).with_name('baslatici.cs'))], capture_output=True, text=True, encoding='utf-8', errors='replace')
        if r.returncode:
            sys.exit(f'{ad} derlenemedi:\n{r.stdout}{r.stderr}')


def dosyalar():
    c = subprocess.run(['git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], cwd=UYG, capture_output=True, check=True).stdout.decode('utf-8')
    return sorted(g for g in set(c.split('\0')) if g and not g.startswith(DISARIDA) and (UYG / g).is_file())


if __name__ == '__main__':
    if eksik := [g for g in PENCERE if not (UYG / g).is_file()]:
        sys.exit('pencere dosyaları eksik: ' + ', '.join(eksik))
    if eksik := [g for g in LISANSLAR if g not in dosyalar()]:
        sys.exit('lisans metni eksik: ' + ', '.join(eksik))
    derle()
    HEDEF.parent.mkdir(exist_ok=True)
    with zipfile.ZipFile(HEDEF, 'w', compresslevel=9) as z:
        for g in dosyalar():
            zi = zipfile.ZipInfo(f'{UST}/{g}', date_time=(2026, 12, 26, 12, 0, 0))
            zi.create_system = 3  # Unix izinleri: Mac'te .command ve .sh çalıştırılabilir kalsın
            zi.external_attr = (0o100755 if g.endswith(('.command', '.sh')) else 0o100644) << 16
            zi.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(zi, (UYG / g).read_bytes())
    print(HEDEF, f'{HEDEF.stat().st_size // 1024} KB')
