// Beş görünüm: harita, pasta, çubuk, aylar, akış. Hepsi HTML metni döndürür; genişliği app.js verir.
// Dilim: { ad, t, s: durum sınıfı, renk, sinir?, z?: etiket, veri: data-* özniteliği, soz }. Renk varlığa bağlıdır, sıralama değişince değişmez.
'use strict';
const Grafik = (() => {
  // Mavi (#5b9bf0) burada yok, Kalan'a ayrıldı. Yan yana renkler renk körlüğü için denendi; dokuzuncu ve sonrası gri kalır, adları zaten yanında yazar.
  const RENK = ['#38c6bd', '#ff7b61', '#6a4ce2', '#dfa600', '#ee7fac', '#2f7d32', '#5c3a1e', '#b03a6e'], renk = i => RENK[i] || '#8b8981';
  const yuz = (a, b) => b ? a / b * 100 : 0, sirala = L => [...L].sort((a, b) => b.t - a.t);
  const ozn = (x, yazi) => `${x.veri} data-ipucu="${yazi(x)}" aria-label="${yazi(x)}"`;

  function harita(L, W, Y, { tl, kisa = tl, yazi }) {
    return `<ul class="harita">${Hesap.bol(L, W, Y, x => x.t).map(({ a, ...b }, i) => {
      const dar = b.w < 100 || b.h < 72, ic = b.w - (dar ? 19 : 36), sig = (n, k) => ic / (n * k), tutar = sig(tl(a.t).length, .54) < 12 ? kisa(a.t) : tl(a.t), f = Math.min(60, Math.sqrt(b.w * b.h) / 6.2, sig(tutar.length, .54)), uzun = a.ad.split(' ').reduce((q, k) => Math.max(q, k.length), 0);
      return `<li style="--i:${i}"><button class="blok ${a.s}${dar ? ' dar' : ''}" ${ozn(a, yazi)} style="left:${b.x / W * 100}%;top:${b.y / Y * 100}%;width:${b.w / W * 100}%;height:${b.h / Y * 100}%"><span><span><span class="ad" style="font-size:${Math.max(12, Math.min(22, Math.max(15, f * .55), sig(uzun, .6)))}px">${a.ad}</span>${a.z && b.w > 130 && b.h > 110 ? `<span class="zam" style="margin-top:6px">${a.z}</span>` : ''}</span>${b.h > 56 && f >= 12 ? `<span class="tut" style="font-size:${f}px">${tutar}</span>` : ''}</span></button></li>`;
    }).join('')}</ul>`;
  }

  // Çok küçük dilim de seçilebilsin diye en az belli bir yay alır; gerçek oran ve tutar listede yazar.
  function pasta(L, { tl, yazi, orta, yuzde = String }) {
    const S = sirala(L), top = S.reduce((q, x) => q + x.t, 0), pay = x => Math.max(x.t, top * Math.min(.035, .6 / S.length)), yay = S.reduce((q, x) => q + pay(x), 0), R = 100, r = 62; let a = -Math.PI / 2;
    const n = (q, y) => `${(q * Math.cos(y)).toFixed(2)} ${(q * Math.sin(y)).toFixed(2)}`;
    const dilim = S.map(x => { const d = Math.min(pay(x) / yay, .9999) * 2 * Math.PI, b = a + d, u = d > Math.PI ? 1 : 0, y = `<path ${x.veri} data-ipucu="${yazi(x)}" fill="${x.renk}" d="M${n(R, a)}A${R} ${R} 0 ${u} 1 ${n(R, b)}L${n(r, b)}A${r} ${r} 0 ${u} 0 ${n(r, a)}Z"/>`; a = b; return y; }).join('');
    return `<div class="pasta"><div class="halka"><svg viewBox="-103 -103 206 206" aria-hidden="true">${dilim}</svg><p>${orta[0]}<b>${orta[1]}</b></p></div>
      <ul class="liste">${S.map(x => `<li><button class="satir" ${ozn(x, yazi)}><i class="renk" style="background:${x.renk}"></i><b class="yay">${x.ad}</b><span class="soft">${yuzde(Math.round(yuz(x.t, top)) || '&lt;1')}</span><span class="tut">${tl(x.t)}</span></button></li>`).join('')}</ul></div>`;
  }

  // Sınır kesik çizgiyle durur; aşan kısım ayrı renktedir. en: çubuğun tamamının karşılığı.
  function olcu(t, sinir, en, s) {
    const ic = sinir ? Math.min(t, sinir) : t;
    return `<span class="olcu ${sinir && t > sinir ? 'icinde' : s}" aria-hidden="true"><i style="width:${Math.max(0, yuz(ic, en))}%"></i>${sinir && t > sinir ? `<i class="asti" style="width:${yuz(t - sinir, en)}%"></i>` : ''}${sinir && sinir <= en ? `<u style="left:${yuz(sinir, en)}%"></u>` : ''}</span>`;
  }
  function cubuk(L, { tl, yazi }) {
    const S = sirala(L), en = Math.max(...S.map(x => Math.max(x.t, Math.min(x.sinir || 0, x.t * 4))));
    return `<ul class="cubuklar">${S.map(x => `<li><button ${ozn(x, yazi)}><b>${x.ad}</b>${olcu(x.t, x.sinir, en, x.s)}<span>${tl(x.t)}</span></button></li>`).join('')}</ul>`;
  }

  // Eksen için, verinin hemen üstünde yuvarlak bir sınır.
  const yuvarla = n => { const u = 10 ** Math.floor(Math.log10(n || 1)); return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(k => k * u >= n) * u; };
  // A: [{ ad, soz, veri, secili, S: [[{ t, renk }], ...] }]; S'nin her öğesi bir sütun, içindekiler üst üste biner.
  function aylar(A, { kisa }) {
    const boy = s => s.reduce((q, p) => q + p.t, 0), en = yuvarla(Math.max(1, ...A.flatMap(a => a.S.map(boy))));
    return `<div class="aylar"><div class="izgara" aria-hidden="true">${[1, .5, 0].map(k => `<span><b>${kisa(en * k)}</b></span>`).join('')}</div><ul>${A.map(a => { const e = a.veri ? 'button' : 'span'; return `<li><${e} class="ay${a.secili ? ' secili' : ''}" ${a.veri} data-ipucu="${a.soz}" ${a.veri ? `aria-label="${a.soz}"` : ''}><span class="sutun">${a.S.filter(s => boy(s) > 0).map(s => `<span style="height:${yuz(boy(s), en)}%">${s.filter(p => p.t > 0).map(p => `<i style="flex:${p.t} 0 0;background:${p.renk}"${p.soz ? ` data-ipucu="${p.soz}"` : ''}></i>`).join('')}</span>`).join('')}</span><small>${a.ad}</small>${a.veri ? '' : `<span class="gizli">${a.soz}</span>`}</${e}></li>`; }).join('')}</ul></div>`;
  }

  // K: kaynaklar [{ ad, t, renk }], L: hedefler; kaynaklar hedefleri sırayla doldurur.
  function akis(K, L, W, { tl, yazi }) {
    const S = L.some(x => x.kaynak !== undefined) ? [...L].sort((a, b) => a.kaynak - b.kaynak || b.t - a.t) : sirala(L), top = S.reduce((q, x) => q + x.t, 0), k = 300 / top, sag = Math.min(210, W * .42), x0 = 14, x1 = W - sag, orta = (x0 + x1) / 2;
    let y = 0; const H = S.map(x => { const b = Math.max(x.t * k, 1.5), yer = Math.max(b, 42), o = { x, b, y: y + (yer - b) / 2, m: y + yer / 2 }; y += yer + 8; return o; }); y -= 8;
    const aralik = 10, KK = K.filter(q => q.t > 0); let ky = (y - 300 - aralik * (KK.length - 1)) / 2; const N = KK.map(q => { const o = { ...q, b: q.t * k, y: ky, d: 0 }; ky += o.b + aralik; return o; });
    let ye = -99; for (const q of N) ye = q.l = Math.max(q.y + q.b / 2, ye + 40);
    let i = 0, bant = ''; for (const h of H) { let kalan = h.x.t, hy = h.y; while (kalan > .005 && N[i]) { const p = Math.min(kalan, N[i].t - N[i].d), b0 = N[i].y + N[i].d * k, b = p * k, v = p / h.x.t * h.b;
      bant += `<path ${h.x.veri} data-ipucu="${yazi(h.x)}" fill="${h.x.renk}" d="M${x0} ${b0}C${orta} ${b0} ${orta} ${hy} ${x1} ${hy}V${hy + v}C${orta} ${hy + v} ${orta} ${b0 + b} ${x0} ${b0 + b}Z"/>`; hy += v; N[i].d += p; kalan -= p; if (N[i].t - N[i].d < .005) i++; } }
    return `<div class="akis" style="height:${Math.max(y, ye + 22)}px"><svg width="${W}" height="${y}" aria-hidden="true"><g class="bant">${bant}</g>${N.map(q => `<rect y="${q.y}" width="${x0}" height="${q.b}" rx="4" fill="${q.renk}"/>`).join('')}${H.map(h => `<rect x="${x1}" y="${h.y}" width="8" height="${h.b}" rx="2" fill="${h.x.renk}"/>`).join('')}</svg>
      ${N.map(q => `<p style="left:${x0 + 10}px;top:${q.l}px">${q.ad}<b>${q.isaret || ''}${tl(q.t)}</b></p>`).join('')}${H.map(h => `<button ${ozn(h.x, yazi)} style="left:${x1 + 16}px;top:${h.m}px;width:${sag - 16}px"><span>${h.x.ad}</span><b>${tl(h.x.t)}</b></button>`).join('')}</div>`;
  }
  return { renk, harita, pasta, olcu, cubuk, aylar, akis, yuvarla };
})();
if (typeof module !== 'undefined') module.exports = Grafik;
