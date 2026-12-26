'use strict';
const { yillik, topla, zamYuzde, sonraki, gunFarki, bugun, bol, bosVeri, anahtar, sade, aylar, ayi, grupToplam, toplam, gelir, gunler, ayEkle, kuralAnahtari, onceki, grupla, grupBirlestir, grupAc, aktar } = Hesap;
const $ = i => document.getElementById(i);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tl = n => Math.round(n).toLocaleString('tr-TR') + ' TL';
const tam = n => n.toLocaleString('tr-TR', Number.isInteger(n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';
const YOL = { kapat: 'M6 6l12 12M18 6L6 18', kalem: 'M4 20l1-4L16.5 4.5a2.1 2.1 0 013 3L8 19l-4 1zM14.5 6.5l3 3', arti: 'M12 5v14M5 12h14', geri: 'M15 5l-7 7 7 7', ileri: 'M9 5l7 7-7 7', takvim: 'M4 6.5h16V20H4zM4 10.5h16M8 3.5v4M16 3.5v4', tik: 'M5 12.5l4.5 4.5L19 7.5', cop: 'M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13' };
const ik = a => `<svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><path d="${YOL[a]}"/></svg>`;
const ikon = (a, ad, veri) => `<button type="button" class="ikon" ${veri} aria-label="${esc(ad)}" title="${esc(ad)}">${ik(a)}</button>`;
const arti = (yazi, veri) => `<button type="button" class="artir" ${veri}>${ik('arti')}${yazi}</button>`;
const kimlik = () => crypto.randomUUID();
const sinif = a => a.karar || 'bekle', DURUM = { bekle: 'Karar bekliyor', kalsin: 'Kalsın', iptal: 'İptal edeceğim' };
const zam = a => zamYuzde(a) ? `%${zamYuzde(a)} zam` : '';
const gunu = a => gunFarki(bugun(), sonraki(a)), gunYazi = a => { const n = gunu(a); return n === 0 ? 'bugün' : n === 1 ? 'yarın' : `${n} gün sonra`; };
const EKSTRE = [['Market', '412,50'], ['Dizi platformu', '230,00', 1], ['Akaryakıt', '1.150,00'], ['Müzik uygulaması', '100,00', 1], ['Eczane', '186,00'], ['Spor salonu', '1.500,00', 1], ['Kafe', '145,00'], ['Oyun aboneliği', '250,00', 1], ['Kitapçı', '320,00']];
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'], ayAd = a => AYLAR[+a.slice(5, 7) - 1], gunAd = t => `${+t.slice(8)} ${ayAd(t)}`;
const hareket = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;

// sonuc: son okunan ekstrenin özeti; geri: "Geri al" denince dönülecek veri; yigin: üst üste açılan pencereler.
let V = bosVeri(), rev = 0, claudeVar = false, ekran = 'ilk', ay = '', sirayla = false, dosyalar = [], uyari = '', sonuc = null, geri = null, istek = null, kuyruk = Promise.resolve(), yigin = [], kutla = false, odak = '';
const bul = id => V.abonelikler.find(a => a.id === id), isl = id => V.islemler.find(x => x.id === id), gr = id => V.gruplar.find(g => g.id === id), gt = (id, a = ay, gun) => grupToplam(V, id, a, gun);
const grAd = id => id === '+' ? 'Gelir' : id === '-' ? 'Sayılmıyor' : id === '?' ? 'Grubu belli değil' : gr(id).ad;
const sinirDurum = g => !g.sinir ? 'yok' : gt(g.id) > g.sinir ? 'asti' : 'icinde', sinirYazi = g => !g.sinir ? 'sınır yok' : gt(g.id) > g.sinir ? `sınırı ${tl(gt(g.id) - g.sinir)} aştı` : `sınıra ${tl(g.sinir - gt(g.id))} var`;
const farkYazi = d => Math.round(d) ? `${tl(Math.abs(d))} ${d > 0 ? 'fazla' : 'az'}` : 'aynı';
// Son ay yarımsa karşılaştırma önceki ayın yalnız aynı günleriyle yapılır.
const neyeGore = o => o.gun < 31 ? `${ayAd(o.ay)} ayının ilk ${o.gun} gününe` : `${ayAd(o.ay)} ayına`;
const topT = l => l.reduce((t, x) => t + x.tutar, 0);
// Emin olunamayan işlemler iş yerine göre toplanır, en büyüğü önce sorulur.
function sorular() { const M = new Map(); for (const x of V.islemler) if (x.g === '?') { const k = kuralAnahtari(x) || x.id; M.set(k, [...(M.get(k) || []), x]); } return [...M.values()].sort((a, b) => Math.abs(topT(b)) - Math.abs(topT(a))); }

// Değişiklikler sırayla kaydedilir; başka pencerede değişmişse oradaki hali yüklenir.
function kaydet() {
  kuyruk = kuyruk.then(async () => {
    const r = await fetch('/api/veri', { method: 'PUT', body: JSON.stringify({ rev, veri: V }) }), o = await r.json();
    if (r.status === 409) { V = o.veri; rev = o.rev; uyari = o.hata; $('pencere').close(); git(ekran); } else if (!r.ok) throw new Error(o.hata); else rev = o.rev;
  }).catch(e => { uyari = `Kaydedilemedi. ${e instanceof TypeError ? 'Uygulama kapanmış olabilir, yeniden aç.' : e.message}`; $('pencere').close(); git(ekran); });
  return kuyruk;
}
// Silinen her şey bir süre geri alınabilir.
function haber(yazi, onceki_) {
  geri = onceki_; const e = $('haber'); e.innerHTML = `<span>${esc(yazi)}</span><button data-geri>Geri al</button>`; e.hidden = false;
  clearTimeout(haber.t); haber.t = setTimeout(() => { e.hidden = true; }, 10e3);
}

function haritaCiz() {
  const e = $('harita'); if (!e) return; const W = e.clientWidth, Y = e.clientHeight;
  const L = ekran === 'abone' ? V.abonelikler.map(a => ({ ad: a.ad, t: yillik(a), s: sinif(a), z: zam(a), veri: `data-ac="${esc(a.id)}"`, soz: `yılda ${tl(yillik(a))}, ${DURUM[sinif(a)]}` }))
    : V.gruplar.filter(g => g.say && gt(g.id) > 0).map(g => ({ ad: g.ad, t: gt(g.id), s: sinirDurum(g), z: sinirDurum(g) === 'asti' ? `${tl(gt(g.id) - g.sinir)} aştı` : '', veri: `data-grup="${esc(g.id)}"`, soz: `${tl(gt(g.id))}, ${sinirYazi(g)}` }));
  e.innerHTML = bol(L, W, Y, x => x.t).map(({ a, ...b }, i) => {
    const dar = b.w < 100 || b.h < 72, ic = b.w - (dar ? 19 : 36), sig = (t, n) => ic / (t.length * n), f = Math.min(60, Math.sqrt(b.w * b.h) / 6.2, sig(tl(a.t), .54)), uzun = a.ad.split(' ').reduce((q, k) => k.length > q.length ? k : q, '');
    return `<li style="--i:${i}"><button class="blok ${a.s}${dar ? ' dar' : ''}" ${a.veri} title="${esc(a.ad)}, ${a.soz}" aria-label="${esc(a.ad)}, ${a.soz}${a.z ? ', ' + a.z : ''}" style="left:${b.x / W * 100}%;top:${b.y / Y * 100}%;width:${b.w / W * 100}%;height:${b.h / Y * 100}%"><span><span><span class="ad" style="font-size:${Math.max(12, Math.min(22, Math.max(15, f * .55), sig(uzun, .6)))}px">${esc(a.ad)}</span>${a.z && b.w > 130 && b.h > 110 ? `<span class="zam" style="margin-top:6px">${a.z}</span>` : ''}</span>${b.h > 56 && f >= 12 ? `<span class="tut" style="font-size:${f}px">${tl(a.t)}</span>` : ''}</span></button></li>`;
  }).join('');
}

const secenekler = (nit, x, secili) => `<div class="secenek">${x.tutar < 0 ? `<button type="button" ${nit}="+" ${secili === undefined ? '' : `aria-pressed="${secili === '+'}"`}>Gelir</button>` : ''}${V.gruplar.map(g => `<button type="button" ${nit}="${esc(g.id)}" ${secili === undefined ? '' : `aria-pressed="${g.id === secili}"`}>${esc(g.ad)}</button>`).join('')}<button type="button" class="yeni" data-yenigrup>${ik('arti')}Yeni grup</button></div>${x.tutar < 0 ? '<small class="soft">Bir harcamanın iadesiyse o harcamanın grubunu seç, toplamdan düşülür.</small>' : ''}`;
const hepKutu = '<label class="tik"><input type="checkbox" id="hep" checked>Bundan sonra hep böyle yap</label>';
function sonucYazi() {
  if (!sonuc) return ''; const { S, yeni, abone } = sonuc, F = S.filter(x => x.durum === 'fark'), yok = S.filter(x => x.durum === 'yok');
  return F.map(x => `<p class="uyari" role="alert">${esc(x.ad)}: ${x.fark ? `okunan işlemlerle ekstredeki bakiye arasında ${tam(x.fark)} fark var.` : 'bazı satırlar okunamadı.'} Eksik ya da yanlış okunan işlem olabilir.</p>`).join('')
    + `<div class="sira"><p class="${F.length || yok.length ? '' : 'uygun'}">${yeni ? `${yeni} yeni işlem eklendi${abone ? `, ${abone} abonelik bulundu` : ''}.` : 'Bu ekstredeki işlemlerin hepsi zaten vardı.'}${S.every(x => x.durum === 'tam') ? ' Toplam, ekstredeki bakiyeyle aynı.' : ''}</p>${yeni ? '<button class="duz" data-geri>Geri al</button>' : ''}</div>`
    + (yok.length ? `<p class="soft">${yok.map(x => esc(x.ad)).join(', ')}: ekstrede başlangıç ve bitiş bakiyesi bulunamadı, toplamı kontrol edemedik.</p>` : '');
}
// Giren para artıyla, çıkan yalın yazılır.
const para = x => x.tutar < 0 ? `<span class="giren">+${tam(-x.tutar)}</span>` : tam(x.tutar);
const islemListe = (L, alt) => `<ul class="liste">${L.map(x => `<li><button class="satir" data-islem="${esc(x.id)}"><span class="yay"><b>${esc(x.ham)}</b><small>${alt(x)}</small></span><span class="tut">${para(x)}</span></button></li>`).join('')}</ul>`;

const pdfVar = () => dosyalar.some(d => /\.pdf$/i.test(d.name));
const CIZ = {
  ilk: () => `<div class="giris"><div class="soz"><h1 tabindex="-1">Bu ay paran nereye gitti?</h1><p class="soft">Banka ya da kart ekstreni ver. Harcamalarını gruplara ayıralım, gelirini ve aboneliklerini bulalım.</p>
    <div class="sira"><button class="dug" data-sec>Ekstre seç</button><button class="dug cizgili" data-yeniislem>${ik('arti')}Harcama ya da gelir yaz</button></div><small class="soft">${claudeVar ? 'PDF ya da CSV.' : 'Claude Code bulunamadı, bu yüzden yalnız CSV okunur.'} Hesap ve kart ekstreni birlikte verebilirsin, kart borcu ödemesi iki kez sayılmaz.</small></div>
    <ul class="ekstre" aria-hidden="true">${EKSTRE.map(([a, t, f], i) => `<li ${f ? `class="f" style="--n:${i / 2 | 0}"` : ''}><span>${a}</span><span>${t}</span></li>`).join('')}</ul></div>`,
  izin: () => {
    const p = pdfVar(), c = dosyalar.some(d => !/\.pdf$/i.test(d.name));
    const liste = `<div class="odeme"><ul class="dosyalar">${dosyalar.map(d => `<li><b>${esc(d.name)}</b><span class="soft">${Math.max(1, Math.round(d.size / 1024)).toLocaleString('tr-TR')} KB</span></li>`).join('')}</ul>`;
    if (!claudeVar) return `<div class="tek"><h1 tabindex="-1">${p ? 'PDF için Claude gerekiyor' : 'Ekstreye bakalım mı?'}</h1>${liste}<p>${p ? 'Bu bilgisayarda Claude Code bulunamadı. Bankandan ekstreyi CSV olarak indirebilirsin.' : 'Dosya bu bilgisayardan çıkmaz. Her iş yerinin grubunu bir kez sana sorarız, sonra hatırlarız.'}</p></div>
      <div class="sira">${p ? '<button class="dug" data-sec>Başka dosya seç</button>' : '<button class="dug" data-oku="0">Harcamaları grupla</button>'}</div></div>`;
    return `<div class="tek"><h1 tabindex="-1">${dosyalar.length > 1 ? 'Ekstrelerini' : 'Ekstreni'} Claude okusun mu?</h1>${liste}
      <p>${p ? 'PDF olduğu gibi, içindeki bütün işlemlerle kendi Claude hesabına gönderilir.' : ''} ${c ? 'CSV\'den yalnız açıklama ve tutar gönderilir; kart numarası ve IBAN silinir.' : ''} Sonuçlar bu bilgisayarda saklanır.</p></div>
      <div class="sira"><button class="dug" data-oku="1">Gönder ve grupla</button>${p ? '<button class="duz" data-git="ilk">Vazgeç</button>' : '<button class="duz" data-oku="0">Göndermeden kendim grupla</button>'}</div></div>`;
  },
  okuma: () => `<div class="tek"><h1 tabindex="-1">Ekstren okunuyor</h1><div class="bekleme" role="progressbar" aria-label="Okunuyor"><i></i></div><p class="soft">Uzun ekstrelerde bir iki dakika sürebilir.</p><div><button class="duz" data-vazgec>Vazgeç</button></div></div>`,
  onay: () => { const Q = sorular(), q = Q[0], x = q[0], n = Q.length, gir = x.tutar < 0;
    return `<div class="tek">${sonucYazi()}<h1 tabindex="-1">${gir ? 'Bu gelen para ne?' : 'Bu hangi gruba ait?'}</h1><p class="soft">${n > 1 ? `${n} ödemeden` : 'Bir ödemeden'} emin olamadık.</p>
    <div class="odeme"><div><mark>${esc(x.ham)}</mark></div><div><div class="dev orta">${gir ? '+' : ''}${tam(Math.abs(topT(q)))}</div><span class="soft">${q.length > 1 ? `${q.length} kez, son olarak ${gunAd(q.reduce((s, y) => y.tarih > s ? y.tarih : s, ''))}` : gunAd(x.tarih)}</span></div>${secenekler('data-cevap', x)}${hepKutu}</div>
    <div class="sira"><button class="duz" data-cevap="-">${gir ? 'Gelir değil, sayma' : 'Harcama değil, sayma'}</button>${n > 3 && gr('diger') ? `<button class="duz" data-kalan>Kalan harcamaların hepsi ${esc(gr('diger').ad)}</button>` : ''}</div></div>`; },
  ozet: () => {
    const A = aylar(V), i = A.indexOf(ay), G = V.gruplar.filter(g => g.say), o = onceki(V, ay), D = o ? G.map(g => ({ g, d: gt(g.id) - gt(g.id, o.ay, o.gun) })).filter(x => Math.round(x.d)).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)) : [], asan = G.filter(g => sinirDurum(g) === 'asti'), gizli = V.gruplar.filter(g => !g.say), bek = V.islemler.filter(x => x.g === '?' && ayi(x) === ay);
    const t = toplam(V, ay), gel = gelir(V, ay), f = o ? t - toplam(V, o.ay, o.gun) : 0, en = [...D].sort((a, b) => f > 0 ? b.d - a.d : a.d - b.d)[0], son = V.islemler.filter(x => ayi(x) === ay).sort((a, b) => a.tarih < b.tarih ? 1 : -1).slice(0, 5);
    return `${sonuc ? `<div class="tek sonuc">${sonucYazi()}</div>` : ''}<div class="aylik"><button class="ikon" data-ay="${A[i - 1] || ''}" aria-label="Önceki ay" ${i > 0 ? '' : 'disabled'}>${ik('geri')}</button><h1 tabindex="-1">${ayAd(ay)} ${ay.slice(0, 4)}</h1><button class="ikon" data-ay="${A[i + 1] || ''}" aria-label="Sonraki ay" ${A[i + 1] ? '' : 'disabled'}>${ik('ileri')}</button><button class="dug cizgili ufak" data-takvim>${ik('takvim')}Güne bak</button></div>
    <div class="ust"><div><p style="font-size:20px">Toplam harcama</p><div class="dev" id="toplam">${tl(t)}</div></div><p class="cumle">${!o ? (i > 0 ? `${ayAd(A[i - 1])} ayının tamamı ekstrelerinde yok, bu yüzden karşılaştırmadık.` : 'Önceki ayın ekstresini de verirsen aradaki farkı burada görürsün.') : Math.abs(f) < 100 ? `${neyeGore(o)} göre neredeyse aynı.` : `${neyeGore(o)} göre <b>${farkYazi(f)}</b> harcadın.${en ? ` En büyük fark: <b>${esc(en.g.ad)}</b>.` : ''}`}</p></div>
    <div class="gelir">${gel ? `<button data-grup="+"><span>Gelir</span><b>${tl(gel)}</b></button><p class="${gel < t ? 'eksi' : ''}"><span>${gel < t ? 'Gelirinden fazla harcadın' : 'Kalan'}</span><b>${tl(Math.abs(gel - t))}</b></p>` : arti('Gelirini ekle, ayın sonunda ne kaldığını gör', 'data-yeniislem data-g="+"')}</div>
    ${G.some(g => gt(g.id) > 0) ? '<ul class="harita" id="harita" aria-label="Harcamaların gruplara dağılımı"></ul>' : '<p class="soft" style="padding:40px 0">Bu ay gruplanmış harcama yok.</p>'}
    <ul class="anahtar"><li class="yok"><i></i>Sınır yok</li><li class="icinde"><i></i>Sınırın içinde</li><li class="asti"><i></i>Sınırı aştı</li>${gizli.length ? `<li class="soft">Toplama katılmayan: ${gizli.map(g => esc(g.ad)).join(', ')}</li>` : ''}</ul>
    ${bek.length ? `<p style="margin-top:18px">${bek.length} işlem henüz bir grupta değil, toplama katılmadı. <button class="duz" data-git="onay">Şimdi grupla</button></p>` : ''}
    <div class="iki"><section><h2>${o ? `${neyeGore(o)} göre` : 'Karşılaştırma'}</h2>${D.length ? `<ul class="liste">${D.slice(0, 4).map(({ g, d }) => `<li><button class="satir" data-grup="${esc(g.id)}"><b class="yay">${esc(g.ad)}</b><span class="tut">${farkYazi(d)}</span></button></li>`).join('')}</ul>` : `<p class="soft" style="padding-top:14px">${o ? 'Gruplarda fark yok.' : 'İki ay art arda olunca burada görünür.'}</p>`}
      <h2 style="margin-top:36px">Sınırını aşanlar</h2>${asan.length ? `<ul class="liste">${asan.map(g => `<li><button class="satir" data-grup="${esc(g.id)}"><span class="yay"><b>${esc(g.ad)}</b><small>sınır ${tl(g.sinir)}, harcanan ${tl(gt(g.id))}</small></span><span class="zam">${tl(gt(g.id) - g.sinir)} aştı</span></button></li>`).join('')}</ul>` : `<p class="soft" style="padding-top:14px">${G.some(g => g.sinir) ? 'Bu ay sınırını aşan grup yok.' : 'Henüz sınır koymadın. Bir gruba basıp aylık sınır koyabilirsin.'}</p>`}</section>
    <section><h2>Son işlemler</h2>${islemListe(son, x => `${gunAd(x.tarih)}, ${esc(grAd(x.g))}`)}${arti('Harcama ya da gelir ekle', 'data-yeniislem')}</section></div>`;
  },
  gruplar: () => { const say = V.islemler.filter(x => x.g === '-' && ayi(x) === ay); return `<h1 tabindex="-1" class="sayfa">Gruplar</h1>
    <ul class="liste tablo">${V.gruplar.map(g => `<li class="satir ${sinirDurum(g)}"><span class="yay"><button class="adi" data-grup="${esc(g.id)}">${esc(g.ad)}</button><small>${g.say ? sinirYazi(g) : 'toplama katılmıyor'}</small></span>${g.sinir ? `<span class="olcu" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, gt(g.id) / g.sinir * 100))}%"></i></span>` : ''}<span class="tut">${tl(gt(g.id))}<small>${g.sinir ? 'sınır ' + tl(g.sinir) : ayAd(ay)}</small></span>${ikon('kalem', `${g.ad} grubunu ayarla`, `data-ayar="${esc(g.id)}"`)}</li>`).join('')}<li>${arti('Grup ekle', 'data-grupekle')}</li></ul>
    ${say.length ? `<p style="margin-top:18px"><button class="duz" data-grup="-">Saymadıklarımız: ${ayAd(ay)} ayında ${say.length} işlem</button></p>` : ''}`; },
  abone: () => {
    if (!V.abonelikler.length) return `<div class="tek"><h1 tabindex="-1">Henüz abonelik yok</h1><p class="soft">Ekstrende düzenli yenilenen bir ödeme bulunca burada görünür.</p><div><button class="dug" data-ekle>${ik('arti')}Abonelik ekle</button></div></div>`;
    const A = V.abonelikler, ip = A.filter(a => a.karar === 'iptal'), bek = A.filter(a => !a.karar), Z = A.filter(zam);
    return `<div class="ust"><div><h1 tabindex="-1">Aboneliklere yılda giden</h1><div class="dev">${tl(topla(A))}</div></div>
    <div class="yan">${ip.length ? `<p class="kazanc">İptal edince yılda ${tl(topla(ip))} sende kalır</p>` : ''}${V.biten.length ? `<p class="soft">Şimdiye kadar iptal ettiklerin yılda ${tl(V.biten.reduce((t, x) => t + x.yillik, 0))} ediyordu.</p>` : ''}${bek.length ? `${ip.length ? '' : `<p class="soft">${bek.length} abonelik için henüz karar vermedin.</p>`}<button class="dug" data-sirayla>Sırayla karar ver</button>` : '<p>Hepsi için karar verdin.</p>'}</div></div>
    <ul class="harita" id="harita" aria-label="Aboneliklerin yıllık payı"></ul>
    <ul class="anahtar">${Object.entries(DURUM).map(([k, v]) => `<li class="${k}"><i></i>${v} <span class="soft">${tl(topla(A.filter(a => sinif(a) === k)))}</span></li>`).join('')}</ul>
    <div class="iki"><section><h2>Yaklaşan ödemeler</h2><ul class="liste">${[...A].sort((a, b) => gunu(a) - gunu(b)).slice(0, 3).map(a => `<li><button class="satir" data-ac="${esc(a.id)}">${gunu(a) ? `<span class="gun">${gunu(a)}<small>gün</small></span>` : '<span class="gun yazi">bugün</span>'}<b class="yay">${esc(a.ad)}</b><span class="tut">${tam(a.tutar)}</span></button></li>`).join('')}</ul></section>
    <section><h2>Zam gelenler</h2>${Z.length ? `<ul class="liste">${Z.map(a => `<li><button class="satir" data-ac="${esc(a.id)}"><span class="yay"><b>${esc(a.ad)}</b><small>önce ${tam(a.eski)}, şimdi ${tam(a.tutar)}</small></span><span class="zam">${zam(a)}</span></button></li>`).join('')}</ul>` : '<p class="soft" style="padding-top:14px">Ekstrelerinde zam görünmüyor.</p>'}</section></div>${abListe()}`;
  }
};
const abListe = () => { const L = [...V.abonelikler].sort((a, b) => yillik(b) - yillik(a)), mx = yillik(L[0]); return `<h2 style="margin-top:56px">Hepsi</h2>
    <ul class="liste tablo">${L.map(a => `<li class="satir ${sinif(a)}"><span class="yay"><button class="adi" data-ac="${esc(a.id)}">${esc(a.ad)}</button><small>${gunYazi(a)}${a.donem === 'ay' ? `, yılda ${tl(yillik(a))}` : ''}</small></span><span class="cubuk" aria-hidden="true"><i style="width:${yillik(a) / mx * 100}%"></i></span><span class="tut">${tam(a.tutar)}<small>${a.donem === 'ay' ? 'her ay' : 'her yıl'}</small></span>
    <span class="secim" role="group" aria-label="${esc(a.ad)} için karar">${['kalsin', 'iptal'].map(k => `<button class="${k}" data-karar="${k}" data-id="${esc(a.id)}" aria-pressed="${a.karar === k}">${k === 'iptal' ? 'İptal' : 'Kalsın'}</button>`).join('')}${ikon('kalem', `${a.ad} aboneliğini düzenle`, `data-duzenle="${esc(a.id)}"`)}</span></li>`).join('')}<li>${arti('Abonelik ekle', 'data-ekle')}</li></ul>`; };

