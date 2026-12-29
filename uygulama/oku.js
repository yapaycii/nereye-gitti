// Ekstre okuma: CSV'yi ayrıştırır, Claude'un cevabını denetler, okunan toplamı ekstredekiyle karşılaştırır.
'use strict';
const { sade, anahtar, yazTarih } = require('./public/hesap.js');
const { cevir } = require('./public/dil.js');
// p: metindeki {0}, {1} yerlerine girecekler; çeviri cevap verilirken yapılır.
const hata = (m, ...p) => Object.assign(new Error(cevir('tr', m, ...p)), { kod: 422, m, p });

function tarihOku(s) {
  s = String(s ?? '').trim(); let m, y, a, g;
  if (m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s)) [, y, a, g] = m; else if (m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})(?!\d)/.exec(s)) [, g, a, y] = m; else return null;
  y = +y < 100 ? 2000 + +y : +y; const d = new Date(y, a - 1, +g, 12);
  return d.getMonth() === a - 1 && d.getDate() === +g ? yazTarih(d) : null;
}
// 1.234,56 ve 1,234.56 ve 150,00- biçimleri
function tutarOku(s) {
  let t = String(s ?? '').replace(/TRY|TL|EUR|USD|GBP|CHF|AZN|[₺€$£₼]|\s/gi, ''); const eksi = /^[-−(]|-$/.test(t); t = t.replace(/[-−+()]/g, '');
  if (!/^\d[\d.,]*$/.test(t)) return NaN;
  const v = t.lastIndexOf(','), n = t.lastIndexOf('.'), ond = v > n ? (n < 0 && /^\d{1,3}(,\d{3}){2,}$/.test(t) ? -1 : v) : (v < 0 && /^\d{1,3}(\.\d{3})+$/.test(t) ? -1 : n);
  const say = ond < 0 ? t.replace(/[.,]/g, '') : t.slice(0, ond).replace(/[.,]/g, '') + '.' + t.slice(ond + 1);
  return (eksi ? -1 : 1) * Number(say);
}
function satirlar(metin, ay) {
  const R = []; let r = [], h = '', t = false;
  for (let i = 0; i < metin.length; i++) {
    const c = metin[i];
    if (t) { if (c === '"') { if (metin[i + 1] === '"') { h += '"'; i++; } else t = false; } else h += c; }
    else if (c === '"' && !h.trim()) { t = true; h = ''; }
    else if (c === ay) { r.push(h.trim()); h = ''; }
    else if (c === '\n') { r.push(h.trim()); R.push(r); r = []; h = ''; }
    else if (c !== '\r') h += c;
  }
  if (h || r.length) { r.push(h.trim()); R.push(r); }
  return R;
}
const maskele = s => s.replace(/\bTR\s?\d{2}(?:\s?\d){22}\b/gi, '[gizli]').replace(/\b\d{4}[ -]?\d{2}[\d*xX]{2}[ -]?[\d*xX]{4}[ -]?[\d*xX]{0,3}\d{1,4}\b/g, '[gizli]').replace(/\b(?:\d[ -]?){12,}\d\b/g, '[gizli]');

// Başlıklar Türkçe, Almanca ya da İngilizce olabilir.
const TARIH_B = /TARIH|DATE(?!I)|DATUM|BUCHUNGSTAG|^BUCHUNG$/, TUTAR_B = /TUTAR|AMOUNT|BETRAG|UMSATZ(?!ART|TYP|ANZEIGE)|^(BORC|SOLL|DEBIT)/, YABANCI = /DOVIZ|YABANCI|ORIJINAL|ORIGINAL|FOREIGN|FREMD/;
const BAKIYE_SATIRI = /^(DEVREDEN|DEVIR|ONCEKI|ACILIS|KAPANIS|DONEM (BASI|SONU))\b.*BAKIYE|^(ANFANGS|END)SALDO|^(OPENING|CLOSING) BALANCE/;
function csvOku(b) {
  let metin; const utf16 = b[0] === 0xFF && b[1] === 0xFE; try { metin = new TextDecoder(utf16 ? 'utf-16le' : 'utf-8', { fatal: true }).decode(b); } catch { metin = new TextDecoder('windows-1254').decode(b); }
  metin = metin.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  // Ayraç, başlığı bulan ayraçtır; açıklamalardaki virgüller yanıltmasın.
  const baslik = R => R.findIndex(r => r.some(h => TARIH_B.test(sade(h))) && r.some(h => TUTAR_B.test(sade(h)) && !TARIH_B.test(sade(h))));
  const R = [';', '\t', ','].map(c => satirlar(metin, c)).find(R => baslik(R) >= 0), bi = R ? baslik(R) : -1;
  if (bi < 0) throw hata('Bu CSV\'nin sütunlarını tanıyamadık. Tarih, açıklama ve tutar başlıkları olmalı.');
  const B = R[bi].map(sade), bul = (...d) => { for (const x of d) { const i = B.findIndex(h => x.test(h)); if (i >= 0) return i; } return -1; };
  const it = bul(/ISLEM TARIHI|BUCHUNG/, /^(?!.*(VALOR|WERT|VALUE)).*(TARIH|DATE|DATUM)/, TARIH_B), borc = bul(/^(BORC|SOLL|DEBIT)(?!.*(ALACAK|HABEN|CREDIT))/), alacak = borc < 0 ? -1 : bul(/^(ALACAK|HABEN|CREDIT)/), ba = bul(/^BORC.*ALACAK|^B ?\/ ?A$|^SOLL.*HABEN|^DEBIT.*CREDIT/);
  // Yabancı para sütunu yalnız başka tutar sütunu yoksa kullanılır; yoksa dövizi boş satırlar kaybolur.
  const tl = B.findIndex(h => /TUTAR|AMOUNT|BETRAG|UMSATZ(?!ART|TYP|ANZEIGE)/.test(h) && !YABANCI.test(h) && !TARIH_B.test(h)), iu = borc >= 0 ? borc : tl >= 0 ? tl : bul(/TUTAR|AMOUNT|BETRAG/, /BORC(?!.*ALACAK)/);
  // Açıklaması boş satırda sıradaki uygun sütuna bakılır.
  const ia = [...new Set([/ACIKLAMA|DESCRIPTION|BESCHREIBUNG/, /ISYERI|IS YERI/, /BEGUNSTIGT|EMPF.NGER|AUFTRAGGEBER|PAYEE/, /VERWENDUNGSZWECK/, /BUCHUNGSTEXT/, /ISLEM(?!.*(TARIH|TUTAR))/].map(x => bul(x)).filter(i => i >= 0))];
  if (!ia.length) throw hata('Bu CSV\'de açıklama sütunu bulamadık.');
  const ham = r => maskele(ia.map(i => r[i]).find(Boolean) || '').replace(/\s+/g, ' ').slice(0, 120);
  // Bankanın yazdığı yön varsa o geçerlidir: ayrı Borç ve Alacak sütunları ya da B/A işareti.
  const tutarYon = r => { const t = tutarOku(r[iu]); if (alacak >= 0) return { giren: !t, tutar: Math.abs(t || tutarOku(r[alacak])) }; return ba >= 0 && ba !== iu ? { giren: /^[AHC]/.test(sade(r[ba])), tutar: Math.abs(t) } : { tutar: t }; };
  // Tarihi, açıklaması ya da tutarı okunamayan işlem satırları sayılır; toplam, bakiye ve boş satırlar işlem değildir.
  const S = R.slice(bi + 1).filter(r => !BAKIYE_SATIRI.test(sade(ham(r)))), tutarYazi = r => (r[iu] || '') + (alacak >= 0 ? r[alacak] || '' : '');
  const atlanan = S.filter(r => /\d/.test(r[it]) && tutarYazi(r) && tutarYon(r).tutar !== 0 && (!tarihOku(r[it]) || !ham(r) || Number.isNaN(tutarYon(r).tutar))).length;
  let L = S.map(r => ({ tarih: tarihOku(r[it]), ham: ham(r), ...tutarYon(r) })).filter(x => x.tarih && x.ham && x.tutar);
  // Bakiye sütunu olan ya da maaşın artı yazıldığı hesap ekstresinde eksi çıkan paradır.
  // shortcut: bakiye de yön de yoksa harcama yönünü çoğunluktaki işaret belirler; geliri giderinden çok satır olan ekstrede yanlış olur.
  const eksili = L.filter(x => x.tutar < 0).length, eksi = eksili > (B.some(h => /BAKIYE|SALDO|BALANCE/.test(h)) || L.some(x => x.tutar > 0 && /\b(MAAS|SALARY|GEHALT|LOHN)\b/.test(sade(x.ham))) ? 0 : L.length / 2); L = L.map(x => ({ ...x, giren: x.giren ?? (x.tutar < 0) !== eksi, tutar: Math.abs(x.tutar) }));
  if (!L.length) throw hata('Bu CSV\'de ödeme bulamadık.');
  return Object.assign(L, { atlanan });
}

/* İşlem: { tarih, ham, tutar, g, ab? }. g: grup kimliği, '+' gelir, '-' sayılmaz, '?' sorulacak. Giren para eksi tutarla gelir. ab: { ad, donem } abonelikse. */
const abone = x => { const ad = String(x?.abonelik ?? '').trim().slice(0, 60); return ad ? { ad, donem: x.donem === 'yıl' ? 'yıl' : 'ay' } : undefined; };
const karar = (x, giren, gruplar) => x?.grup === 'sayma' ? '-' : x?.grup === 'gelir' && giren && x.emin === true ? '+' : x?.emin === true && gruplar.some(g => g.id === x.grup) ? x.grup : '?';
const islem = (r, x, gruplar) => { const ab = abone(x); return { tarih: r.tarih, ham: r.ham, tutar: r.giren ? -r.tutar : r.tutar, g: karar(x, r.giren, gruplar), ...(ab && !r.giren ? { ab } : {}) }; };

const kurus = n => Math.round(Number(n) * 100);
function pdfTemizle(s, gruplar) {
  const L = (Array.isArray(s?.islemler) ? s.islemler : []).slice(0, 3000).map(x => ({ x, r: { tarih: tarihOku(x?.tarih), ham: maskele(String(x?.aciklama ?? '')).replace(/\s+/g, ' ').trim().slice(0, 120), tutar: kurus(x?.tutar) / 100, giren: x?.giren === true } })), D = L.filter(({ r }) => r.tarih && r.ham && r.tutar > 0);
  // Baştaki bakiye ile işlemlerin toplamı sondaki bakiyeyi vermeli; vermiyorsa okuma eksik ya da yanlıştır.
  const say = v => typeof v === 'number' && Number.isFinite(v), var_ = say(s?.ilkBakiye) && say(s?.sonBakiye), yon = s?.tur === 'kart' ? 1 : -1;
  const fark = var_ ? Math.abs(kurus(s.ilkBakiye) + yon * D.reduce((t, { r }) => t + (r.giren ? -1 : 1) * kurus(r.tutar), 0) - kurus(s.sonBakiye)) / 100 : 0;
  return { islemler: D.map(({ x, r }) => islem(r, x, gruplar)), okunan: D.length, durum: !var_ ? 'yok' : fark || D.length < L.length ? 'fark' : 'tam', fark };
}
// CSV'de tutarlar dosyadan gelir; Claude'a her açıklama bir kez, numarasıyla sorulur.
function csvGrupla(L) { const G = new Map(); for (const r of L) { const k = (r.giren ? '+' : '') + (anahtar(r.ham) || r.ham); G.set(k, [...(G.get(k) || []), r]); } return [...G.values()]; }
function csvTemizle(s, G, gruplar) { const C = new Map((Array.isArray(s?.kararlar) ? s.kararlar : []).map(x => [x?.no, x])); return G.flatMap((g, i) => g.map(r => islem(r, C.get(i + 1), gruplar))); }
module.exports = { tarihOku, tutarOku, csvOku, maskele, pdfTemizle, csvGrupla, csvTemizle, hata };
