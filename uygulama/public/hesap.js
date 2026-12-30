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
  const GRUPLAR = [['ev', 'Ev'], ['market', 'Market'], ['yeme', 'Yeme içme'], ['ulasim', 'Ulaşım'], ['abone', 'Abonelikler'], ['giyim', 'Giyim'], ['saglik', 'Sağlık'], ['diger', 'Diğer']];
  // para yalnız gösterimi değiştirir, tutar çevrilmez. gorunum: her sayfada son seçilen grafik.
  const AYAR = { dil: 'tr', para: 'TRY', kurus: false, bildirim: true, gorunum: {} };
  // Yeni kullanıcı paketin diliyle başlar (İngilizce pakette 'en' olur). Dili yazılı olmayan eski kayıt Türkçe görünüyordu, öyle kalır (AYAR, tamamla).
  const ILKDIL = 'tr';
  const bosVeri = () => ({ ayar: { ...AYAR, dil: ILKDIL, gorunum: {} }, gruplar: GRUPLAR.map(([id, ad]) => ({ id, ad, sinir: 0, say: true })), islemler: [], ekstreler: [], kurallar: {}, abonelikler: [], degil: [], biten: [] });
  // İlk sürümün yalnız abonelik tutan verisi de açılır.
  const tamamla = v => { const { sorulacak = [], ...k } = v; return { ...bosVeri(), ...k, ayar: { ...AYAR, ...k.ayar, gorunum: { ...k.ayar?.gorunum } }, abonelikler: [...(k.abonelikler || []), ...sorulacak] }; };

  /* ---------- işlemler ve gruplar ----------
     tutar: cepten çıkan para artı, giren eksi. g: grup kimliği, '+' gelir, '-' sayılmaz, '?' sorulacak. elle: kullanıcının kendi eklediği.
     e: işlemin geçtiği ekstrelerin kimlikleri. elAd: ekstrede de çıkan elle kaydın kendi adı; ekstre silinirse kayıt bu adla geri gelir. */
  const kurus = l => Math.round(l.reduce((t, x) => t + x.tutar, 0) * 100) / 100;
  const ayi = x => x.tarih.slice(0, 7);
  const aylar = v => [...new Set(v.islemler.map(ayi))].sort();
  // ay: 'YYYY-AA' ya da tek gün için 'YYYY-AA-GG'
  const grupToplam = (v, g, ay, gun = 31) => kurus(v.islemler.filter(x => x.g === g && x.tarih.startsWith(ay) && +x.tarih.slice(8) <= gun));
  const toplam = (v, ay, gun) => Math.round(v.gruplar.filter(g => g.say).reduce((t, g) => t + grupToplam(v, g.id, ay, gun), 0) * 100) / 100;
  const gelir = (v, ay) => -grupToplam(v, '+', ay) || 0;
  // Takvim için: günün toplama katılan harcaması ve geliri.
  function gunler(v, ay) { const say = new Set(v.gruplar.filter(g => g.say).map(g => g.id)), M = {}; for (const x of v.islemler) if (ayi(x) === ay) { const d = M[x.tarih] ??= { cikan: 0, giren: 0, adet: 0 }; d.adet++; if (say.has(x.g)) d.cikan += x.tutar; else if (x.g === '+') d.giren -= x.tutar; } return M; }
  // Son ayın ekstresi ayın ortasında bittiyse önceki ayın da yalnız aynı günlerine bakılır. Önceki ay baştan eksikse karşılaştırma yapılmaz.
  function onceki(v, ay) {
    if (v.islemler.some(x => !x.elle)) v = { ...v, islemler: v.islemler.filter(x => !x.elle) }; // elle eklenenler ekstrenin nerede bittiğini göstermez
    const A = aylar(v), p = ayEkle(ay + '-01', -1).slice(0, 7); if (!A.includes(p) || !A.includes(ay)) return null;
    if (p === A[0] && v.islemler.filter(x => ayi(x) === p).every(x => +x.tarih.slice(8) > 5)) return null;
    const son = Math.max(...v.islemler.filter(x => ayi(x) === ay).map(x => +x.tarih.slice(8)));
    return { ay: p, gun: ay === A.at(-1) && son < gunSay(ay) - 2 ? son : 31 };
  }
  const gunSay = ay => { const [y, a] = ay.split('-').map(Number); return new Date(y, a, 0).getDate(); };

  // Aynı kişiye giden ve ondan gelen para ayrı hatırlanır.
  const kuralAnahtari = x => { const k = anahtar(x.ham); return k && x.tutar < 0 ? '+' + k : k; };
  // Tek işlemi ya da aynı iş yerinin hepsini gruba koyar; "hep" sonraki ekstreler için de geçerlidir.
  function grupla(v, x, g, hep, kimlik) {
    const k = anahtar(x.ham), kk = kuralAnahtari(x); if (hep && k) { v.kurallar[kk] = g; for (const y of v.islemler) if (kuralAnahtari(y) === kk) y.g = g; } else x.g = g;
    if (g !== 'abone' || x.tutar < 0 || !k || v.abonelikler.some(a => a.anahtar === k)) return;
    v.degil = v.degil.filter(d => d !== k); const o = v.islemler.filter(y => anahtar(y.ham) === k && y.tutar > 0);
    if (o.length) aboneBirlestir(v, [{ ad: x.ham.slice(0, 60), ham: x.ham, donem: 'ay', odemeler: o }], kimlik);
  }
  function grupBirlestir(v, a, b) { for (const x of v.islemler) if (x.g === a) x.g = b; for (const k in v.kurallar) if (v.kurallar[k] === a) v.kurallar[k] = b; v.gruplar = v.gruplar.filter(g => g.id !== a); }
  // Silinen grubun işlemleri kaybolmaz, yeniden sorulur.
  function grupSil(v, id) { for (const x of v.islemler) if (x.g === id) x.g = '?'; for (const k in v.kurallar) if (v.kurallar[k] === id) delete v.kurallar[k]; v.gruplar = v.gruplar.filter(g => g.id !== id); }
  // Aynı adla ikinci grup açılmaz, var olan döner.
  function grupAc(v, ad, kimlik) { ad = ad.trim(); let g = v.gruplar.find(g => sade(g.ad) === sade(ad)); if (!g) v.gruplar.push(g = { id: kimlik(), ad, sinir: 0, say: true }); return g; }

  // Okunan dosyaları eldeki veriye ekler. Üst üste binen ekstrelerde aynı işlem ikinci kez sayılmaz.
  // adlar: dosyaların adı; ekstre sonradan silinebilsin diye saklanır.
  function aktar(veri, dosyalar, kimlik, adlar = []) {
    const v = structuredClone(veri), ab = new Map(); let yeni = 0; const imza = x => `${x.tarih}|${x.tutar.toFixed(2)}|${anahtar(x.ham).split(' ')[0]}`;
    for (const [no, L] of dosyalar.entries()) {
      const eski = new Map(), B = []; for (const x of v.islemler) if (!x.elle) eski.set(imza(x), [...(eski.get(imza(x)) || []), x]);
      for (const { ab: a, ...x } of L) {
        const k = anahtar(x.ham), i = imza(x); if (a && k && !v.degil.includes(k)) ab.set(k, ab.get(k) || { ...a, ham: x.ham });
        if (eski.get(i)?.length) { B.push(eski.get(i).shift()); continue; }
        // Elle yazılmış kayıt ekstrede de çıkarsa iki kez sayılmaz: ekstredeki kalır, seçilen grup korunur. Aynı gün ve tutarda birkaç kayıt varsa önce adı tutan eşleşir.
        const ayni = y => y.elle && y.tarih === x.tarih && y.tutar === x.tutar; let el = v.islemler.findIndex(y => ayni(y) && imza(y) === i); if (el < 0) el = v.islemler.findIndex(ayni); if (el >= 0) { const { id, g, ham } = v.islemler[el]; B.push(v.islemler[el] = { ...x, id, g, elAd: ham }); continue; }
        const kk = kuralAnahtari(x), kural = k && Object.hasOwn(v.kurallar, kk) ? v.kurallar[kk] : null;
        v.islemler.push({ ...x, id: kimlik(), g: kural ?? (x.g === 'abone' && v.degil.includes(k) ? '?' : x.g) }); B.push(v.islemler.at(-1)); yeni++;
      }
      // Aynı ekstre yeniden verilirse listeye ikinci kez girmez.
      if (!B.length || v.ekstreler.some(s => B.every(x => x.e?.includes(s.id)) && v.islemler.filter(x => x.e?.includes(s.id)).length === B.length)) continue;
      const s = { id: kimlik(), ad: adlar[no] || '', tarih: bugun() }; v.ekstreler.push(s); for (const x of B) x.e = [...(x.e || []), s.id];
    }
    const bitis = v.islemler.reduce((q, x) => x.tarih > q ? x.tarih : q, ''), once = v.abonelikler.length;
    // Son işlemden 45 günden önce kesilmiş aylık ödeme zaten bitmiştir.
    aboneBirlestir(v, [...ab].map(([k, a]) => ({ ...a, odemeler: v.islemler.filter(x => x.tutar > 0 && anahtar(x.ham) === k) })).filter(a => a.odemeler.length && (a.donem !== 'ay' || gunFarki(a.odemeler.reduce((q, x) => x.tarih > q ? x.tarih : q, ''), bitis) <= 45)), kimlik);
    return { veri: v, yeni, abone: v.abonelikler.length - once };
  }
  // Ekstre listesi tutulmadan önce eklenenlerin hangi dosyadan geldiği bilinmez; hepsi tek satırda 'eski' olarak durur.
  const ekstredeMi = (x, id) => id === 'eski' ? !x.elle && !x.e : !!x.e?.includes(id);
  // Başka ekstrede de geçen ve elle yazılmış işlemler kalır; yalnız bu ekstreden bilinen abonelik de çıkar.
  function ekstreSil(v, id) {
    const giden = [];
    v.islemler = v.islemler.flatMap(x => {
      if (!ekstredeMi(x, id)) return [x]; const { e = [], elAd, ...y } = x, kalan = e.filter(s => s !== id);
      if (kalan.length) return [{ ...x, e: kalan }]; if (elAd) return [{ ...y, ham: elAd, elle: true }]; giden.push(x); return [];
    });
    v.ekstreler = v.ekstreler.filter(s => s.id !== id);
    v.abonelikler = v.abonelikler.filter(a => {
      const bu = x => x.tutar > 0 && anahtar(x.ham) === a.anahtar; if (!a.kez || !giden.some(bu)) return true;
      const o = v.islemler.filter(bu).sort((x, y) => x.tarih < y.tarih ? -1 : 1), son = o.at(-1); if (!son) return false;
      if (son.tarih < a.son && giden.some(x => bu(x) && x.tarih === a.son)) Object.assign(a, { son: son.tarih, tutar: son.tutar, eski: oncekiTutar(o) });
      return true;
    });
  }
  const artti = (y, e) => y > e * 1.02 ? e : 0;
  // Sıralı ödemelerde son tutardan önceki farklı tutar; zam değilse 0.
  const oncekiTutar = o => { const s = o.at(-1).tutar, f = o.findLast(x => x.tutar !== s); return f ? artti(s, f.tutar) : 0; };
  // Verilmiş kararlar ve "abonelik değil" cevapları korunur.
  function aboneBirlestir(v, bulunan, kimlik) {
    for (const b of bulunan) {
      const k = anahtar(b.ham) || anahtar(b.ad), o = [...b.odemeler].sort((x, y) => x.tarih < y.tarih ? -1 : 1), son = o.at(-1);
      if (!k || !son || v.degil.includes(k) || v.biten.some(x => x.anahtar === k && son.tarih <= x.tarih)) continue;
      const var_ = v.abonelikler.find(x => x.anahtar === k || sade(x.ad) === sade(b.ad));
      if (var_) {
        if (son.tarih <= var_.son) continue;
        if (son.tutar !== var_.tutar) { var_.eski = artti(son.tutar, var_.tutar); var_.tutar = son.tutar; }
        var_.son = son.tarih; continue;
      }
      v.abonelikler.push({ id: kimlik(), ad: b.ad, anahtar: k, ham: b.ham, tutar: son.tutar, donem: b.donem, son: son.tarih, eski: oncekiTutar(o), karar: '', kez: o.length });
    }
  }

  // Önümüzdeki n ayda aboneliklere gidecek para; yıllık olan yalnız kendi ayında sayılır.
  function odemeAylari(l, n = 12, gun = bugun()) {
    return Array.from({ length: n }, (_, i) => { const ay = ayEkle(gun.slice(0, 7) + '-01', i).slice(0, 7); return { ay, t: l.reduce((t, a) => { const s = sonraki(a, gun).slice(0, 7); return t + (a.donem === 'ay' ? (s <= ay ? a.tutar : 0) : s === ay || ayEkle(s + '-01', 12).slice(0, 7) === ay ? a.tutar : 0); }, 0) }; });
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
  // Çok küçük paylar okunur kalsın diye en az belli bir alan alır; tutar üstünde yazdığı için oran biraz kayabilir.
  function bol(l, W, H, deger = yillik) {
    const ham = l.reduce((t, a) => t + deger(a), 0), en_az = ham * Math.min(.05, .6 / l.length), pay = a => Math.max(deger(a), en_az), top = l.reduce((t, a) => t + pay(a), 0);
    const D = [...l].sort((a, b) => deger(b) - deger(a)).map(a => ({ a, s: pay(a) / top * W * H })), cik = [];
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
  const H = { ILKDIL, yazTarih, okuTarih, bugun, gunFarki, ayEkle, sonraki, yillik, topla, zamYuzde, sade, anahtar, bosVeri, tamamla, aylar, ayi, grupToplam, toplam, gelir, gunler, kuralAnahtari, onceki, grupla, grupBirlestir, grupSil, grupAc, aktar, ekstredeMi, ekstreSil, odemeAylari, hatirlat, bol };
  if (typeof module !== 'undefined') module.exports = H; else kok.Hesap = H;
})(globalThis);