const SIRA = ['ilk', 'ozet', 'abone', 'gruplar'];
function canlandir(e, sinif_) { e.classList.remove('sagdan', 'soldan', 'kutla'); void e.offsetWidth; e.classList.add(sinif_); }
function git(e, odakla = true) {
  const A = aylar(V), n = sorular().length, onceEkran = ekran; if (!A.includes(ay)) ay = A.at(-1) || bugun().slice(0, 7);
  if (e === 'onay' && !n) e = 'ozet';
  if (e === 'ozet' && !A.length) e = 'ilk';
  if (e === 'izin' && !dosyalar.length) e = 'ilk';
  ekran = e; const dolu = A.length || V.abonelikler.length;
  $('bas').innerHTML = '<b>Nereye Gitti</b>' + (dolu && e !== 'okuma' ? `<nav aria-label="Sayfalar">${[...(A.length ? [['ozet', 'Özet']] : []), ['abone', 'Abonelikler'], ['gruplar', 'Gruplar']].map(([k, v]) => `<button data-git="${k}" ${k === e ? 'aria-current="page"' : ''}>${v}</button>`).join('')}${n && e !== 'onay' ? `<button data-git="onay">Sorulacak (${n})</button>` : ''}</nav>` : '')
    + (['ilk', 'okuma'].includes(e) ? '' : '<button class="dug" data-git="ilk">Ekstre ekle</button>');
  $('ana').innerHTML = (uyari ? `<p class="uyari" role="alert" style="margin-bottom:20px">${esc(uyari)}</p>` : '') + CIZ[e](); uyari = ''; haritaCiz();
  if (e === 'ozet' && kutla) { kutla = false; canlandir($('ana'), 'kutla'); say($('toplam'), toplam(V, ay)); setTimeout(() => $('ana').classList.remove('kutla'), 1800); }
  else if (e !== onceEkran) canlandir($('ana'), SIRA.indexOf(e) >= SIRA.indexOf(onceEkran) ? 'sagdan' : 'soldan');
  else $('ana').classList.remove('sagdan', 'soldan', 'kutla');
  if (odakla) { scrollTo(0, 0); $('ana').querySelector('h1').focus({ preventScroll: true }); }
}
// Ekstre bitince toplam sıfırdan sayarak gelir. Sekme arkadaysa sayı doğrudan yazılır.
function say(e, hedef) {
  if (!hareket() || document.hidden) return; const b = performance.now(), sure = 900;
  const adim = t => { const p = Math.max(0, Math.min(1, (t - b) / sure)); e.textContent = tl(hedef * (1 - (1 - p) ** 3)); if (p < 1 && e.isConnected) requestAnimationFrame(adim); };
  requestAnimationFrame(adim); setTimeout(() => { e.textContent = tl(hedef); }, sure + 200);
}
// Arkadaki sayfayı yerinden oynatmadan yeniler.
function tazele() { const y = scrollY; git(ekran, false); scrollTo(0, y); }

