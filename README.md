# Abonelik Avcısı

Banka ekstreni ver, aboneliklerini bulsun. Her aboneliğin yılda ne kadar yer kapladığını haritada gör, kullanmadıklarını ayır.

**Durum:** geliştiriliyor, henüz yayınlanmadı. Kurulum paketi yok.

## Çalıştır
`Abonelik Avcisi.cmd` dosyasına çift tıkla (Windows, Node.js gerekir). Uygulama http://127.0.0.1:4190 adresinde açılır.

## Verilerin
- Listen bu klasördeki `veri` klasöründe durur; her gün bir yedeği alınır.
- **PDF ekstre** olduğu gibi, içindeki bütün işlemlerle kendi Claude hesabına gönderilir.
- **CSV ekstreden** yalnız tarih, açıklama ve tutar gönderilir; kart numarası ve IBAN silinir. İstersen hiç göndermeden de taranır.
- Ekstre dosyası kaydedilmez. Sen "Gönder ve bul" demeden hiçbir şey gönderilmez.
- Yazı tipi şimdilik Google Fonts'tan yüklenir.

## Geliştirme
Testler: `node --test uygulama/test.js`. Kopya veriyle deneme: `node uygulama/server.js --port=4391 --veri=<klasör> --sessiz`.
