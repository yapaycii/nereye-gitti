# Nereye Gitti kurulumu (Claude için talimat)

Bu dosyayı okuyan Claude: kullanıcı Nereye Gitti'yi bilgisayarına kurmak istiyor. Kullanıcıyla onun dilinde (Türkçe ya da İngilizce), kısa ve sade konuş; teknik terim kullanma. Yollar kök klasöre (içinde `uygulama/` olan klasöre) göredir; komutları orada çalıştır.

## Nereye Gitti nedir
Kullanıcı banka ya da kart ekstresini verir; uygulama harcamaları gruplara ayırır, geliri ve abonelikleri bulur, aylık sınır koydurur. Yalnız bu bilgisayarda çalışır (`http://127.0.0.1:4190`). Harcamalar kök klasördeki `veri/` klasöründe durur. Ekstreyi Claude okuyacaksa uygulama önce sorar: PDF olduğu gibi, CSV'den yalnız açıklama ve tutar kullanıcının kendi Claude hesabına gider. Claude olmadan da CSV ile çalışır.

## Kurallar
- Başlamadan önce ne yapacağını birkaç maddede söyle, onay al. Bir şey kurmadan önce sor.
- Şifre isteme, şifre yazma. Yönetici şifresi ya da giriş gerekiyorsa o adımı kullanıcı yapar.
- Bu klasörün dışında yalnız açılışta başlatma kaydı ve masaüstü kısayolu yap, onları da kullanıcı isterse. (Uygulama Edge'e kurulursa açılışta başlatmayı kendisi ekler; simgesi ancak uygulama çalışıyorsa açılır.)
- Koda ve `veri/` klasörüne dokunma. Kullanıcının ekstresini ya da harcamalarını sohbette isteme, `veri/` içindekileri okuma.

## 1. Kontrol et
"Claude ile kur" seni açtıysa Node.js ve Claude Code zaten kuruludur; yalnız `node --version` ile 20 ya da üstü olduğunu doğrula. Yoksa Windows'ta `winget install OpenJS.NodeJS.LTS`, macOS'ta Homebrew varsa `brew install node` öner; ikisi de yoksa https://nodejs.org (LTS).

Uygulama `claude` komutunu Windows'ta `%USERPROFILE%\.local\bin\claude.exe`, macOS'ta `~/.local/bin/claude` ve Homebrew klasörlerinde, sonra PATH'te arar. PDF okumak kullanıcının Claude planından düşer; bunu bir cümleyle söyle.

## 2. macOS hazırlığı (yalnız macOS)
```bash
chmod +x Mac/*.command uygulama/*.sh
xattr -dr com.apple.quarantine . 2>/dev/null || true
```

## 3. Başlat
- Windows: `Start-Process -FilePath ".\Nereye Gitti.exe"` (PowerShell). Açılmazsa `cmd /c uygulama\Baslat.cmd`.
- macOS: `open "Mac/Nereye Gitti.command"`.

`http://127.0.0.1:4190/api/ben` adresi `{"uygulama":"nereye-gitti","surum":"..."}` döndürmeli.

## 4. İsteğe bağlı
- "Bilgisayar açılınca arka planda başlasın mı?" Abonelik hatırlatması için uygulamanın çalışıyor olması gerekir. Evetse Windows: `powershell -NoProfile -ExecutionPolicy Bypass -File uygulama\acilista-baslat.ps1` (kaldırmak için `-Kaldir`), macOS: `bash uygulama/acilista-baslat.sh` (`--kaldir`).
- "Masaüstüne kısayol koyayım mı?" Evetse Windows: `powershell -NoProfile -ExecutionPolicy Bypass -File uygulama\kisayol.ps1`, macOS: `osascript -e 'tell application "Finder" to make alias file to POSIX file "<tam yol>/Mac/Nereye Gitti.command" at desktop'`.

## 5. Kısa tanıtım (en fazla 4 madde)
- **Ekstre ekle:** PDF ya da CSV ver. Emin olunamayanları uygulama sorar, cevabı hatırlar.
- **Özet:** ayın toplamı, beş ayrı grafik, geçen aya göre fark, bütün işlemler ve arama.
- **Gruplar ve Abonelikler:** aylık sınır koy, aboneliklere karar ver.
- **Ayarlar:** dil, para birimi, bildirim, bilgisayara kurma (kendi simgesi), ekstre silme, yedekten dönme, bütün verileri silme, uygulamayı kapatma.

## Sorun çıkarsa
- **Windows "bilgisayarınız korundu" diyor:** dosyalar imzasız. *Ek bilgi* > *Yine de çalıştır* ya da `uygulama/` içindeki aynı adlı `.cmd`.
- **4190 numaralı kapı başka programda:** `"Nereye Gitti.exe" --port=4191`.
- **"Claude ekstreyi okuyamadı":** kullanıcı terminalde `claude` yazıp giriş yapmış mı, kullanım hakkı dolmuş mu?
- **PDF şifreli:** dosyayı açıp "PDF olarak yazdır" ile şifresiz kaydetsin.

## Güncelleme ve kaldırma
Yeni sürüm: Windows'ta Ayarlar > Güncellemeleri denetle, sonra Güncellemeyi kur (1.1.0 ve sonrası). Mac'te ve 1.0.0'da: Ayarlar'dan uygulamayı kapat, yeni zip'teki dosyaları bu klasörün üzerine kopyala; `veri/` zip'te yoktur, olduğu gibi kalır. Kaldırma: uygulamayı kapat, açılış kaydını kaldır, sonra klasörü kullanıcı siler. Klasörle birlikte harcama verisi de gider; silmeyi sen yapma.