function dosyaAl(L) {
  if (istek) return;
  dosyalar = [...L].filter(d => /\.(pdf|csv)$/i.test(d.name));
  if (!dosyalar.length) uyari = 'Yalnız PDF ve CSV açılabiliyor. Excel dosyasını CSV olarak kaydedip ver.';
  else if (dosyalar.reduce((t, d) => t + d.size, 0) > 20e6) { uyari = 'Dosyalar çok büyük. Toplam 20 MB\'ı geçmesin.'; dosyalar = []; }
  git('izin');
}
const b64 = d => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result.split(',')[1] || ''); r.onerror = () => rej(new Error(`${d.name} okunamadı.`)); r.readAsDataURL(d); });
async function oku(claudeIle) {
  const i = istek = new AbortController(); git('okuma');
  try {
    const gonder = await Promise.all(dosyalar.map(async d => ({ ad: d.name, b64: await b64(d) })));
    const r = await fetch('/api/oku', { method: 'POST', body: JSON.stringify({ dosyalar: gonder, claudeIle }), signal: i.signal }), o = await r.json();
    if (!r.ok) throw new Error(o.hata);
    const s = aktar(V, o.sonuc.map(x => x.islemler), kimlik); geri = V; $('haber').hidden = true; sonuc = { S: o.sonuc.map(({ islemler, ...x }) => x), yeni: s.yeni, abone: s.abone }; V = s.veri; dosyalar = []; istek = null; ay = ''; kutla = true;
    await kaydet(); git('onay');
  } catch (e) {
    istek = null; if (e.name !== 'AbortError') uyari = e instanceof TypeError ? 'Uygulamaya ulaşılamadı. Kapatıp yeniden aç.' : e.message; git('izin');
  }
}

