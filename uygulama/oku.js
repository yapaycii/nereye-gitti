// Ekstre okuma: CSV'yi ayrıştırır, Claude'un cevabını denetler, Claude yoksa tekrar eden ödemeleri kuralla bulur.
'use strict';
const { sade, anahtar, gunFarki, yazTarih } = require('./public/hesap.js');
const hata = m => Object.assign(new Error(m), { kod: 422 });

function tarihOku(s) {
  s = String(s ?? '').trim(); let m, y, a, g;
  if (m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s)) [, y, a, g] = m; else if (m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})(?!\d)/.exec(s)) [, g, a, y] = m; else return null;
  y = +y < 100 ? 2000 + +y : +y; const d = new Date(y, a - 1, +g, 12);
  return d.getMonth() === a - 1 && d.getDate() === +g ? yazTarih(d) : null;
}
// 1.234,56 ve 1,234.56 ve 150,00- biçimleri
function tutarOku(s) {
  let t = String(s ?? '').replace(/TRY|TL|₺|\s/gi, ''); const eksi = /^[-−(]|-$/.test(t); t = t.replace(/[-−+()]/g, '');
  if (!/^\d[\d.,]*$/.test(t)) return NaN;
  const v = t.lastIndexOf(','), n = t.lastIndexOf('.'), ond = v > n ? (n < 0 && /^\d{1,3}(,\d{3}){2,}$/.test(t) ? -1 : v) : (v < 0 && /^\d{1,3}(\.\d{3})+$/.test(t) ? -1 : n);
  const say = ond < 0 ? t.replace(/[.,]/g, '') : t.slice(0, ond).replace(/[.,]/g, '') + '.' + t.slice(ond + 1);
  return (eksi ? -1 : 1) * Number(say);
}
function satirlar(metin) {
  const ay = [';', '\t', ','].map(c => [c, metin.split(c).length]).sort((a, b) => b[1] - a[1])[0][0], R = []; let r = [], h = '', t = false;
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

function csvOku(b) {
  let metin; try { metin = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { metin = new TextDecoder('windows-1254').decode(b); }
  const R = satirlar(metin.replace(/^\uFEFF/, '')), T = /TARIH|DATE/, U = /TUTAR|BORC|AMOUNT/;
  const bi = R.findIndex(r => r.some(h => T.test(sade(h))) && r.some(h => U.test(sade(h)) && !T.test(sade(h))));
  if (bi < 0) throw hata('Bu CSV\'nin sütunlarını tanıyamadık. Tarih, açıklama ve tutar başlıkları olmalı.');
  const B = R[bi].map(sade), bul = (...d) => { for (const x of d) { const i = B.findIndex(h => x.test(h)); if (i >= 0) return i; } return -1; };
  const it = bul(/TARIH|DATE/), borc = bul(/^BORC/), iu = borc >= 0 ? borc : bul(/TUTAR|AMOUNT/, /BORC/), ia = bul(/ACIKLAMA|DESCRIPTION/, /ISYERI|IS YERI/, /ISLEM(?!.*(TARIH|TUTAR))/);
  if (ia < 0) throw hata('Bu CSV\'de açıklama sütunu bulamadık.');
  let L = R.slice(bi + 1).map(r => ({ tarih: tarihOku(r[it]), ham: maskele(r[ia] || '').replace(/\s+/g, ' ').slice(0, 120), tutar: tutarOku(r[iu]) })).filter(x => x.tarih && x.ham && x.tutar);
  // shortcut: harcama yönünü çoğunluktaki işaret belirler; geliri giderinden çok satır olan hesapta yanlış olur.
  const eksi = L.filter(x => x.tutar < 0).length > L.length / 2; L = L.filter(x => (x.tutar < 0) === eksi).map(x => ({ ...x, tutar: Math.abs(x.tutar) }));
  if (!L.length) throw hata('Bu CSV\'de ödeme bulamadık.');
  return L;
}

// Son ekstre tarihinden 45 günden önce kesilmiş aylık ödeme zaten bitmiştir.
const suruyor = (donem, son, ekstreSonu) => donem !== 'ay' || !ekstreSonu || gunFarki(son, ekstreSonu) <= 45;

function temizle(s, satir) {
  const bitis = satir ? satir.reduce((q, x) => x.tarih > q ? x.tarih : q, '') : tarihOku(s?.sonIslem);
  // CSV'de Claude'un verdiği her ödeme dosyada gerçekten var mı diye bakılır.
  const varMi = satir && new Set(satir.map(x => `${x.tarih}|${x.tutar.toFixed(2)}`));
  return (Array.isArray(s?.abonelikler) ? s.abonelikler : []).slice(0, 100).flatMap(a => {
    const ad = String(a.ad ?? '').trim().slice(0, 60), ham = String(a.ham ?? '').trim().slice(0, 120), donem = a.donem === 'yıl' ? 'yıl' : 'ay';
    const odemeler = (Array.isArray(a.odemeler) ? a.odemeler : []).map(o => ({ tarih: tarihOku(o?.tarih), tutar: Math.round(Number(o?.tutar) * 100) / 100 })).filter(o => o.tarih && o.tutar > 0 && (!varMi || varMi.has(`${o.tarih}|${o.tutar.toFixed(2)}`))).sort((x, y) => x.tarih < y.tarih ? -1 : 1);
    return ad && odemeler.length && suruyor(donem, odemeler.at(-1).tarih, bitis) ? [{ ad, ham: ham || ad, emin: a.emin === true, donem, odemeler }] : [];
  });
}

const DEGIL = /TAKSIT|KIRA|HAVALE|\bEFT\b|\bFAST\b|\bATM\b|KREDI|ELEKTRIK|DOGALGAZ|\bSU\b|MAAS|FAIZ|VERGI/;
function kural(L) {
  const G = new Map(), bitis = L.reduce((q, x) => x.tarih > q ? x.tarih : q, '');
  for (const x of L) if (!DEGIL.test(sade(x.ham))) { const k = anahtar(x.ham); if (k) G.set(k, [...(G.get(k) || []), x]); }
  return [...G.values()].flatMap(g => {
    g.sort((x, y) => x.tarih < y.tarih ? -1 : 1); const T = g.map(x => x.tutar);
    const aylik = g.length > 1 && g.every((x, i) => !i || (n => n >= 25 && n <= 36)(gunFarki(g[i - 1].tarih, x.tarih))) && Math.max(...T) <= Math.min(...T) * 1.5;
    return aylik && suruyor('ay', g.at(-1).tarih, bitis) ? [{ ad: g[0].ham.slice(0, 60), ham: g[0].ham, emin: false, donem: 'ay', odemeler: g.map(({ tarih, tutar }) => ({ tarih, tutar })) }] : [];
  });
}
module.exports = { tarihOku, tutarOku, csvOku, maskele, temizle, kural, hata };
