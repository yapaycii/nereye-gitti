# Nereye Gitti

Banka ya da kart ekstreni ver, paranın nereye gittiğini gör. Harcamalarını gruplara ayırır, gelirini ve aboneliklerini bulur, aylık sınır koymanı sağlar. Türkçe ve İngilizce kullanılır.

## İndir

1. **[Nereye-Gitti.zip dosyasını indir](https://github.com/yapaycii/nereye-gitti/releases/latest/download/Nereye-Gitti.zip)**
2. İnen zip'e sağ tıkla, **Tümünü ayıkla**'yı seç ve klasörü masaüstüne çıkar. Zip'in içinden çalıştırırsan kurulum yapılmaz.
3. Klasördeki dosyalardan birine çift tıkla:
   - **Claude ile kur** (önerilen): PDF ve CSV ekstreyi Claude okuyup gruplar. Ücretli bir Claude planı (Pro ya da Max) gerekir.
   - **Claude olmadan kur**: yalnız CSV okur, her iş yerinin grubunu bir kez sana sorar.

Bu paket baştan sona Türkçedir. İngilizce paket ayrı dosyadır: [Money-Trail.zip](https://github.com/yapaycii/nereye-gitti/releases/latest/download/Money-Trail.zip). Dil Ayarlar'dan da değişir; güncelleme dilini ve verilerini değiştirmez.

Uygulama kendi penceresinde açılır, ilk açılışta masaüstüne ve Başlat menüsüne kısayolunu koyar. Kaldırmak için Ayarlar'da **Uygulamayı kaldır** var.

Windows "bilgisayarınız korundu" derse **Ek bilgi**'ye, sonra **Yine de çalıştır**'a tıkla. Mac'te **Mac** klasöründeki dosyaları kullan; Mac'te henüz denenmedi.

## Verilerin

- Harcamaların yalnız kendi bilgisayarında, uygulama klasöründeki `veri` klasöründe durur. Bize ya da başka birine gönderilmez.
- Ekstreyi Claude okusun istersen yalnız kendi Claude hesabına gider ve önce sana sorulur. PDF olduğu gibi, içindeki bütün işlemlerle; CSV'den yalnız açıklama ve tutar gönderilir, kart numarası ve IBAN silinir.
- CSV'yi hiç göndermeden, grupları kendin seçerek de kullanabilirsin.
- Ekstre dosyası kaydedilmez. İstersen adını, kart numaranı ve IBAN'ını dosyadan önceden silebilirsin.
- Ayarlar'dan tek bir ekstreyi ya da yedeklerle birlikte bütün verileri silebilirsin.

## Doğruluk

Toplamları Claude değil uygulama hesaplar. PDF'te okunan işlemler ekstrenin başındaki ve sonundaki bakiyeyle karşılaştırılır; tutmazsa bir kez daha okunur, yine tutmazsa fark ekranda yazar. Şimdiye kadar yalnız örnek ekstrelerle denendi; ilk ekstrende toplamı bankanınkiyle karşılaştır.

## Güncelleme

Windows'ta Ayarlar'dan **Güncellemeleri denetle**'ye, sonra **Güncelle**'ye bas. Mac'te ve 1.0.0 sürümünde uygulamayı Ayarlar'dan kapat, yeni zip'teki dosyaları klasörün üzerine kopyala. Harcamaların olduğu gibi kalır.

Uygulama açılırken GitHub'dan yalnız son sürüm numarasına bakar; harcamalarından hiçbir şey gönderilmez.

## Geliştirme

Testler: `node --test uygulama/test.js`. Kopya veriyle deneme: `node uygulama/server.js --port=4391 --veri=<klasör> --sessiz`. Paket: `python paketleme/paketle.py`. Pencere (`Nereye Gitti.exe`) Yapaycı uygulamalarının ortak penceresidir, Microsoft WebView2 kullanır (`uygulama/pencere/WebView2-LICENSE.txt`). Yazı tipi Gabarito, SIL OFL lisanslı (`uygulama/public/gabarito-OFL.txt`). Dişli simgesi Lucide, ISC lisanslı (`uygulama/public/lucide-LICENSE.txt`).

## Açık kaynak

Kod [MIT lisanslı](LICENSE): indirip kendi bilgisayarında değiştirebilir, kendi sürümünü paylaşabilirsin. Bu depoya yalnız Yapaycı yazar; kendi sürümün için **Fork**'a bas. Gabarito yazı tipi bunun dışında, SIL OFL lisanslı.

---

# Money Trail (English)

Add your bank or card statement and see where your money went.

**[Download Money-Trail.zip](https://github.com/yapaycii/nereye-gitti/releases/latest/download/Money-Trail.zip)**, unzip it, then double-click **Install with Claude** (reads PDF and CSV, needs a paid Claude plan) or **Install without Claude** (CSV only). The code in this repository is in Turkish; the English package is built from it. Your spending is stored only on your computer. If you want Claude to read a statement, it goes only to your own Claude account, and the app asks you first.

Open source under the [MIT license](LICENSE): change it on your own computer and share your own version. Only Yapaycı writes to this repository; use **Fork** for your copy. The Gabarito font is separate, under the SIL OFL.