/* ---------- pencereler: her biri { baslik, ic, ikonlar? } döndüren bir işlev; üst üste açılınca geri oku çıkar ---------- */
function pencere(ciz) { yigin.push(ciz); goster(); }
function goster() {
  const p = $('pencere'), c = yigin.at(-1)?.(); if (!c) return p.close();
  p.innerHTML = `<div class="pbas">${yigin.length > 1 ? ikon('geri', 'Geri', 'data-gerigit') : ''}<h2 id="pb" tabindex="-1">${esc(c.baslik)}</h2>${c.ikonlar || ''}${ikon('kapat', 'Kapat', 'data-kapat')}</div><div class="pic">${c.ic}</div>`;
  p.classList.toggle('genis', !!c.genis); if (!p.open) p.showModal(); (p.querySelector('[data-odak]') || $('pb')).focus();
}
const geriGit = () => { yigin.pop(); goster(); };
const bitir = () => { kaydet(); tazele(); geriGit(); };

const grupPenceresi = id => () => {
  const g = gr(id), o = onceki(V, ay), L = V.islemler.filter(x => x.g === id && ayi(x) === ay).sort((a, b) => Math.abs(b.tutar) - Math.abs(a.tutar)); if (!g && id !== '-' && id !== '+') return null;
  return { genis: true, baslik: id === '+' ? `Gelir, ${ayAd(ay)}` : g ? `${g.ad}, ${ayAd(ay)}` : `Saymadıklarımız, ${ayAd(ay)}`, ikonlar: g ? ikon('kalem', 'Grubu ayarla', `data-ayar="${esc(id)}"`) : '',
    ic: `${id === '-' ? '<p class="soft">Kart borcu ödemesi ve kendi hesapların arasındaki aktarımlar gibi, ne harcama ne gelir olan işlemler.</p>' : `<div><div class="dev orta">${tl(id === '+' ? gelir(V, ay) : gt(id))}</div>${g && o ? `<p class="soft">${neyeGore(o)} göre ${farkYazi(gt(id) - gt(id, o.ay, o.gun))}</p>` : ''}</div>`}
    ${g?.sinir ? `<div><div class="olcu ${sinirDurum(g)}"><i style="width:${Math.max(0, Math.min(100, gt(id) / g.sinir * 100))}%"></i></div><p class="soft" style="margin-top:8px">${tl(g.sinir)} sınırın var, ${sinirYazi(g)}.</p></div>` : ''}
    <div>${L.length ? islemListe(L, x => gunAd(x.tarih) + (x.tutar < 0 && g ? ', iade' : '')) : `<p class="soft">Bu ay burada ${id === '+' ? 'gelir' : 'harcama'} yok.</p>`}${id === '-' ? '' : arti(id === '+' ? 'Gelir ekle' : 'Harcama ekle', `data-yeniislem data-g="${esc(id)}"`)}</div>` };
};
const islemPenceresi = id => () => { const x = isl(id); return x && { baslik: x.ham, ikonlar: x.elle ? ikon('kalem', 'Düzenle', `data-islemduzenle="${esc(id)}"`) : '',
  ic: `<div><div class="dev orta">${x.tutar < 0 ? '+' : ''}${tam(Math.abs(x.tutar))}</div><p class="soft">${gunAd(x.tarih)}${x.elle ? ', elle eklendi' : ''}</p></div><b>${x.tutar < 0 ? 'Bu gelen para ne?' : 'Hangi gruba ait?'}</b>${secenekler('data-hedef', x, x.g)}${hepKutu}<div><button class="duz" data-hedef="-">${x.g === '-' ? 'Şu an sayılmıyor' : 'Sayma'}</button></div>` }; };
