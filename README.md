# Nereye Gitti

Banka ya da kart ekstreni ver, paranın nereye gittiğini gör. Harcamalarını gruplara ayırır, aylık sınır koymanı sağlar, gelirini ve aboneliklerini bulur. Harcama, gelir ve aboneliği elle de ekleyebilir, tek bir güne ya da aya bakabilir, dağılımı beş ayrı grafikle görebilirsin. Dil (Türkçe, İngilizce) ve para birimi ayarlardan değişir; tutarlar kurla çevrilmez.

**Durum:** geliştiriliyor, henüz yayınlanmadı. Kurulum paketi yok.

## Çalıştır
`Nereye Gitti.cmd` dosyasına çift tıkla (Windows, Node.js gerekir). Uygulama http://127.0.0.1:4190 adresinde açılır.

## Verilerin
- Harcamaların bu klasördeki `veri` klasöründe durur; değişiklik yaptığın günlerde bir yedeği alınır.
- **PDF ekstre** olduğu gibi, içindeki bütün işlemlerle kendi Claude hesabına gönderilir.
- **CSV ekstreden** yalnız açıklama ve tutar gönderilir; kart numarası ve IBAN silinir. İstersen hiç göndermeden, grupları kendin seçerek de kullanabilirsin.
- Elle yazdığın bir harcama sonradan aynı gün ve aynı tutarla ekstrede çıkarsa iki kez sayılmaz.
- Ekstre dosyası kaydedilmez. Sen "Gönder ve grupla" demeden hiçbir şey gönderilmez.
- Yazı tipi (Gabarito, SIL OFL lisanslı) uygulamanın içindedir; internetten bir şey yüklenmez.

## Doğruluk
Toplamları Claude değil uygulama hesaplar. PDF'te okunan işlemler ekstrenin başındaki ve sonundaki bakiyeyle karşılaştırılır; tutmazsa bir kez daha okunur, yine tutmazsa fark ekranda yazar.

## Geliştirme
Testler: `node --test uygulama/test.js`. Kopya veriyle deneme: `node uygulama/server.js --port=4391 --veri=<klasör> --sessiz`.
