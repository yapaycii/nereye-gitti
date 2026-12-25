// Hesaplar: hem tarayıcı hem sunucu kullanır. Para ve tarih işlerini Claude değil burası yapar.
'use strict';
(function (kok) {
  const iki = n => String(n).padStart(2, '0');
  const yazTarih = d => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
  const okuTarih = s => { const [y, a, g] = s.split('-').map(Number); return new Date(y, a - 1, g, 12); };
  const bugun = () => yazTarih(new Date());
  const gunFarki = (a, b) => Math.round((okuTarih(b) - okuTarih(a)) / 864e5);
  // 31 Ocak + 1 ay = 28 Şubat: ayın son gününü aşmaz.
  function ayEkle(s, n) { const d = okuTarih(s), g = d.getDate(), y = new Date(d.getFullYear(), d.getMonth() + n, 1, 12); y.setDate(Math.min(g, new Date(y.getFullYear(), y.getMonth() + 1, 0).getDate())); return yazTarih(y); }
  // Bilinen ödeme gününden başlayarak bugün ya da sonrasındaki ilk ödeme.
  function sonraki(a, gun = bugun()) { const adim = a.donem === 'ay' ? 1 : 12; let k = 0, t = a.son; while (t < gun && k < 1200) t = ayEkle(a.son, adim * ++k); return t; }
  const yillik = a => a.donem === 'ay' ? a.tutar * 12 : a.tutar;
  const topla = l => l.reduce((t, a) => t + yillik(a), 0);
  const zamYuzde = a => a.eski && a.tutar > a.eski ? Math.round((a.tutar / a.eski - 1) * 100) : 0;
  const sade = s => String(s ?? '').toLocaleUpperCase('tr').replace(/[İIŞĞÜÖÇ]/g, c => 'IISGUOC'['İIŞĞÜÖÇ'.indexOf(c)]);
  // Aynı üye iş yerini sonraki ekstrede tanımak için: uzun işlem numaraları ve işaretler atılır.
  const anahtar = s => sade(s).replace(/\d{5,}/g, ' ').replace(/[^A-Z0-9]+/g, ' ').trim();
  const bosVeri = () => ({ abonelikler: [], sorulacak: [], degil: [], biten: [] });

  // Okunan ekstreyi eldeki listeye ekler. Verilmiş kararlar ve "abonelik değil" cevapları korunur.
  function birlestir(veri, bulunan, kimlik) {
    const v = structuredClone(veri), say = { yeni: 0, guncel: 0 };
    for (const b of bulunan) {
      const k = anahtar(b.ham) || anahtar(b.ad), o = [...b.odemeler].sort((x, y) => x.tarih < y.tarih ? -1 : 1), son = o.at(-1);
      if (!k || !son || v.degil.includes(k)) continue;
      if (v.biten.some(x => x.anahtar === k && son.tarih <= x.tarih)) continue;
      const es = x => x.anahtar === k || sade(x.ad) === sade(b.ad), var_ = v.abonelikler.find(es) || v.sorulacak.find(es);
      const farkli = o.findLast(x => x.tutar !== son.tutar), artti = (y, e) => y > e * 1.02 ? e : 0;
      if (var_) {
        if (son.tarih <= var_.son) continue;
        if (son.tutar !== var_.tutar) { var_.eski = artti(son.tutar, var_.tutar); var_.tutar = son.tutar; }
        var_.son = son.tarih; say.guncel++; continue;
      }
      (b.emin ? v.abonelikler : v.sorulacak).push({ id: kimlik(), ad: b.ad, anahtar: k, ham: b.ham, tutar: son.tutar, donem: b.donem, son: son.tarih, eski: farkli ? artti(son.tutar, farkli.tutar) : 0, karar: '', kez: o.length });
      say.yeni++;
    }
    return { veri: v, ...say };
  }

  // Bugün haber verilecekler. Kalsın denen aylıklar susar; yıllık ödeme bir hafta önceden hep söylenir.
  function hatirlat(abonelikler, haberli, gun = bugun()) {
    return abonelikler.flatMap(a => {
      const t = sonraki(a, gun), n = gunFarki(gun, t);
      if (haberli[a.id] === t || n > (a.donem === 'ay' ? 3 : 7) || (a.donem === 'ay' && a.karar === 'kalsin')) return [];
      return [{ id: a.id, tarih: t, gun: n, a }];
    });
  }

  // Alanı tutara göre, kareye yakın dikdörtgenlere böler (squarified treemap).
  function bol(l, W, H) {
    const top = topla(l), D = [...l].sort((a, b) => yillik(b) - yillik(a)).map(a => ({ a, s: yillik(a) / top * W * H })), cik = [];
    let x = 0, y = 0, w = W, h = H;
    const kotu = (r, k) => { const t = r.reduce((q, d) => q + d.s, 0); return Math.max(...r.map(d => Math.max(k * k * d.s / (t * t), t * t / (k * k * d.s)))); };
    while (D.length) {
      const k = Math.min(w, h), r = [D.shift()];
      while (D.length && kotu([...r, D[0]], k) <= kotu(r, k)) r.push(D.shift());
      const t = r.reduce((q, d) => q + d.s, 0), en = t / k; let o = 0;
      for (const d of r) { const u = d.s / en; cik.push(w >= h ? { a: d.a, x, y: y + o, w: en, h: u } : { a: d.a, x: x + o, y, w: u, h: en }); o += u; }
      if (w >= h) { x += en; w -= en; } else { y += en; h -= en; }
    }
    return cik;
  }
  const H = { yazTarih, okuTarih, bugun, gunFarki, ayEkle, sonraki, yillik, topla, zamYuzde, sade, anahtar, bosVeri, birlestir, hatirlat, bol };
  if (typeof module !== 'undefined') module.exports = H; else kok.Hesap = H;
})(globalThis);