// Elle harcama ve gelir. Ekstre sonradan gelirse aynı gün ve tutardaki kayıt tek sayılır.
const islemFormu = (x, g = '', tarih = '') => () => { const gelirMi = x ? x.tutar < 0 : g === '+'; return { baslik: x ? 'Düzenle' : 'Harcama ya da gelir ekle', ic: `<form id="islemForm" data-id="${x ? esc(x.id) : ''}">
  <fieldset class="secenek"><legend>Türü</legend><label><input type="radio" name="tur" value="harcama" ${gelirMi ? '' : 'checked'}>Harcama</label><label><input type="radio" name="tur" value="gelir" ${gelirMi ? 'checked' : ''}>Gelir</label></fieldset>
  <label>Adı<input name="ad" required maxlength="60" pattern=".*\\S.*" data-odak value="${x ? esc(x.ham) : ''}" placeholder="Örneğin: pazar alışverişi"></label><label>Tutar (TL)<input name="tutar" type="number" inputmode="decimal" min="0.01" max="1000000000" step="0.01" required value="${x ? Math.abs(x.tutar) : ''}"></label>
  <label>Tarih<input name="tarih" type="date" required min="2000-01-01" max="2099-12-31" value="${x ? x.tarih : tarih || bugun()}"></label>
  <label class="grupsec">Grubu<select name="g">${V.gruplar.map(y => `<option value="${esc(y.id)}" ${y.id === (x ? x.g : g) ? 'selected' : ''}>${esc(y.ad)}</option>`).join('')}</select></label>
  <div class="sira"><button class="dug">${x ? 'Kaydet' : 'Ekle'}</button>${x ? `<button type="button" class="dug cizgili" data-islemsil="${esc(x.id)}">${ik('cop')}Sil</button>` : ''}</div></form>` }; };
