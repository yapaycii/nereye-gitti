'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const H = require('./public/hesap.js'), O = require('./oku.js');
let n = 0; const kimlik = () => 'k' + ++n;
const is = (tarih, ham, tutar, g = 'market', ab) => ({ tarih, ham, tutar, g, ...(ab ? { ab: { ad: ab, donem: 'ay' } } : {}) }), dizi = (tarih, tutar) => is(tarih, 'DIZIFLIX.COM', tutar, 'abone', 'Diziflix');
const P = (tr, en) => H.ILKDIL === 'en' ? en : tr; // bu paketin dilinde beklenen
const trVeri = () => { const v = H.bosVeri(); v.ayar.dil = 'tr'; return v; }; // Türkçe seçmiş kullanıcı
const GR = H.bosVeri().gruplar, kur = (...L) => H.aktar(H.bosVeri(), [L], kimlik).veri;

// Ekranın kendi kodunu sahte bir belgeyle çalıştırır. yanit(yol, seçenekler) sunucunun yerine geçer; undefined dönerse olağan cevap verilir.
async function ekranAc(yanit = () => { }, ilk = trVeri) {
  const vm = require('vm'), dinle = {}, E = {}, giden = [], bos = () => { }, al = (k, f) => { (dinle[k] ??= []).push(f); };
  const oge = () => ({ addEventListener: bos, focus: bos, showModal() { this.open = true; }, close() { this.open = false; }, querySelector: oge, setAttribute: bos, isConnected: false, classList: { add: bos, remove: bos, toggle: bos }, dataset: {}, clientWidth: 1000, innerHTML: '' });
  let rev = 0;
  const C = vm.createContext({ Serit: serit, document: { scrollingElement: {},  getElementById: i => E[i] ??= oge(), addEventListener: al, querySelector: oge, querySelectorAll: () => [], documentElement: {}, body: oge() }, addEventListener: al, matchMedia: () => ({ matches: true }), history: { state: null, replaceState: bos, pushState: bos }, localStorage: { getItem: () => '1' }, crypto: { randomUUID: () => 'g' + n++ },
    fetch: async (yol, o = {}) => { const ozel = await yanit(yol, o); if (ozel) return ozel; if (o.method === 'PUT') giden.push(JSON.parse(o.body)); return cevapla(o.method === 'PUT' ? { rev: ++rev } : yol === '/api/veri' ? { rev, veri: giden.at(-1)?.veri || ilk(), claude: false } : { yeni: null }); },
    FormData: class { constructor(f) { return Object.entries(f.alan); } }, FileReader: class { readAsDataURL() { this.result = 'x,eA=='; this.onload(); } }, AbortController, scrollTo: bos, scrollY: 0, innerWidth: 1280, innerHeight: 800, setTimeout: (f, ms) => setTimeout(f, ms).unref(), clearTimeout, structuredClone });
  for (const f of EKRAN) vm.runInContext(fs.readFileSync(path.join(__dirname, 'public', f), 'utf8'), C);
  const kos = k => vm.runInContext(k, C), bek = () => new Promise(r => setTimeout(r, 5)); await bek();
  const tikla = async dataset => { const b = { dataset, getAttributeNames: () => [], closest: () => b }; dinle.click.at(-1)({ target: b }); await bek(); };
  const gonder = async (id, alan) => { dinle.submit[0]({ preventDefault: bos, target: { id, dataset: { id: '' }, alan } }); await bek(); };
  const ver = async (...adlar) => { C.gelen = adlar.map(name => ({ name, size: 10 })); kos('dosyaAl(gelen)'); await bek(); };
  return { E, C, giden, dinle, kos, bek, tikla, gonder, ver, ana: () => E.ana.innerHTML };
}
const EKRAN = ['dil.js', 'hesap.js', 'grafik.js', 'ikonlar.js', 'app.js'], serit = { kabukta: false, cik() { } };
const cevapla = (o, status = 200) => ({ ok: status < 400, status, json: async () => structuredClone(o) });
const okunan = (...L) => ({ sonuc: [{ ad: 'a.csv', islemler: L, okunan: L.length, durum: 'csv', fark: 0 }] });

