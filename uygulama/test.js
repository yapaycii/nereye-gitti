'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const H = require('./public/hesap.js'), O = require('./oku.js');
let n = 0; const kimlik = () => 'k' + ++n;
const bulunan = (x = {}) => ({ ad: 'Diziflix', ham: 'DIZIFLIX.COM', emin: true, donem: 'ay', odemeler: [{ tarih: '2026-11-03', tutar: 190 }, { tarih: '2026-12-03', tutar: 230 }], ...x });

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
  for (const b of [Buffer.from(m), w]) assert.deepEqual(O.csvOku(b).map(x => [x.tarih, x.ham, x.tutar]), [['2026-11-03', 'ŞOK; MARKET', 120.5], ['2026-11-04', '[gizli] DIZI', 50], ['2026-11-05', '[gizli] X', 10]]);
  assert.throws(() => O.csvOku(Buffer.from('a;b\n1;2')), /sütunlarını/);
});
test('kural: aylığı bulur; taksiti, düzensizi ve biteni bulmaz', () => {
  const s = (ham, ...L) => L.map(([tarih, tutar]) => ({ tarih, ham, tutar }));
  const r = O.kural([...s('DIZI', ['2026-10-03', 190], ['2026-11-03', 190], ['2026-12-03', 230]), ...s('X TAKSIT 2/6', ['2026-11-01', 5], ['2026-12-01', 5]), ...s('MARKET', ['2026-11-01', 50], ['2026-11-09', 60], ['2026-12-20', 50]), ...s('ESKI', ['2026-08-01', 5], ['2026-09-01', 5])]);
  assert.deepEqual(r.map(x => [x.ad, x.emin]), [['DIZI', false]]);
});
test('Claude cevabı denetlenir', () => {
  const satir = [{ tarih: '2026-12-03', ham: 'D', tutar: 230 }], c = o => ({ abonelikler: [{ ad: 'D', ham: 'D', emin: true, donem: 'ay', odemeler: o }] });
  assert.equal(O.temizle(c([{ tarih: '2026-12-03', tutar: 230 }, { tarih: '2026-11-03', tutar: 999 }]), satir)[0].odemeler.length, 1, 'dosyada olmayan ödeme atılır');
  assert.deepEqual(O.temizle(c([{ tarih: 'dün', tutar: 5 }, { tarih: '2026-12-03', tutar: -5 }]), null), []);
  assert.deepEqual(O.temizle({ ...c([{ tarih: '2026-08-03', tutar: 5 }]), sonIslem: '2026-12-20' }, null), [], 'bitmiş abonelik');
  assert.deepEqual(O.temizle(null, null), []);
});
test('birleştirme: zam, karar, değil, biten', () => {
  let { veri: v } = H.birlestir(H.bosVeri(), [bulunan(), bulunan({ ad: 'MRKT', ham: 'MRKT*8842', emin: false })], kimlik);
  assert.equal(v.abonelikler[0].eski, 190); assert.equal(H.zamYuzde(v.abonelikler[0]), 21); assert.equal(v.sorulacak.length, 1);
  v.abonelikler[0].karar = 'kalsin'; v.degil.push(v.sorulacak.pop().anahtar);
  let r = H.birlestir(v, [bulunan({ odemeler: [{ tarih: '2027-01-03', tutar: 260 }] }), bulunan({ ad: 'MRKT', ham: 'MRKT*8842', emin: false })], kimlik);
  assert.deepEqual([r.yeni, r.guncel, r.veri.sorulacak.length], [0, 1, 0]);
  assert.deepEqual((({ tutar, eski, karar, son }) => [tutar, eski, karar, son])(r.veri.abonelikler[0]), [260, 230, 'kalsin', '2027-01-03']);
  assert.equal(H.birlestir(r.veri, [bulunan()], kimlik).guncel, 0, 'eski ekstre geri almaz');
  v = H.bosVeri(); v.biten.push({ anahtar: 'DIZIFLIX COM', tarih: '2026-12-10', yillik: 1 });
  assert.equal(H.birlestir(v, [bulunan()], kimlik).yeni, 0); assert.equal(H.birlestir(v, [bulunan({ odemeler: [{ tarih: '2027-01-03', tutar: 230 }] })], kimlik).yeni, 1, 'iptal sonrası çekim yeniden görünür');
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
  const veri = fs.mkdtempSync(path.join(os.tmpdir(), 'abonelik-')), PORT = 4392, U = `http://127.0.0.1:${PORT}`;
  const ac = () => new Promise((res, rej) => { const p = spawn(process.execPath, [path.join(__dirname, 'server.js'), `--port=${PORT}`, `--veri=${veri}`, '--sessiz', '--claude=yok-boyle-bir-program']); p.stdout.once('data', () => res(p)); p.once('exit', () => rej(new Error('sunucu açılmadı'))); });
  const kapat = p => new Promise(r => { p.removeAllListeners('exit'); p.once('exit', r); p.kill(); });
  let p = await ac(); t.after(async () => { await kapat(p); fs.rmSync(veri, { recursive: true, force: true }); });
  const put = (o, origin = U) => fetch(U + '/api/veri', { method: 'PUT', headers: { origin }, body: JSON.stringify(o) }), al = async () => (await fetch(U + '/api/veri')).json();
  assert.equal((await al()).claude, false);
  const v = H.birlestir(H.bosVeri(), [bulunan()], kimlik).veri;
  assert.equal((await put({ rev: 0, veri: v }, 'http://kotu.example')).status, 403);
  assert.equal((await put({ rev: 0, veri: { ...v, abonelikler: [{ id: 'x' }] } })).status, 400);
  assert.equal((await put({ rev: 0, veri: v })).status, 200); assert.equal((await put({ rev: 0, veri: H.bosVeri() })).status, 409);
  assert.equal((await put({ rev: 1, veri: v })).status, 200);
  assert.equal((await fetch(U + '/..%2fserver.js')).status, 404);
  const oku = (ad, s, claudeIle = false) => fetch(U + '/api/oku', { method: 'POST', headers: { origin: U }, body: JSON.stringify({ dosyalar: [{ ad, b64: Buffer.from(s).toString('base64') }], claudeIle }) });
  const r = await (await oku('a.csv', 'Tarih;Açıklama;Tutar\n03.11.2026;DIZI;10\n03.12.2026;DIZI;10\n')).json(); assert.equal(r.bulunan[0].ad, 'DIZI');
  assert.match((await (await oku('a.pdf', '%PDF-1.7 /Encrypt', true)).json()).hata, /şifreli/); assert.match((await (await oku('a.pdf', '%PDF-1.7')).json()).hata, /yalnız Claude/);
  assert.match((await (await oku('a.pdf', '%PDF-1.7', true)).json()).hata, /Claude Code bulunamadı/);
  await kapat(p); fs.writeFileSync(path.join(veri, 'veri.json'), '{bozuk'); p = await ac();
  assert.equal((await al()).veri.abonelikler.length, 1, 'yedekten döner'); assert.ok(fs.readdirSync(veri).some(f => f.includes('.bozuk-')));
});