const abonePenceresi = id => () => { const a = bul(id), n = V.abonelikler.filter(x => !x.karar).length; return a && { baslik: a.ad, ikonlar: ikon('kalem', 'Düzenle', `data-duzenle="${esc(id)}"`),
  ic: `<div><span class="soft">${sirayla ? (n > 1 ? `${n} abonelik kaldı` : 'Son abonelik') : DURUM[sinif(a)]}</span><div class="dev orta">${tl(yillik(a))}</div><span class="soft">${a.donem === 'ay' ? `yılda. Her ay ${tam(a.tutar)}` : 'yılda bir kez'}, sonraki ödeme ${gunYazi(a)}</span></div>${zam(a) ? `<div><span class="zam">${zam(a)}</span> <span class="soft">önce ${tam(a.eski)}</span></div>` : ''}
    <b>Bunu kullanıyor musun?</b><div class="karar">${[['kalsin', 'Evet, kalsın'], ['iptal', 'Hayır, iptal edeceğim']].map(([k, y]) => `<button type="button" class="${k}" data-karar="${k}" data-id="${esc(id)}" aria-pressed="${a.karar === k}">${a.karar === k ? ik('tik') : ''}${y}</button>`).join('')}</div>${a.karar === 'iptal' ? `<button type="button" class="dug cizgili" data-bitti="${esc(id)}">${ik('tik')}İptal ettim, listeden çıkar</button>` : ''}` }; };
const aboneFormu = a => () => ({ baslik: a ? 'Aboneliği düzenle' : 'Abonelik ekle', ic: `<form id="ekleForm" data-id="${a ? esc(a.id) : ''}"><label>Adı<input name="ad" required maxlength="60" pattern=".*\\S.*" data-odak value="${a ? esc(a.ad) : ''}"></label><label>Tutar (TL)<input name="tutar" type="number" inputmode="decimal" min="0.01" max="1000000000" step="0.01" required value="${a ? a.tutar : ''}"></label>
    <label>Ne sıklıkta?<select name="donem"><option value="ay">Her ay</option><option value="yıl" ${a?.donem === 'yıl' ? 'selected' : ''}>Her yıl</option></select></label><label>Sonraki ödeme<input name="son" type="date" required min="2000-01-01" max="2099-12-31" value="${a ? sonraki(a) : bugun()}"></label>
    <div class="sira"><button class="dug">${a ? 'Kaydet' : 'Ekle'}</button>${a ? `<button type="button" class="dug cizgili" data-sil="${esc(a.id)}">${ik('cop')}${a.kez ? 'Abonelik değil, sil' : 'Sil'}</button>` : ''}</div></form>` });