test('tutar ve tarih biçimleri', () => {
  for (const [s, v] of [['1.234,56', 1234.56], ['1,234.56', 1234.56], ['-6.000,00 TL', -6000], ['150,00-', -150], ['1.500', 1500], ['99.90', 99.9], ['1.234.567', 1234567], ['250', 250], ['₺89,9', 89.9]]) assert.equal(O.tutarOku(s), v, s);
  assert.ok(Number.isNaN(O.tutarOku('abc'))); assert.ok(Number.isNaN(O.tutarOku('')));
  assert.equal(O.tarihOku('03.12.2026'), '2026-12-03'); assert.equal(O.tarihOku('3/2/26'), '2026-02-03'); assert.equal(O.tarihOku('31.02.2026'), null);
});
test('sonraki ödeme: ay sonu, yıl, bugün', () => {
  assert.equal(H.sonraki({ donem: 'ay', son: '2026-01-31' }, '2026-02-10'), '2026-02-28');
  assert.equal(H.sonraki({ donem: 'ay', son: '2026-01-31' }, '2026-03-01'), '2026-03-31');
  assert.equal(H.sonraki({ donem: 'yıl', son: '2024-02-29' }, '2026-12-25'), '2027-02-28');
  assert.equal(H.sonraki({ donem: 'ay', son: '2026-12-25' }, '2026-12-25'), '2026-12-25');
});
test('CSV: kodlama, gelir, kart ve IBAN', () => {
  const m = 'Hesap;TR00 0000 0000 0000 0000 0000 00\r\nİşlem Tarihi;Açıklama;Tutar;Bakiye\r\n03.11.2026;"ŞOK; MARKET";-120,50;900\r\n04.11.2026;4000 0000 0000 0002 DIZI;-50,00;850\r\n05.11.2026;TR000000000000000000000000 X;-10,00;1\r\n15.11.2026;MAAŞ;60.000,00;1\r\n';
  const w = Buffer.from([...m].map(c => ({ İ: 0xDD, ş: 0xFE, ç: 0xE7, ı: 0xFD, Ş: 0xDE }[c] ?? c.charCodeAt(0))));
  for (const b of [Buffer.from(m), w]) assert.deepEqual(O.csvOku(b).map(x => [x.tarih, x.ham, x.tutar, x.giren]), [['2026-11-03', 'ŞOK; MARKET', 120.5, false], ['2026-11-04', '[gizli] DIZI', 50, false], ['2026-11-05', '[gizli] X', 10, false], ['2026-11-15', 'MAAŞ', 60000, true]]);
  assert.throws(() => O.csvOku(Buffer.from('a;b\n1;2')), /sütunlarını/);
});
test('CSV: yönü banka yazıyorsa gelir kaybolmaz', () => {
  const y = s => O.csvOku(Buffer.from(s)).map(x => [x.tutar, x.giren]);
  assert.deepEqual(y('Tarih;Açıklama;Borç;Alacak;Bakiye\n01.12.2026;MIGROS;100,00;;900\n02.12.2026;MAAS;;5.000,00;5900\n03.12.2026;IADE;0,00;20,00;5920'), [[100, false], [5000, true], [20, true]]);
  assert.deepEqual(y('Tarih;Açıklama;Tutar;Borç/Alacak\n01.12.2026;MIGROS;100,00;B\n02.12.2026;MAAS;5.000,00;A\n03.12.2026;KIRA GELIRI;10,00;A'), [[100, false], [5000, true], [10, true]]);
});
test('CSV: farklı banka biçimleri (uydurma örnekler)', () => {
  const dene = (metin, beklenen, tarih) => { const L = O.csvOku(Buffer.isBuffer(metin) ? metin : Buffer.from(metin)); assert.deepEqual(L.map(x => x.giren ? -x.tutar : x.tutar), beklenen, String(metin)); assert.equal(L.atlanan, 0); if (tarih) assert.deepEqual(L.map(x => x.tarih), tarih); return L; };
  dene('Tarih;Açıklama;Orijinal Tutar;Tutar (TL)\n10.12.2026;NETFLIX;12,99 USD;550,00\n11.12.2026;KAHVE;;120,00\n', [550, 120]);
  dene('Tarih;Açıklama;Tutar\n01.12.2026;A, B, C, D, E;-15,00\n02.12.2026;"X\nY; Z";-1.234,56\n', [15, 1234.56]);
  dene(Buffer.concat([Buffer.from([0xFF, 0xFE]), Buffer.from('Tarih\tAçıklama\tTutar\n01.12.2026\tŞOK\t-15,00\n', 'utf16le')]), [15]);
  dene('Tarih;Açıklama;Tutar\r01.12.2026;MARKET;-15,00\r02.12.2026;OPET;-25,00\r', [15, 25]);
  dene('Valör Tarihi;İşlem Tarihi;Açıklama;Tutar\n03.01.27;31.12.26;MARKET;-15,00\n', [15], ['2026-12-31']);
  dene('Tarih;Açıklama;Tutar;Bakiye\n30.11.2026;DEVREDEN BAKİYE;5.000,00;5.000,00\n01.12.2026;MAAŞ;60.000,00;1\n02.12.2026;KİRA GELİRİ;10.000,00;1\n03.12.2026;MARKET;-15,00;1\n', [-60000, -10000, 15]);
  dene('Tarih;Açıklama;Tutar\n01.12.2026;MAAŞ;60.000,00\n02.12.2026;KİRA GELİRİ;10.000,00\n03.12.2026;MARKET;-15,00\n', [-60000, -10000, 15]);
  dene('Date,Description,Debit,Credit,Balance\n01/12/2026,"SHOP, LTD","1,020.00",,100.00\n02/12/2026,SALARY,,2000.00,2100.00\n', [1020, -2000]);
  dene('Datum;Verwendungszweck;Umsatz;Soll/Haben\n01.12.2026;Miete;800,00;S\n02.12.2026;Gehalt;2.500,00;H\n', [800, -2500]);
  assert.deepEqual(dene('Umsatzanzeige;Datei erstellt am: 30.12.2026\n\nBuchung;Wertstellungsdatum;Auftraggeber/Empfänger;Buchungstext;Verwendungszweck;Saldo;Währung;Betrag;Währung\n30.12.2026;31.12.2026;MARKT;Lastschrift;x;1.000,00;EUR;-12,30;EUR\n29.12.2026;29.12.2026;;Entgelt;Kontoführung;1.012,30;EUR;-4,90;EUR\n', [12.3, 4.9]).map(x => x.ham), ['MARKT', 'Kontoführung']);
});
test('PDF cevabı: toplam kontrolü, gelir, iade, tanınmayan', () => {
  const i = (aciklama, tutar, grup, x = {}) => ({ tarih: '2026-12-03', aciklama, tutar, giren: false, grup, emin: true, ...x });
  const c = { tur: 'hesap', ilkBakiye: 1000, sonBakiye: 1759.7, islemler: [i('MARKET', 200.1, 'market'), i('IADE', 10, 'market', { giren: true }), i('MAAS', 1000, 'gelir', { giren: true }), i('KART BORCU', 50, 'sayma'), i('NE BU', .2, 'market', { emin: false })] };
  const r = O.pdfTemizle(c, GR); assert.deepEqual([r.durum, r.fark, r.okunan], ['tam', 0, 5]);
  assert.deepEqual(r.islemler.map(x => [x.ham, x.tutar, x.g]), [['MARKET', 200.1, 'market'], ['IADE', -10, 'market'], ['MAAS', -1000, '+'], ['KART BORCU', 50, '-'], ['NE BU', .2, '?']]);
  const eksik = O.pdfTemizle({ ...c, islemler: c.islemler.slice(1) }, GR); assert.deepEqual([eksik.durum, eksik.fark], ['fark', 200.1]);
  assert.equal(O.pdfTemizle({ ...c, sonBakiye: null }, GR).durum, 'yok');
  assert.equal(O.pdfTemizle({ tur: 'kart', ilkBakiye: 100, sonBakiye: 150, islemler: [i('A', 150, 'market'), i('ODEME', 100, 'sayma', { giren: true })] }, GR).durum, 'tam');
  assert.equal(O.pdfTemizle({ ...c, islemler: [...c.islemler, i('X', -5, 'market')] }, GR).durum, 'fark', 'okunamayan satır saklanmaz');
  assert.deepEqual(O.pdfTemizle({ islemler: [i('A', 5, 'gelir'), i('B', 5, 'gelir', { giren: true, emin: false })] }, GR).islemler.map(x => x.g), ['?', '?'], 'çıkan para gelir olamaz');
  assert.equal(O.pdfTemizle({ islemler: [i('A', 5, 'olmayan')] }, GR).islemler[0].g, '?'); assert.deepEqual(O.pdfTemizle(null, GR).islemler, []);
});
test('CSV kararı: tutar dosyadan gelir, eksik karar sorulur', () => {
  const G = O.csvGrupla([{ tarih: '2026-12-01', ham: 'MIGROS 123456', tutar: 5 }, { tarih: '2026-12-02', ham: 'MIGROS 999999', tutar: 7 }, { tarih: '2026-12-03', ham: 'BILINMEZ', tutar: 9 }]);
  assert.equal(G.length, 2);
  assert.deepEqual(O.csvTemizle({ kararlar: [{ no: 1, grup: 'market', emin: true }] }, G, GR).map(x => [x.tutar, x.g]), [[5, 'market'], [7, 'market'], [9, '?']]);
  assert.ok(O.csvTemizle(null, G, GR).every(x => x.g === '?'));
});
test('aktarma: üst üste binen ekstre, kural, aynı gün iki eş ödeme', () => {
  const L = [is('2026-12-01', 'FIRIN', 20), is('2026-12-01', 'FIRIN', 20), is('2026-12-02', 'FIRIN', 20)];
  let v = kur(...L); assert.equal(v.islemler.length, 3); assert.equal(H.aktar(v, [L], kimlik).yeni, 0);
  assert.equal(H.aktar(H.bosVeri(), [L, [...L, is('2026-12-05', 'KASAP', 9)]], kimlik).yeni, 4);
  H.grupla(v, v.islemler[0], 'yeme', true, kimlik); assert.ok(v.islemler.every(x => x.g === 'yeme'));
  assert.equal(H.aktar(v, [[is('2027-01-02', 'FIRIN', 30)]], kimlik).veri.islemler.at(-1).g, 'yeme', 'kural sonraki ekstrede geçerli');
  H.grupla(v, v.islemler[0], 'diger', false, kimlik); assert.deepEqual(v.islemler.map(x => x.g), ['diger', 'yeme', 'yeme']);
});
test('ekstre silme: ortak ve elle işlemler kalır, abonelik geri gider, aynı ekstre iki kez listelenmez', () => {
  const kas = [dizi('2026-11-03', 190), is('2026-11-30', 'A', 5)], ara = [is('2026-11-30', 'A', 5), dizi('2026-12-03', 230), is('2026-12-04', 'SPOR', 90, 'abone', 'Spor'), is('2026-12-05', 'MANAV LTD', 40)];
  let v = H.bosVeri(); v.islemler.push({ id: 'e', elle: true, ...is('2026-12-05', 'pazar', 40, 'yeme') });
  v = H.aktar(v, [kas, ara], kimlik, ['kas.pdf', 'ara.pdf']).veri; v = H.aktar(v, [ara], kimlik, ['ara.pdf']).veri; assert.deepEqual(v.ekstreler.map(s => s.ad), ['kas.pdf', 'ara.pdf']);
  const [k, a] = v.ekstreler.map(s => s.id), y = structuredClone(v); H.ekstreSil(v, a);
  assert.deepEqual(v.islemler.map(x => [x.ham, x.g, !!x.elle]), [['pazar', 'yeme', true], ['DIZIFLIX.COM', 'abone', false], ['A', 'market', false]]); assert.deepEqual(v.abonelikler.map(x => [x.ad, x.tutar, x.son, x.eski]), [['Diziflix', 190, '2026-11-03', 0]]);
  H.ekstreSil(y, k); assert.equal(y.islemler.filter(x => x.ham === 'A').length, 1); H.ekstreSil(y, a); assert.deepEqual([y.islemler.map(x => x.id), y.abonelikler, y.ekstreler], [['e'], [], []]);
  // Liste tutulmadan önceki veri: ekstre yeniden verilince adını alır, kalanı 'eski' ile silinir.
  const o = { ...H.bosVeri(), islemler: [{ id: '1', ...is('2026-10-01', 'X', 1) }, { id: '2', ...is('2026-11-30', 'A', 5) }] }, r = H.aktar(o, [[is('2026-11-30', 'A', 5)]], kimlik, ['b.csv']); assert.equal(r.yeni, 0);
  H.ekstreSil(r.veri, 'eski'); assert.deepEqual(r.veri.islemler.map(x => x.id), ['2']);
});
test('abonelik: zam, karar, değil, biten, soruda seçilen', () => {
  let v = kur(dizi('2026-11-03', 190), dizi('2026-12-03', 230), is('2026-08-01', 'ESKI SPOR', 5, 'abone', 'Eski Spor'), is('2026-12-14', 'MRKT*8842', 149, '?'));
  assert.deepEqual(v.abonelikler.map(a => [a.ad, a.eski, H.zamYuzde(a)]), [['Diziflix', 190, 21]], 'biten eklenmez'); v.abonelikler[0].karar = 'kalsin';
  v = H.aktar(v, [[dizi('2027-01-03', 260)]], kimlik).veri; assert.deepEqual((({ tutar, eski, karar, son }) => [tutar, eski, karar, son])(v.abonelikler[0]), [260, 230, 'kalsin', '2027-01-03']);
  H.grupla(v, v.islemler.find(x => x.g === '?'), 'abone', true, kimlik); assert.equal(v.abonelikler[1].tutar, 149);
  v.degil.push(v.abonelikler.shift().anahtar); const r = H.aktar(v, [[dizi('2027-02-03', 260)]], kimlik); assert.deepEqual([r.abone, r.veri.islemler.at(-1).g], [0, '?']);
  v = H.bosVeri(); v.biten.push({ anahtar: 'DIZIFLIX COM', tarih: '2026-12-10', yillik: 1 });
  assert.equal(H.aktar(v, [[dizi('2026-12-03', 230)]], kimlik).abone, 0); assert.equal(H.aktar(v, [[dizi('2027-01-03', 230)]], kimlik).abone, 1, 'iptal sonrası çekim yeniden görünür');
});
test('gruplar: toplam, iade, birleştirme, aynı ad, yarım ay', () => {
  const v = kur(is('2026-11-02', 'A', 100), is('2026-11-28', 'A', 50), is('2026-12-02', 'A', 80), is('2026-12-09', 'A', -30.5), is('2026-12-10', 'KART', 999, '-'), is('2026-12-10', 'NE', 7, '?'), is('2026-12-10', 'B', 10, 'yeme'));
  assert.equal(H.toplam(v, '2026-12'), 59.5); assert.deepEqual(H.onceki(v, '2026-12'), { ay: '2026-11', gun: 10 }); assert.equal(H.toplam(v, '2026-11', 10), 100);
  assert.equal(H.onceki(v, '2026-11'), null); assert.equal(H.onceki(kur(is('2026-11-15', 'A', 1), is('2026-12-02', 'A', 1)), '2026-12'), null, 'baştan eksik ay karşılaştırılmaz');
  assert.equal(H.onceki(kur(is('2026-11-01', 'A', 1), is('2026-12-30', 'A', 1)), '2026-12').gun, 31);
  assert.equal(H.grupAc(v, ' MARKET ', kimlik).id, 'market'); const g = H.grupAc(v, 'Kedi', kimlik); H.grupla(v, v.islemler.at(-1), g.id, true, kimlik);
  H.grupBirlestir(v, g.id, 'diger'); assert.equal(H.grupToplam(v, 'diger', '2026-12'), 10); assert.equal(v.kurallar.B, 'diger'); assert.equal(v.gruplar.length, 8);
  v.gruplar.find(x => x.id === 'market').say = false; assert.equal(H.toplam(v, '2026-12'), 10);
});
test('grup silme: işlemler yeniden sorulur, kuralı unutulur', () => {
  const v = kur(is('2026-12-01', 'A', 10, 'market'), is('2026-12-02', 'B', 20, 'ev')); v.kurallar = { A: 'market', B: 'ev' }; H.grupSil(v, 'market');
  assert.deepEqual([v.islemler.map(x => x.g), v.kurallar, v.gruplar.some(g => g.id === 'market')], [['?', 'ev'], { B: 'ev' }, false]);
});
test('gelir: toplam, takvim, gidenle gelenin kuralı ayrı', () => {
  const v = kur(is('2026-12-01', 'MAAS', -1000, '+'), is('2026-12-03', 'A KAYA', -50, '?'), is('2026-12-03', 'A KAYA', 70, 'diger'), is('2026-12-04', 'KART', 999, '-'));
  H.grupla(v, v.islemler[1], '+', true, kimlik); assert.equal(v.islemler[2].g, 'diger'); assert.equal(H.gelir(v, '2026-12'), 1050); assert.equal(H.gelir(v, '2026-11'), 0); assert.equal(H.toplam(v, '2026-12'), 70);
  assert.deepEqual(H.gunler(v, '2026-12')['2026-12-03'], { cikan: 70, giren: 50, adet: 2 }); assert.equal(H.gunler(v, '2026-12')['2026-12-04'].cikan, 0);
  const s = H.aktar(v, [[is('2027-01-03', 'A KAYA', -20, '?'), is('2027-01-03', 'A KAYA', 5, '?')]], kimlik).veri; assert.deepEqual(s.islemler.slice(-2).map(x => x.g), ['+', '?']);
});
test('elle eklenen: ekstrede çıkınca tek sayılır, ay karşılaştırmasını bozmaz', () => {
  let v = kur(is('2026-11-01', 'A', 10), is('2026-12-02', 'A', 10), is('2026-12-10', 'A', 10)); v.islemler.push({ id: 'e', elle: true, ...is('2026-12-28', 'pazar', 200, 'yeme') });
  assert.equal(H.onceki(v, '2026-12').gun, 10); const r = H.aktar(v, [[is('2026-12-28', 'MANAV LTD', 200)]], kimlik); assert.equal(r.yeni, 0);
  assert.deepEqual(r.veri.islemler.filter(x => x.tutar === 200).map(x => [x.id, x.ham, x.g, x.elle]), [['e', 'MANAV LTD', 'yeme', undefined]]);
});
test('gelir: art arda eklenir, ekleme düğmesi görünür kalır, ekstreyle iki kez ya da eksik sayılmaz', async () => {
  // Ekranın kendi kodu, sahte bir belgeyle çalıştırılır: form gönderilir, Özet'in ürettiği HTML'e bakılır.
  const vm = require('vm'), dinle = {}, E = {}, giden = [], tek = () => n++, bos = () => { }, oge = () => ({ addEventListener: bos, focus: bos, showModal() { this.open = true; }, close() { this.open = false; }, querySelector: oge, setAttribute: bos, classList: { add: bos, remove: bos, toggle: bos }, dataset: {}, clientWidth: 1000, innerHTML: '' });
  const C = vm.createContext({ Serit: serit, document: { scrollingElement: {},  getElementById: i => E[i] ??= oge(), addEventListener: (k, f) => { (dinle[k] ??= []).push(f); }, querySelector: oge, querySelectorAll: () => [], documentElement: {}, body: oge() }, addEventListener: bos, matchMedia: () => ({ matches: true }), history: { state: null, replaceState: bos, pushState: bos }, crypto: { randomUUID: () => 'g' + tek() },
    fetch: async (_u, o) => { if (o) giden.push(JSON.parse(o.body)); return { ok: true, status: 200, json: async () => o ? { rev: giden.length } : { rev: 0, veri: trVeri(), claude: false } }; }, FormData: class { constructor(f) { return Object.entries(f.alan); } }, scrollTo: bos, scrollY: 0, innerWidth: 1280, innerHeight: 800, setTimeout, clearTimeout, structuredClone });
  for (const f of EKRAN) vm.runInContext(fs.readFileSync(path.join(__dirname, 'public', f), 'utf8'), C);
  const bek = () => new Promise(r => setImmediate(r)), tarih = '2026-12-26'; await bek();
  const ekle = async (ad, tutar) => { dinle.submit[0]({ preventDefault: bos, target: { id: 'islemForm', dataset: { id: '' }, alan: { tur: 'gelir', ad, tutar, tarih, g: 'ev' } } }); await bek(); };
  for (const [i, ad] of ['Maaş', 'Ek iş', 'Maaş'].entries()) {
    await ekle(ad, '500'); const v = giden.at(-1).veri; assert.equal(v.islemler.length, i + 1); assert.equal(H.gelir(v, '2026-12'), 500 * (i + 1)); assert.equal(new Set(v.islemler.map(x => x.id)).size, i + 1);
    const h = E.ana.innerHTML, d = h.indexOf('data-yeniislem'); assert.ok(d > 0 && d < h.indexOf('data-islem='), 'ekleme düğmesi Son işlemler başlığında durur');
  }
  const v = giden.at(-1).veri, g = ham => is(tarih, ham, -500, '+'), say = (v, ...L) => { const r = H.aktar(v, [L.map(g)], kimlik).veri; assert.equal(H.gelir(H.aktar(r, [L.map(g)], kimlik).veri, '2026-12'), H.gelir(r, '2026-12'), 'aynı ekstre ikinci kez'); return H.gelir(r, '2026-12'); };
  assert.equal(say(v, 'HAVALE A'), 1500); assert.equal(say(v, 'MAAS ODEME', 'HAVALE A', 'HAVALE B'), 1500); assert.equal(say(v, 'MAAS ODEME', 'HAVALE A', 'HAVALE B', 'HAVALE C'), 2000);
  assert.equal(say({ ...v, islemler: v.islemler.slice(0, 1) }, 'MAAS ODEME', 'HAVALE B'), 1000, 'ekstredeki ikinci gelir kaybolmaz');
});
test('yükleme: kayıt hatası görünür kalır, başka pencerede yapılan değişiklik ezilmez', async () => {
  let kopuk = false; const L = okunan(is('2026-12-02', 'BILINMEZ', 50, '?'));
  let e = await ekranAc((yol, o) => { if (yol === '/api/oku') return cevapla(L); if (o.method === 'PUT' && kopuk) throw new TypeError('kopuk'); });
  await e.ver('a.csv'); kopuk = true; await e.tikla({ oku: '0' }); assert.match(e.ana(), /Kaydedilemedi/); assert.match(e.ana(), /BILINMEZ/);
  // Okuma sürerken başka pencerede elle bir kayıt eklenir.
  const baska = trVeri(); baska.islemler.push({ id: 'b', elle: true, ...is('2026-12-01', 'pazar', 20) }); let okundu = false;
  e = await ekranAc((yol, o) => { if (yol === '/api/oku') { okundu = true; return cevapla(L); } if (okundu && yol === '/api/veri' && o.method !== 'PUT') return cevapla({ rev: 5, veri: baska, claude: false }); if (okundu && o.method === 'PUT' && JSON.parse(o.body).rev !== 5) return cevapla({ hata: 'Liste başka bir pencerede değişmiş. Son hali yüklendi.', rev: 5, veri: baska }, 409); });
  await e.ver('a.csv'); await e.tikla({ oku: '0' }); assert.deepEqual(e.giden.at(-1)?.veri.islemler.map(x => x.ham), ['pazar', 'BILINMEZ']);
});
test('yükleme: geri al, araya başka bildirim girse de yalnız ekstreyi geri alır', async () => {
  const e = await ekranAc(yol => yol === '/api/oku' ? cevapla(okunan(is('2026-12-02', 'A', 50))) : undefined);
  await e.ver('a.csv'); await e.tikla({ oku: '0' }); assert.equal(e.kos('V.islemler.length'), 1); const dugme = /data-geri(?:="([^"]*)")?>Geri al/.exec(e.ana());
  e.kos("haber('Kuruldu.')"); e.kos("V.ayar.dil = 'en'"); await e.tikla({ geri: dugme[1] ?? '' }); assert.deepEqual([e.kos('V.islemler.length'), e.kos('V.ayar.dil'), e.kos('ekran')], [0, 'en', 'ilk']);
});
test('yükleme: okuma bitince geri tuşu boş okuma ekranına düşürmez; vazgeçince dosyalar durur', async () => {
  let birak; const e = await ekranAc((yol, o) => yol === '/api/oku' ? new Promise((res, rej) => { birak = () => res(cevapla(okunan(is('2026-12-02', 'A', 50)))); o.signal.addEventListener('abort', () => rej(Object.assign(new Error('x'), { name: 'AbortError' }))); }) : undefined);
  await e.ver('a.csv'); await e.tikla({ oku: '0' }); assert.equal(e.kos('ekran'), 'okuma'); await e.tikla({ vazgec: '' }); assert.equal(e.kos('ekran'), 'izin'); assert.match(e.ana(), /a\.csv/); assert.doesNotMatch(e.ana(), /class="uyari/);
  await e.tikla({ oku: '0' }); birak(); await e.bek(); assert.equal(e.kos('ekran'), 'ozet'); e.dinle.popstate[0]({ state: { e: 'okuma' } }); assert.notEqual(e.kos('ekran'), 'okuma');
});
test('grup sorma: soru, içindeki bütün işlemler için cevaplanır; ekrandaki adla ikinci grup açılmaz', async () => {
  const e = await ekranAc(yol => yol === '/api/oku' ? cevapla(okunan(is('2026-12-02', 'KAFE X', 50, '?'), is('2026-12-05', 'KAFE X', 60, '?'), is('2026-12-06', 'NE BU', 9, '?'))) : undefined, H.bosVeri);
  assert.match(e.ana(), P(/nereye gitti/, /Where did your money go/), 'yeni kullanıcı paketin diliyle başlar');
  await e.ver('a.csv'); await e.tikla({ oku: '0' }); e.E.hep = { checked: false }; await e.tikla({ cevap: 'yeme' });
  assert.deepEqual(e.kos('V.islemler.map(x => x.g).join()'), 'yeme,yeme,?'); assert.equal(e.kos('Object.keys(V.kurallar).length'), 0);
  await e.gonder('yeniForm', { ad: P(' MARKET ', ' groceries ') }); assert.equal(e.kos('V.islemler[2].g'), 'market'); assert.equal(e.kos('V.gruplar.length'), 8); assert.equal(e.kos('ekran'), 'ozet');
});
test('yükleme: açılamayan dosya sessizce düşmez, okunamayan CSV satırı söylenir', async () => {
  const e = await ekranAc(); await e.ver('a.csv', 'tablo.xlsx'); assert.match(e.ana(), /uyari[^]*tablo\.xlsx/); await e.ver('tablo.xlsx'); assert.match(e.ana(), /Yalnız PDF ve CSV/);
  const oku = s => O.csvOku(Buffer.from('Tarih;Açıklama;Tutar\n03.11.2026;A;-10\n' + s)); assert.equal(oku('04.11.2026;B;-5\nTOPLAM;;-15\n;;\n05.11.2026;C;0,00\n').atlanan, 0); assert.equal(oku('4 Kasım 2026;B;-5\n05.11.2026;C;on lira\n').atlanan, 2);
});
test('harita: çok küçük paylar da okunur boyda kalır, taşmaz', () => {
  for (const [W, Y] of [[1136, 400], [339, 520]]) { const B = H.bol([15903372, 201112, 200000, 14400, 5000, 2560], W, Y, x => x); assert.ok(B.every(b => b.x + b.w < W + .01 && b.y + b.h < Y + .01 && b.w > 60 && b.h > 45), JSON.stringify(B)); }
});
test('dil: ekrandaki ve sunucudaki her metnin İngilizcesi var', () => {
  const { cevir, EN } = require('./public/dil.js'), oku = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), app = oku('public/app.js'), eksik = new Set();
  const tara = (metin, re) => { for (const m of metin.matchAll(re)) { const k = (m[1] ?? m[2]).replace(/\\(.)/g, '$1'); if (!Object.hasOwn(EN, k)) eksik.add(k); } };
  tara(app, /\b_\((?:'((?:\\.|[^'\\])+)'|"([^"]+)")/g); tara(app, /\b_\([^'"()]*(?:\(\))?[^'"()]*\? '((?:\\.|[^'\\])+)'/g); tara(app, /\b_\([^()]*(?:\(\))?[^()]*\? '[^']+' : '((?:\\.|[^'\\])+)'/g);
  const sunucu = oku('server.js') + oku('oku.js'); tara(sunucu, /\b(?:hata|c)\('((?:\\.|[^'\\])+)'/g); tara(sunucu, /hata: '((?:\\.|[^'\\])+)'/g); for (const g of GR) if (!EN[g.ad]) eksik.add(g.ad);
  assert.deepEqual([...eksik], []); assert.equal(cevir('en', '{0} gün', 1), '1 day'); assert.equal(cevir('tr', '{0} gün', 1), '1 gün'); assert.equal(cevir('en', 'toString'), 'toString');
});
test('tek gün toplamı ve önümüzdeki ayların abonelik ödemeleri', () => {
  const v = kur(is('2026-12-01', 'A', 10), is('2026-12-10', 'B', 20), is('2026-12-10', 'MAAS', -500, '+')); assert.equal(H.toplam(v, '2026-12-10'), 20); assert.equal(H.gelir(v, '2026-12-10'), 500); assert.equal(H.toplam(v, '2026-12'), 30);
  const o = H.odemeAylari([{ donem: 'ay', tutar: 10, son: '2026-12-05' }, { donem: 'yıl', tutar: 300, son: '2026-03-01' }], 5, '2026-12-26'); assert.deepEqual(o.map(x => [x.ay, x.t]), [['2026-12', 0], ['2027-01', 10], ['2027-02', 10], ['2027-03', 310], ['2027-04', 10]]);
});
test('grafik: sınır çizgisi, eksen, akış toplamı', () => {
  const G = require('./public/grafik.js'); assert.match(G.olcu(150, 100, 200, 'asti'), /olcu asti.*width:75%.*left:50%/); assert.doesNotMatch(G.olcu(50, 0, 100, 'yok'), /<u/); assert.deepEqual([7, 12, 2400, 60000].map(G.yuvarla), [8, 15, 2500, 60000]);
  globalThis.Hesap = H; const A = { tl: String, yazi: x => x.ad }, L = [{ ad: 'a', t: 70, renk: '#1' }, { ad: 'b', t: 50, renk: '#2' }], h = G.akis([{ ad: 'g', t: 100, renk: '#3' }, { ad: 'f', t: 20, renk: '#4' }], L, 800, A); assert.equal(h.match(/<path/g).length, 3); assert.doesNotMatch(h + G.pasta([L[0]], { ...A, orta: ['', ''] }), /NaN/);
  // Küçük dilim seçilebilir boyda kalır, yazan yüzde gerçek orandır; çubukların ölçeğini en büyük harcama belirler.
  const p = G.pasta([{ ad: 'a', t: 997, renk: '#1' }, { ad: 'b', t: 3, renk: '#2' }], { ...A, orta: ['', ''] }), [, x, y] = p.match(/fill="#2" d="M(\S+) (\S+)A/); assert.ok(Math.hypot(+x, +y + 100) > 20); assert.match(p, /&lt;1/);
  assert.match(G.cubuk(L.map(x => ({ ...x, s: 'yok' })), A), /width:100%/);
});
test('ilk sürümün verisi açılır', () => {
  const v = H.tamamla({ abonelikler: [{ id: 'a' }], sorulacak: [{ id: 'b' }], degil: ['X'], biten: [] });
  assert.deepEqual([H.bosVeri().ayar.dil, v.ayar.dil, H.tamamla({ ayar: { dil: 'en' } }).ayar.dil], [H.ILKDIL, 'tr', 'en'], 'eski kullanıcının gördüğü dil değişmez');
  assert.deepEqual([v.abonelikler.length, v.gruplar.length, v.islemler.length, v.degil[0], 'sorulacak' in v], [2, 8, 0, 'X', false]);
});
test('hatırlatma: bir kez, kalsın aylık susar, yıllık bir hafta önce', () => {
  const a = (id, donem, son, karar = '') => ({ id, donem, son, karar, ad: id, tutar: 1 }), g = '2026-12-25';
  const L = [a('bekle', 'ay', '2026-11-28'), a('kalsin', 'ay', '2026-11-28', 'kalsin'), a('uzak', 'ay', '2026-12-10'), a('yil', 'yıl', '2026-01-01', 'kalsin')];
  assert.deepEqual(H.hatirlat(L, {}, g).map(x => [x.id, x.gun]), [['bekle', 3], ['yil', 7]]);
  assert.deepEqual(H.hatirlat(L, { bekle: '2026-12-28' }, g).map(x => x.id), ['yil']);
});
test('harita alanı tam doldurur', () => {
  const B = H.bol([1500, 230, 100, 7, 90].map(tutar => ({ tutar, donem: 'ay' })), 1000, 400);
  assert.ok(Math.abs(B.reduce((t, b) => t + b.w * b.h, 0) - 4e5) < 1); assert.ok(B.every(b => b.x + b.w < 1000.01 && b.y + b.h < 400.01));
});
test('sunucu: kayıt, çakışma, yetki, bozuk dosya, CSV', async t => {
  const veri = fs.mkdtempSync(path.join(os.tmpdir(), 'nereye-')), PORT = 4392, U = `http://127.0.0.1:${PORT}`;
  const ac = () => new Promise((res, rej) => { const p = spawn(process.execPath, [path.join(__dirname, 'server.js'), `--port=${PORT}`, `--veri=${veri}`, '--sessiz', '--claude=yok-boyle-bir-program']); p.stdout.once('data', () => res(p)); p.once('exit', () => rej(new Error('sunucu açılmadı'))); });
  const kapat = p => new Promise(r => { p.removeAllListeners('exit'); p.once('exit', r); p.kill(); });
  let p = await ac(); t.after(async () => { await kapat(p); fs.rmSync(veri, { recursive: true, force: true }); });
  const put = (o, origin = U) => fetch(U + '/api/veri', { method: 'PUT', headers: { origin }, body: JSON.stringify(o) }), al = async () => (await fetch(U + '/api/veri')).json();
  assert.equal((await al()).claude, false); assert.equal((await (await fetch(U + '/api/ben')).json()).surum, require('./surum.json').surum);
  assert.equal((await fetch(U + '/api/guncelle', { method: 'POST', headers: { origin: U } })).status, 422, 'denetlemeden kurulmaz');
  const v = kur(dizi('2026-12-03', 230)); v.ayar.dil = 'tr';
  assert.equal((await al()).veri.ayar.dil, H.ILKDIL); assert.equal((await put({ rev: 0, veri: v }, 'http://kotu.example')).status, 403);
  assert.equal((await put({ rev: 0, veri: { ...v, abonelikler: [{ id: 'x' }] } })).status, 400);
  assert.equal((await put({ rev: 0, veri: { ...v, gruplar: v.gruplar.filter(g => g.id !== 'abone') } })).status, 400, 'grupsuz kalan işlem kaydedilmez');
  assert.equal((await put({ rev: 0, veri: v })).status, 200); assert.equal((await put({ rev: 0, veri: H.bosVeri() })).status, 409);
  assert.equal((await put({ rev: 1, veri: v })).status, 200);
  assert.equal((await fetch(U + '/..%2fserver.js')).status, 404);
  const oku = (ad, s, claudeIle = false) => fetch(U + '/api/oku', { method: 'POST', headers: { origin: U }, body: JSON.stringify({ dosyalar: [{ ad, b64: Buffer.from(s).toString('base64') }], claudeIle }) });
  const r = await (await oku('a.csv', 'Tarih;Açıklama;Tutar\n03.11.2026;DIZI;10\n03.12.2026;DIZI;10\n')).json(); assert.deepEqual(r.sonuc[0].islemler.map(x => [x.ham, x.g]), [['DIZI', '?'], ['DIZI', '?']]);
  const iki = await (await fetch(U + '/api/oku', { method: 'POST', headers: { origin: U }, body: JSON.stringify({ dosyalar: [['iyi.csv', 'Tarih;Açıklama;Tutar\n03.11.2026;DIZI;10\n'], ['kotu.csv', 'x;y\n1;2']].map(([ad, s]) => ({ ad, b64: Buffer.from(s).toString('base64') })), claudeIle: false }) })).json(); assert.match(iki.hata, /^kotu\.csv: .*sütunlarını/, 'hangi dosyanın açılmadığı söylenir');
  assert.match((await (await oku('a.pdf', '%PDF-1.7 /Encrypt', true)).json()).hata, /şifreli/); assert.match((await (await oku('a.pdf', '%PDF-1.7')).json()).hata, /yalnız Claude/);
  assert.match((await (await oku('a.pdf', '%PDF-1.7', true)).json()).hata, /Claude Code bulunamadı/);
  // Yedekten dönülünce dönmeden önceki hal de listede kalır; klasör dışındaki dosya verilmez.
  const Y = async () => (await fetch(U + '/api/yedekler')).json(), [y0] = await Y(); assert.deepEqual([y0.ad, y0.abone], [H.bugun(), 1]);
  const eski = (await (await fetch(U + '/api/yedek?ad=' + y0.ad)).json()).veri; assert.equal((await put({ rev: 2, veri: H.bosVeri() })).status, 200); assert.equal((await put({ rev: 3, veri: eski, donus: true })).status, 200);
  assert.deepEqual([(await al()).veri.abonelikler.length, (await Y()).map(y => y.abone).sort()], [1, [0, 1]]); assert.equal((await fetch(U + '/api/yedek?ad=../veri')).status, 404);
  for (const y of ['kapat', 'temizle', 'guncelle', 'acilis', 'kaldir']) assert.equal((await fetch(`${U}/api/${y}`, { method: 'POST', headers: { origin: 'http://kotu.example' } })).status, 403);
  assert.equal((await put({ rev: 4, veri: { ...v, ekstreler: [] } })).status, 400, 'listede olmayan ekstreye bağlı işlem kaydedilmez');
  assert.match((await fetch(U + '/uygulama.webmanifest')).headers.get('content-type'), /manifest/);
  const bitti = new Promise(r => { p.removeAllListeners('exit'); p.once('exit', r); }); assert.equal((await fetch(U + '/api/kapat', { method: 'POST', headers: { origin: U } })).status, 200); await bitti; fs.readdirSync(path.join(veri, 'yedek')).filter(f => f.length > 15).forEach(f => fs.unlinkSync(path.join(veri, 'yedek', f)));
  fs.writeFileSync(path.join(veri, 'veri.json'), '{bozuk'); p = await ac();
  assert.equal((await al()).veri.abonelikler.length, 1, 'yedekten döner'); assert.ok(fs.readdirSync(veri).some(f => f.includes('.bozuk-')));
  // Bütün veriler silinir: yedek ve bozuk dosya kalmaz, ayar kalır, eski pencere üstüne yazamaz.
  const s = await al(); s.veri.ayar.dil = 'en'; assert.equal((await put({ rev: s.rev, veri: s.veri })).status, 200);
  const z = await (await fetch(U + '/api/temizle', { method: 'POST', headers: { origin: U } })).json(); assert.deepEqual([z.veri.islemler, z.veri.abonelikler, z.veri.ekstreler, z.veri.ayar.dil], [[], [], [], 'en']);
  assert.deepEqual(fs.readdirSync(veri).sort(), ['veri.json', 'yedek']); assert.deepEqual(await Y(), []); assert.equal((await put({ rev: s.rev + 1, veri: s.veri })).status, 409);
});
test('güncelleme denetimi: istek sınırı, sunucu hatası ve internetsizlik ayrı söylenir', async t => {
  const kok = fs.mkdtempSync(path.join(os.tmpdir(), 'nereye-denetim-')), U = 'http://127.0.0.1:4392'; let cevap;
  const github = require('node:http').createServer((q, r) => { r.writeHead(cevap[0], cevap[1]); r.end(cevap[2]); }); await new Promise(r => github.listen(0, '127.0.0.1', r));
  fs.cpSync(__dirname, path.join(kok, 'uygulama'), { recursive: true }); fs.writeFileSync(path.join(kok, 'uygulama', 'surum.json'), JSON.stringify({ surum: '1.0.0', denetim: `http://127.0.0.1:${github.address().port}/releases/latest` }));
  const p = spawn(process.execPath, ['server.js', '--port=4392', '--sessiz'], { cwd: path.join(kok, 'uygulama'), env: { ...process.env, YAPAYCI_TEST: path.join(kok, 'deneme') } }), cikti = new Promise(r => p.once('exit', r)); t.after(async () => { p.kill(); await cikti; github.closeAllConnections(); github.close(); fs.rmSync(kok, { recursive: true, force: true }); }); await new Promise(r => p.stdout.once('data', r));
  const bak = async (...c) => { cevap = c; return (await fetch(U + '/api/guncelleme')).json(); };
  assert.match((await bak(403, { 'x-ratelimit-remaining': '0' }, '{}')).hata, P(/çok istek aldı/, /too many requests/)); assert.match((await bak(429, {}, '')).hata, P(/çok istek aldı/, /too many requests/));
  for (const c of [[403, {}, '{}'], [500, {}, ''], [200, {}, '<html>']]) assert.match((await bak(...c)).hata, P(/yanıt vermiyor/, /not responding/));
  assert.equal((await bak(200, {}, JSON.stringify({ tag_name: 'v1.0.1', body: 'Türkçe not.\r\n\r\n---\r\n\r\n**English**\r\n\r\nEnglish note.', assets: [] }))).yeni.notlar, P('Türkçe not.', 'English note.'));
  const v = await (await fetch(U + '/api/veri')).json(); assert.equal(v.veri.ayar.dil, H.ILKDIL); assert.equal(v.rev, 0);
  assert.equal(JSON.parse(fs.readFileSync(path.join(kok, 'veri', 'veri.json'), 'utf8')).veri.ayar.dil, H.ILKDIL, 'dil ilk açılışta yazılır');
  github.closeAllConnections(); await new Promise(r => github.close(r)); assert.match((await (await fetch(U + '/api/guncelleme')).json()).hata, P(/İnternet bağlantını/, /internet connection/));
});
test('açılışta başlatma ve kaldırma: yalnız kendi dosyaları, veri istenmezse kalır', { skip: process.platform !== 'win32' }, async t => {
  // Ayrı klasör, kapı, kimlik ve kısayol yeri: gerçek kuruluma dokunmaz. Geri Dönüşüm Kutusu'na birkaç küçük deneme dosyası gider.
  const kok = fs.mkdtempSync(path.join(os.tmpdir(), 'nereye-kaldir-')), dene = path.join(kok, 'deneme'), K = path.join(kok, "Ali'nin [NG]"), U = 'http://127.0.0.1:4393'; t.after(() => fs.rmSync(kok, { recursive: true, force: true }));
  fs.cpSync(__dirname, path.join(K, 'uygulama'), { recursive: true }); fs.writeFileSync(path.join(K, 'uygulama', 'pencere', 'pencere.json'), '{"ad":"NG Test","kimlik":"ng-test"}'); for (const f of ['NG Test.exe', 'benim-notum.txt']) fs.writeFileSync(path.join(K, f), 'x');
  const p = spawn(process.execPath, ['server.js', '--port=4393', '--sessiz'], { cwd: path.join(K, 'uygulama'), env: { ...process.env, YAPAYCI_TEST: dene } }), cikti = new Promise(r => p.once('exit', r)); t.after(() => p.kill()); await new Promise(r => p.stdout.once('data', r));
  const post = async (y, o) => (await fetch(U + y, { method: 'POST', headers: { origin: U }, body: JSON.stringify(o) })).json(), lnk = path.join(dene, 'acilis', 'Nereye Gitti sunucu.lnk');
  const v = await (await fetch(U + '/api/veri')).json(); assert.deepEqual([v.acilis, v.kaldirilir], [false, true]); await fetch(U + '/api/veri', { method: 'PUT', headers: { origin: U }, body: JSON.stringify({ rev: 0, veri: v.veri }) });
  assert.equal((await post('/api/acilis', { ac: true })).acilis, true); assert.equal((await post('/api/acilis', { ac: false })).acilis, false); await post('/api/acilis', { ac: true }); assert.ok(fs.existsSync(lnk));
  assert.deepEqual(await post('/api/kaldir', {}), { tamam: true }); await cikti; for (let i = 0; i < 60 && fs.existsSync(path.join(K, 'NG Test.exe')); i++) await new Promise(r => setTimeout(r, 500)); await new Promise(r => setTimeout(r, 1000));
  assert.deepEqual([fs.readdirSync(K).sort(), fs.existsSync(lnk), fs.existsSync(path.join(K, 'veri', 'veri.json'))], [['benim-notum.txt', 'veri'], false, true]);
});
