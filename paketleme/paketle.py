"""Nereye Gitti paketleyici: simgeli başlatıcıları derler, paylaşılacak iki zip'i yazar.

Çalıştırma:  python paketleme/paketle.py   (--en-agac=<klasör>: İngilizce paketi denemek için oraya da açar, test.js ile)
Çıktı: uygulamalar/_paketler/Nereye-Gitti.zip (Türkçe) ve Money-Trail.zip (İngilizce). Sürüm uygulama/surum.json dosyasında.
İkisi de aynı GitHub sürümüne eklenir: Türkçe uygulama birincisiyle, İngilizce uygulama ikincisiyle güncellenir.
Pakete yalnız git'in izlediği ya da izleyeceği dosyalar girer; veri/ .gitignore'da olduğu için giremez.
"""
import os, subprocess, sys, tempfile
from pathlib import Path

UYG = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(UYG.parent / 'ortak'), str(UYG.parent / 'ortak' / 'pencere')]
import derle as pencere, iki_dil
CIKTI = UYG.parent / '_paketler'
CSC = Path(os.environ.get('WINDIR', r'C:\Windows')) / 'Microsoft.NET' / 'Framework64' / 'v4.0.30319' / 'csc.exe'
AD = ('Nereye Gitti', 'Money Trail')
TARIH = (2026, 12, 30, 12, 0, 0)
# Pencere ortak klasörde derlenir: python ../ortak/aktar.py <uygulama> --pencere
PENCERE = ['Nereye Gitti.exe', *('uygulama/pencere/' + d for d in ('pencere.json', 'Microsoft.Web.WebView2.Core.dll', 'WebView2Loader.dll', 'WebView2-LICENSE.txt'))]
# Dağıtılan yazı tipi, simge ve web bileşeninin lisans metinleri; biri eksikse paket yazılmaz.
LISANSLAR = ['LICENSE', 'uygulama/public/gabarito-OFL.txt', 'uygulama/public/lucide-LICENSE.txt', 'uygulama/pencere/WebView2-LICENSE.txt']
DISARIDA = ('paketleme/', 'README.md', 'uygulama/test.js', '.git', 'veri/')  # yalnız depoda
S = 'uygulama/server.js'
CIFT = [  # İngilizce pakette değişen yerler; adlar ve yorumlar iki_dil.py'de
    ('uygulama/public/hesap.js', "const ILKDIL = 'tr'", "const ILKDIL = 'en'"),
    ('*', '<html lang="tr">', '<html lang="en">'), ('*', '"lang": "tr"', '"lang": "en"'), ('*', 'Paranın nereye gittiğini gör', 'See where your money went'),
    (S, "'..', 'veri')", "'..', 'data')"), ('*', "'yedek')", "'backup')"), ('*', 'veri.json', 'data.json'), ('*', 'bildirim.json', 'reminders.json'), ('*', '(veri|bildirim)', '(data|reminders)'), ('*', '.bozuk-', '.damaged-'),
    (S, "'pencere', 'pencere.json'", "'window', 'pencere.json'"), (S, "sayfa: DEPO + 'latest'", "sayfa: 'https://handmadeapps.pages.dev/'"), (S, "path.join(VERI, 'guncelleme')", "path.join(VERI, 'update')"),
    (S, 'nereye-gitti-kaldir-', 'money-trail-uninstall-'),
    ('uygulama/kaldir.ps1', "'LISANS.txt', ", ''), ('uygulama/kaldir.ps1', "$dosyalar += 'veri'", "$dosyalar += 'data'"),
    ('uygulama/Baslat.cmd', 'Node.js bulunamadi. Once kokteki "Claude olmadan kur" dosyasini calistir.', 'Node.js was not found. Run the "Install without Claude" file in the main folder first.'),
    ('uygulama/acilista-baslat.sh', 'Node.js bulunamadı.', 'Node.js was not found.'),
    ('Mac/Nereye Gitti.command', 'Node.js bulunamadı. Önce \\"Claude olmadan kur\\" dosyasını aç.', 'Node.js was not found. Open \\"Install without Claude\\" first.'),
    ('Mac/Nereye Gitti.command', 'Nereye Gitti açılıyor. Bu pencereyi kapatabilirsin.', 'Money Trail is opening. You can close this window.'),
]

SINAMA = [('uygulama/test.js', e, y) for e, y in (("['data.json', 'yedek']", "['backup', 'data.json']"), ("'yedek'", "'backup'"), ("'veri'", "'data'"), ("'pencere', 'pencere.json'", "'window', 'pencere.json'"))]


def derle(kaynak, ikon, exeler):
    for exe, ek in exeler:
        r = subprocess.run([str(CSC), '/nologo', '/utf8output', '/codepage:65001', '/target:winexe', '/optimize+', '/nowarn:0162,0429', f'/win32icon:{ikon}',
                            '/r:System.Windows.Forms.dll', *ek, f'/out:{exe}', str(kaynak)], capture_output=True, text=True, encoding='utf-8', errors='replace')
        if r.returncode:
            sys.exit(f'{exe} derlenemedi:\n{r.stdout}{r.stderr}')


def dosyalar():
    c = subprocess.run(['git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], cwd=UYG, capture_output=True, check=True).stdout.decode('utf-8')
    return sorted(g for g in set(c.split('\0')) if g and not g.startswith(DISARIDA) and (UYG / g).is_file())


def ingilizce(ek=()):
    kur = 'paketleme/baslatici.cs'
    D = {g: (UYG / g).read_bytes() for g in [*dosyalar(), kur, *ek] if g not in ('BENIOKU.txt', 'uygulama/KURULUM.md', 'CLAUDE.md') and not g.endswith('.exe')}
    E = iki_dil.ingilizce(D, AD, [*CIFT, *(SINAMA if ek else []), (kur, 'TR = true', 'TR = false')], UYG / 'paketleme' / 'en')
    with tempfile.TemporaryDirectory() as t:
        t = Path(t); iki_dil.yay(E, t); iki_dil.js_bak(t)
        derle(t / kur, t / 'app/icon.ico', [(t / 'Install without Claude.exe', []), (t / 'Install with Claude.exe', ['/define:CLAUDE'])])
        if pencere.derle(t, en=True): sys.exit('İngilizce pencere derlenemedi')
        del E[kur]; return E | {f.name: f.read_bytes() for f in t.glob('*.exe')}


if __name__ == '__main__':
    for s in (sys.stdout, sys.stderr): s.reconfigure(encoding='utf-8')
    if eksik := [g for g in PENCERE if not (UYG / g).is_file()]:
        sys.exit('pencere dosyaları eksik: ' + ', '.join(eksik))
    if eksik := [g for g in LISANSLAR if g not in dosyalar()]:
        sys.exit('lisans metni eksik: ' + ', '.join(eksik))
    derle(Path(__file__).with_name('baslatici.cs'), UYG / 'uygulama' / 'ikon.ico', [(UYG / 'Claude olmadan kur.exe', []), (UYG / 'Claude ile kur.exe', ['/define:CLAUDE'])])
    iki_dil.zip_yaz(CIKTI / 'Nereye-Gitti.zip', AD[0], {'LISANS.txt' if g == 'LICENSE' else g: (UYG / g).read_bytes() for g in dosyalar()}, TARIH)
    iki_dil.zip_yaz(CIKTI / 'Money-Trail.zip', AD[1], ingilizce(), TARIH)
    for a in sys.argv[1:]:
        if a.startswith('--en-agac='): iki_dil.yay(ingilizce(['uygulama/test.js']), a[10:])