const grupFormu = g => () => ({ baslik: g ? 'Grubu ayarla' : 'Grup ekle', ic: `<form id="grupForm" data-id="${g ? esc(g.id) : ''}"><label>Adı<input name="ad" required maxlength="30" pattern=".*\\S.*" data-odak value="${g ? esc(g.ad) : ''}"></label>
  <label>Aylık sınır (TL)<input name="sinir" type="number" inputmode="numeric" min="0" max="1000000000" step="1" placeholder="Boş bırakırsan sınır olmaz" value="${g?.sinir || ''}">${g ? `<small class="soft" style="font-weight:400">${ayAd(ay)} ayında ${tl(gt(g.id))} harcadın.</small>` : ''}</label>
  <label class="tik"><input type="checkbox" name="say" ${!g || g.say ? 'checked' : ''}>Toplama kat</label>${g && V.gruplar.length > 1 ? `<label>Başka grupla birleştir<select name="birlestir"><option value="">Birleştirme</option>${V.gruplar.filter(x => x !== g).map(x => `<option value="${esc(x.id)}">${esc(x.ad)} grubuna aktar</option>`).join('')}</select></label>` : ''}
  <div><button class="dug">Kaydet</button></div></form>` });
let takvimAy = '';
const kisa = n => n >= 1000 ? (n / 1000).toLocaleString('tr-TR', { maximumFractionDigits: n < 1e4 ? 1 : 0 }) + ' bin' : Math.round(n).toLocaleString('tr-TR');
const takvimPenceresi = () => {
  const M = gunler(V, takvimAy), [y, a] = takvimAy.split('-').map(Number), n = new Date(y, a, 0).getDate(), bos = (new Date(y, a - 1, 1).getDay() + 6) % 7, mx = Math.max(1, ...Object.values(M).map(d => d.cikan));
  return { genis: true, baslik: 'Hangi güne bakalım?', ic: `<div class="aylik"><button class="ikon" data-takvimay="-1" aria-label="Önceki ay">${ik('geri')}</button><b aria-live="polite">${ayAd(takvimAy)} ${y}</b><button class="ikon" data-takvimay="1" aria-label="Sonraki ay">${ik('ileri')}</button></div>
    <div class="takvim"><div class="hafta" aria-hidden="true">${['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(g => `<span>${g}</span>`).join('')}</div><div class="gunler">${Array.from({ length: n }, (_, i) => { const t = `${takvimAy}-${String(i + 1).padStart(2, '0')}`, d = M[t], c = d?.cikan > 0 ? d.cikan : 0;
      return `<button data-gun="${t}" ${t === bugun() ? 'class="bugun"' : ''} style="${i ? '' : `grid-column:${bos + 1};`}--k:${c ? Math.round(18 + 82 * Math.sqrt(c / mx)) : 0}%" aria-label="${gunAd(t)}, ${d ? `${tl(c)} harcama${d.giren ? `, ${tl(d.giren)} gelir` : ''}` : 'işlem yok'}"><b>${i + 1}</b>${c ? `<small>${kisa(c)}</small>` : ''}${d?.giren ? '<i></i>' : ''}</button>`; }).join('')}</div></div>
    <p class="soft">Renk koyulaştıkça harcama artar. Yeşil nokta o gün gelir olduğunu gösterir.</p>` };
};
const gunPenceresi = t => () => { const L = V.islemler.filter(x => x.tarih === t).sort((a, b) => b.tutar - a.tutar), d = gunler(V, ayi({ tarih: t }))[t]; return { genis: true, baslik: `${gunAd(t)} ${t.slice(0, 4)}`,
  ic: `<div><div class="dev orta">${tl(d?.cikan || 0)}</div><p class="soft">harcadın${d?.giren ? `, ${tl(d.giren)} gelirin var` : ''}</p></div><div>${L.length ? islemListe(L, x => esc(grAd(x.g))) : '<p class="soft">Bu gün işlem yok.</p>'}${arti('Bu güne ekle', `data-yeniislem data-tarih="${t}"`)}</div>` }; };

// Sorudan ya da işlem penceresinden gelen seçim; yeni açılan grup da buraya düşer.
function koy(g) {
  const acik = $('pencere').open, x = acik ? isl(acikIslem) : sorular()[0][0];
  grupla(V, x, g, $('hep').checked, kimlik); if (acik) bitir(); else { kaydet(); git('onay'); }
}
let acikIslem = '';

$('pencere').addEventListener('close', () => { yigin = []; sirayla = false; if (odak) document.querySelector(odak)?.focus({ preventScroll: true }); odak = ''; });
// Yalnız basış da bırakış da dışarıdaysa kapanır; kutudan dışarı taşan metin seçimi kapatmaz.
let disari = false; const disMi = e => { if (e.target !== $('pencere')) return false; const k = $('pencere').getBoundingClientRect(); return e.clientX < k.left || e.clientX > k.right || e.clientY < k.top || e.clientY > k.bottom; };
$('pencere').addEventListener('pointerdown', e => { disari = disMi(e); });
$('pencere').addEventListener('click', e => { if (disari && disMi(e)) $('pencere').close(); });
$('dosya').addEventListener('change', e => { if (e.target.files.length) dosyaAl(e.target.files); e.target.value = ''; });
addEventListener('resize', haritaCiz);
addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); document.body.classList.add('surukle'); } });
addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('surukle'); });
addEventListener('drop', e => { e.preventDefault(); document.body.classList.remove('surukle'); if (e.dataTransfer.files.length && !$('pencere').open) dosyaAl(e.dataTransfer.files); });

document.addEventListener('submit', e => {
  e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), id = e.target.dataset.id;
  if (e.target.id === 'yeniForm') koy(grupAc(V, f.ad, kimlik).id);
  else if (e.target.id === 'grupForm') {
    const g = gr(id), y = { ad: f.ad.trim(), sinir: +f.sinir || 0, say: !!f.say }, es = V.gruplar.find(x => x !== g && sade(x.ad) === sade(y.ad));
    if (f.birlestir) { const v = structuredClone(V); grupBirlestir(V, g.id, f.birlestir); yigin = [null]; haber(`${g.ad}, ${gr(f.birlestir).ad} grubuna aktarıldı.`, v); }
    else if (es) { const i = e.target.ad; i.setCustomValidity('Bu adda bir grup zaten var.'); i.reportValidity(); i.oninput = () => i.setCustomValidity(''); return; }
    else if (g) Object.assign(g, y); else V.gruplar.push({ id: kimlik(), ...y });
    bitir();
  } else if (e.target.id === 'ekleForm') {
    const a = bul(id), y = { ad: f.ad.trim(), tutar: +f.tutar, donem: f.donem, son: f.son };
    if (a) { if (y.son === sonraki(a)) y.son = a.son; if (y.tutar !== a.tutar || y.donem !== a.donem) y.eski = 0; Object.assign(a, y); }
    else { V.abonelikler.push({ id: kimlik(), anahtar: anahtar(y.ad), ham: y.ad, eski: 0, karar: '', kez: 0, ...y }); ekran = 'abone'; }
    bitir();
  } else if (e.target.id === 'islemForm') {
    const x = isl(id), gel = f.tur === 'gelir', y = { ham: f.ad.trim(), tutar: gel ? -f.tutar : +f.tutar, tarih: f.tarih, g: gel ? '+' : f.g };
    if (x) Object.assign(x, y); else V.islemler.push({ id: kimlik(), elle: true, ...y });
    if (ekran === 'ilk') ekran = 'ozet'; ay = ayi(y); sonuc = null; bitir();
  }
});
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  const siradaki = () => [...V.abonelikler].sort((x, y) => yillik(y) - yillik(x)).find(a => !a.karar);
  const cikar = i => V.abonelikler.splice(V.abonelikler.findIndex(a => a.id === i), 1)[0];
  if (!$('pencere').open) { const n = b.getAttributeNames().find(k => k.startsWith('data-')); odak = n ? `[${n}="${CSS.escape(b.getAttribute(n))}"]` : ''; }
  if (d.git) { if (d.git !== 'onay') sonuc = null; git(d.git); }
  else if (d.ay) { const ileri = d.ay > ay; ay = d.ay; sonuc = null; git('ozet', false); canlandir($('ana'), ileri ? 'sagdan' : 'soldan'); }
  else if ('kapat' in d) $('pencere').close();
  else if ('gerigit' in d) geriGit();
  else if ('takvim' in d) { takvimAy = ay; pencere(takvimPenceresi); }
  else if (d.takvimay) { takvimAy = ayEkle(takvimAy + '-01', +d.takvimay).slice(0, 7); goster(); document.querySelector(`[data-takvimay="${d.takvimay}"]`).focus(); }
  else if (d.gun) pencere(gunPenceresi(d.gun));
  else if ('yeniislem' in d) pencere(islemFormu(null, d.g, d.tarih));
  else if (d.islem) { acikIslem = d.islem; pencere(islemPenceresi(d.islem)); }
  else if (d.islemduzenle) pencere(islemFormu(isl(d.islemduzenle)));
  else if (d.islemsil) { const v = structuredClone(V), x = isl(d.islemsil); V.islemler = V.islemler.filter(y => y !== x); haber(`${x.ham} silindi.`, v); yigin = [null]; bitir(); }
  else if (d.grup) pencere(grupPenceresi(d.grup));
  else if (d.cevap || d.hedef) koy(d.cevap || d.hedef);
  else if ('kalan' in d) { for (const x of V.islemler) if (x.g === '?' && x.tutar > 0) x.g = 'diger'; kaydet(); git('onay'); }
  else if ('yenigrup' in d) { b.outerHTML = '<form id="yeniForm" class="yeniform"><input name="ad" required maxlength="30" pattern=".*\\S.*" aria-label="Yeni grubun adı" placeholder="Grubun adı"><button class="dug">Ekle ve koy</button></form>'; $('yeniForm').ad.focus(); }
  else if ('geri' in d) { V = geri; geri = sonuc = null; $('haber').hidden = true; kaydet(); git(ekran === 'onay' ? 'ozet' : ekran); }
  else if (d.ayar) pencere(grupFormu(gr(d.ayar)));
  else if ('grupekle' in d) pencere(grupFormu());
  else if ('sec' in d) $('dosya').click();
  else if (d.oku) oku(d.oku === '1');
  else if ('vazgec' in d) istek?.abort();
  else if ('sirayla' in d) { sirayla = true; pencere(abonePenceresi(siradaki().id)); }
  else if ('ekle' in d) pencere(aboneFormu());
  else if (d.duzenle) pencere(aboneFormu(bul(d.duzenle)));
  else if (d.ac) pencere(abonePenceresi(d.ac));
  else if (d.karar) {
    bul(d.id).karar = d.karar; kaydet(); const acik = $('pencere').open; tazele();
    if (sirayla && siradaki()) { yigin = [abonePenceresi(siradaki().id)]; goster(); }
    else if (acik) $('pencere').close();
    else document.querySelector(`#ana [data-karar="${d.karar}"][data-id="${CSS.escape(d.id)}"]`).focus({ preventScroll: true });
  }
  else if (d.bitti) { const v = structuredClone(V), a = cikar(d.bitti); V.biten.push({ ad: a.ad, anahtar: a.anahtar, yillik: yillik(a), tarih: bugun() }); haber(`${a.ad} listeden çıktı.`, v); yigin = [null]; bitir(); }
  // Ekstreden bulunan abonelik silinirse harcamaları yeniden sorulur ve bir daha abonelik sayılmaz.
  else if (d.sil) { const v = structuredClone(V), a = cikar(d.sil); if (a.kez) V.degil.push(a.anahtar); delete V.kurallar[a.anahtar]; for (const x of V.islemler) if (x.g === 'abone' && anahtar(x.ham) === a.anahtar) x.g = '?'; haber(`${a.ad} silindi.`, v); yigin = [null]; bitir(); }
});

fetch('/api/veri').then(r => r.json()).then(o => { V = o.veri; rev = o.rev; claudeVar = o.claude; git('ozet', false); })
  .catch(() => { uyari = 'Uygulamaya ulaşılamadı. Kapatıp yeniden aç.'; git('ilk', false); });
