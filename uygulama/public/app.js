'use strict';
const { yillik, topla, zamYuzde, sonraki, gunFarki, bugun, bol, bosVeri, anahtar, sade, aylar, ayi, grupToplam, toplam, onceki, grupla, grupBirlestir, grupAc, aktar } = Hesap;
const $ = i => document.getElementById(i);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tl = n => Math.round(n).toLocaleString('tr-TR') + ' TL';
const tam = n => n.toLocaleString('tr-TR', Number.isInteger(n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';
const kimlik = () => crypto.randomUUID();
const sinif = a => a.karar || 'bekle', DURUM = { bekle: 'Karar bekliyor', kalsin: 'Kalsın', iptal: 'İptal edeceğim' };
const zam = a => zamYuzde(a) ? `%${zamYuzde(a)} zam` : '';
const gunu = a => gunFarki(bugun(), sonraki(a)), gunYazi = a => { const n = gunu(a); return n === 0 ? 'bugün' : n === 1 ? 'yarın' : `${n} gün sonra`; };
const EKSTRE = [['Market', '412,50'], ['Dizi platformu', '230,00', 1], ['Akaryakıt', '1.150,00'], ['Müzik uygulaması', '100,00', 1], ['Eczane', '186,00'], ['Spor salonu', '1.500,00', 1], ['Kafe', '145,00'], ['Oyun aboneliği', '250,00', 1], ['Kitapçı', '320,00']];

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'], ayAd = a => AYLAR[+a.slice(5) - 1], gunAd = t => `${+t.slice(8)} ${ayAd(t.slice(0, 7))}`;

// sonuc: son okunan ekstrenin özeti; geri: okumadan önceki veri.
let V = bosVeri(), rev = 0, claudeVar = false, ekran = 'ilk', ay = '', grup = '', sirayla = false, dosyalar = [], uyari = '', sonuc = null, geri = null, istek = null, kuyruk = Promise.resolve();
const bul = id => V.abonelikler.find(a => a.id === id), gr = id => V.gruplar.find(g => g.id === id), gt = (id, a = ay, gun) => grupToplam(V, id, a, gun);
const sinirDurum = g => !g.sinir ? 'yok' : gt(g.id) > g.sinir ? 'asti' : 'icinde', sinirYazi = g => !g.sinir ? 'sınır yok' : gt(g.id) > g.sinir ? `sınırı ${tl(gt(g.id) - g.sinir)} aştı` : `sınıra ${tl(g.sinir - gt(g.id))} var`;
const farkYazi = d => Math.round(d) ? `${tl(Math.abs(d))} ${d > 0 ? 'fazla' : 'az'}` : 'aynı';
// Son ay yarımsa karşılaştırma önceki ayın yalnız aynı günleriyle yapılır.
const neyeGore = o => o.gun < 31 ? `${ayAd(o.ay)} ayının ilk ${o.gun} gününe` : `${ayAd(o.ay)} ayına`;
// Emin olunamayan işlemler iş yerine göre toplanır, en büyüğü önce sorulur.
function sorular() { const M = new Map(); for (const x of V.islemler) if (x.g === '?') { const k = anahtar(x.ham) || x.id; M.set(k, [...(M.get(k) || []), x]); } return [...M.values()].sort((a, b) => topT(b) - topT(a)); }
const topT = l => l.reduce((t, x) => t + x.tutar, 0);

// Değişiklikler sırayla kaydedilir; başka pencerede değişmişse oradaki hali yüklenir.
function kaydet() {
  kuyruk = kuyruk.then(async () => {
    const r = await fetch('/api/veri', { method: 'PUT', body: JSON.stringify({ rev, veri: V }) }), o = await r.json();
    if (r.status === 409) { V = o.veri; rev = o.rev; uyari = o.hata; git(ekran); } else if (!r.ok) throw new Error(o.hata); else rev = o.rev;
  }).catch(e => { uyari = `Kaydedilemedi. ${e instanceof TypeError ? 'Uygulama kapanmış olabilir, yeniden aç.' : e.message}`; git(ekran); });
  return kuyruk;
}

function haritaCiz() {
  const e = $('harita'); if (!e) return; const W = e.clientWidth, Y = e.clientHeight;
  const L = ekran === 'abone' ? V.abonelikler.map(a => ({ ad: a.ad, t: yillik(a), s: sinif(a), z: zam(a), veri: `data-ac="${esc(a.id)}"`, soz: `yılda ${tl(yillik(a))}, ${DURUM[sinif(a)]}` }))
    : V.gruplar.filter(g => g.say && gt(g.id) > 0).map(g => ({ ad: g.ad, t: gt(g.id), s: sinirDurum(g), z: sinirDurum(g) === 'asti' ? `${tl(gt(g.id) - g.sinir)} aştı` : '', veri: `data-grup="${esc(g.id)}"`, soz: `${tl(gt(g.id))}, ${sinirYazi(g)}` }));
  e.innerHTML = bol(L, W, Y, x => x.t).map(({ a, ...b }) => {
    const dar = b.w < 100 || b.h < 72, ic = b.w - (dar ? 19 : 36), sig = (t, n) => ic / (t.length * n), f = Math.min(60, Math.sqrt(b.w * b.h) / 6.2, sig(tl(a.t), .54)), uzun = a.ad.split(' ').reduce((q, k) => k.length > q.length ? k : q, '');
    return `<li><button class="blok ${a.s}${dar ? ' dar' : ''}" ${a.veri} title="${esc(a.ad)}, ${a.soz}" aria-label="${esc(a.ad)}, ${a.soz}${a.z ? ', ' + a.z : ''}" style="left:${b.x / W * 100}%;top:${b.y / Y * 100}%;width:${b.w / W * 100}%;height:${b.h / Y * 100}%"><span>${b.h > 26 && b.w > 40 ? `<span><span class="ad" style="font-size:${Math.max(11, Math.min(22, Math.max(15, f * .55), sig(uzun, .6)))}px">${esc(a.ad)}</span>${a.z && b.w > 130 && b.h > 110 ? `<span class="zam" style="margin-top:6px">${a.z}</span>` : ''}</span>` : ''}${b.h > 64 && f >= 13 ? `<span class="tut" style="font-size:${f}px">${tl(a.t)}</span>` : ''}</span></button></li>`;
  }).join('');
}

const secenekler = (nit, secili) => `<div class="secenek">${V.gruplar.map(g => `<button type="button" ${nit}="${esc(g.id)}" ${secili === undefined ? '' : `aria-pressed="${g.id === secili}"`}>${esc(g.ad)}</button>`).join('')}<button type="button" class="yeni" data-yenigrup>Yeni grup</button></div>`;
const hepKutu = '<label class="tik"><input type="checkbox" id="hep" checked>Bu iş yerini hep bu gruba koy</label>';
function sonucYazi() {
  if (!sonuc) return ''; const { S, yeni, abone } = sonuc, F = S.filter(x => x.durum === 'fark'), yok = S.filter(x => x.durum === 'yok');
  return F.map(x => `<p class="uyari" role="alert">${esc(x.ad)}: ${x.fark ? `okunan işlemlerle ekstredeki bakiye arasında ${tam(x.fark)} fark var.` : 'bazı satırlar okunamadı.'} Eksik ya da yanlış okunan işlem olabilir.</p>`).join('')
    + `<div class="sira"><p class="${F.length || yok.length ? '' : 'uygun'}">${yeni ? `${yeni} yeni işlem eklendi${abone ? `, ${abone} abonelik bulundu` : ''}.` : 'Bu ekstredeki işlemlerin hepsi zaten vardı.'}${S.every(x => x.durum === 'tam') ? ' Toplam, ekstredeki bakiyeyle aynı.' : ''}</p>${yeni ? '<button class="duz" data-geri>Geri al</button>' : ''}</div>`
    + (yok.length ? `<p class="soft">${yok.map(x => esc(x.ad)).join(', ')}: ekstrede başlangıç ve bitiş bakiyesi bulunamadı, toplamı kontrol edemedik.</p>` : '');
}

const pdfVar = () => dosyalar.some(d => /\.pdf$/i.test(d.name));
const CIZ = {
  ilk: () => `<div class="giris"><div class="soz"><h1 tabindex="-1">Bu ay paran nereye gitti?</h1><p class="soft">Banka ya da kart ekstreni ver. Harcamalarını gruplara ayıralım, aboneliklerini bulalım.</p>
    <div class="sira"><button class="dug" data-sec>Ekstre seç</button>${V.islemler.length || V.abonelikler.length ? '' : '<button class="duz" data-ekle>Elle abonelik ekle</button>'}</div><small class="soft">${claudeVar ? 'PDF ya da CSV.' : 'Claude Code bulunamadı, bu yüzden yalnız CSV okunur.'} Hesap ve kart ekstreni birlikte verebilirsin, kart borcu ödemesi iki kez sayılmaz.</small></div>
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
  onay: () => { const Q = sorular(), q = Q[0], x = q[0], n = Q.length;
    return `<div class="tek">${sonucYazi()}<h1 tabindex="-1">Bu hangi gruba ait?</h1><p class="soft">${n > 1 ? `${n} iş yerinden` : 'Bir iş yerinden'} emin olamadık.</p>
    <div class="odeme"><div><mark>${esc(x.ham)}</mark></div><div><div class="dev" style="font-size:64px">${tam(topT(q))}</div><span class="soft">${q.length > 1 ? `${q.length} kez, son olarak ${gunAd(q.reduce((s, y) => y.tarih > s ? y.tarih : s, ''))}` : gunAd(x.tarih)}</span></div>${secenekler('data-cevap')}${hepKutu}</div>
    <div class="sira"><button class="duz" data-cevap="-">Harcama değil, sayma</button>${n > 3 && gr('diger') ? `<button class="duz" data-kalan>Kalanların hepsi ${esc(gr('diger').ad)}</button>` : ''}</div></div>`; },
  ozet: () => {
    const A = aylar(V), i = A.indexOf(ay), G = V.gruplar.filter(g => g.say), o = onceki(V, ay), D = o ? G.map(g => ({ g, d: gt(g.id) - gt(g.id, o.ay, o.gun) })).filter(x => Math.round(x.d)).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)) : [], asan = G.filter(g => sinirDurum(g) === 'asti'), gizli = V.gruplar.filter(g => !g.say), bek = V.islemler.filter(x => x.g === '?' && ayi(x) === ay);
    const f = o ? toplam(V, ay) - toplam(V, o.ay, o.gun) : 0, en = [...D].sort((a, b) => f > 0 ? b.d - a.d : a.d - b.d)[0];
    return `${sonuc ? `<div class="tek" style="margin:0 0 26px;max-width:none;gap:10px">${sonucYazi()}</div>` : ''}<div class="aylik"><button data-ay="${A[i - 1] || ''}" aria-label="Önceki ay" ${i > 0 ? '' : 'disabled'}>‹</button><h1 tabindex="-1">${ayAd(ay)} ${ay.slice(0, 4)}</h1><button data-ay="${A[i + 1] || ''}" aria-label="Sonraki ay" ${A[i + 1] ? '' : 'disabled'}>›</button></div>
    <div class="ust"><div><p style="font-size:20px">Toplam harcama</p><div class="dev">${tl(toplam(V, ay))}</div></div><p class="cumle">${!o ? (i > 0 ? `${ayAd(A[i - 1])} ayının tamamı ekstrelerinde yok, bu yüzden karşılaştırmadık.` : 'Önceki ayın ekstresini de verirsen aradaki farkı burada görürsün.') : Math.abs(f) < 100 ? `${neyeGore(o)} göre neredeyse aynı.` : `${neyeGore(o)} göre <b>${farkYazi(f)}</b> harcadın.${en ? ` En büyük fark: <b>${esc(en.g.ad)}</b>.` : ''}`}</p></div>
    ${G.some(g => gt(g.id) > 0) ? '<ul class="harita" id="harita" aria-label="Harcamaların gruplara dağılımı"></ul>' : '<p class="soft" style="padding:40px 0">Bu ay gruplanmış harcama yok.</p>'}
    <ul class="anahtar"><li class="yok"><i></i>Sınır yok</li><li class="icinde"><i></i>Sınırın içinde</li><li class="asti"><i></i>Sınırı aştı</li>${gizli.length ? `<li class="soft">Toplama katılmayan: ${gizli.map(g => esc(g.ad)).join(', ')}</li>` : ''}</ul>
    ${bek.length ? `<p style="margin-top:18px">${tl(topT(bek))} henüz bir grupta değil, toplama katılmadı. <button class="duz" data-git="onay">Şimdi grupla</button></p>` : ''}
    <div class="iki"><section><h2>${o ? `${neyeGore(o)} göre` : 'Karşılaştırma'}</h2>${D.length ? `<ul class="liste">${D.slice(0, 4).map(({ g, d }) => `<li><button class="satir" data-grup="${esc(g.id)}"><b class="yay">${esc(g.ad)}</b><span class="tut">${farkYazi(d)}</span></button></li>`).join('')}</ul>` : `<p class="soft" style="padding-top:14px">${o ? 'Gruplarda fark yok.' : 'İki ay art arda olunca burada görünür.'}</p>`}</section>
    <section><h2>Sınırını aşanlar</h2>${asan.length ? `<ul class="liste">${asan.map(g => `<li><button class="satir" data-grup="${esc(g.id)}"><span class="yay"><b>${esc(g.ad)}</b><small>sınır ${tl(g.sinir)}, harcanan ${tl(gt(g.id))}</small></span><span class="zam">${tl(gt(g.id) - g.sinir)} aştı</span></button></li>`).join('')}</ul>` : `<p class="soft" style="padding-top:14px">${G.some(g => g.sinir) ? 'Bu ay sınırını aşan grup yok.' : 'Henüz sınır koymadın. Bir gruba basıp aylık sınır koyabilirsin.'}</p>`}</section></div>`;
  },
  grup: () => { const g = gr(grup), L = V.islemler.filter(x => x.g === grup && ayi(x) === ay).sort((a, b) => b.tutar - a.tutar), o = onceki(V, ay);
    return `<button class="duz" data-git="${g ? 'ozet' : 'gruplar'}">${g ? 'Özete dön' : 'Gruplara dön'}</button><div class="ust" style="margin-top:10px"><div><h1 tabindex="-1" style="font-size:24px;font-weight:600">${g ? esc(g.ad) : 'Sayılmayanlar'}, ${ayAd(ay)}</h1><div class="dev" style="font-size:clamp(48px,6.4vw,80px)">${tl(gt(grup))}</div></div>
    <div class="yan">${g ? `${o ? `<p>${neyeGore(o)} göre ${farkYazi(gt(grup) - gt(grup, o.ay, o.gun))}</p>` : ''}${g.sinir ? `<div class="olcu ${sinirDurum(g)}" style="width:260px"><i style="width:${Math.max(0, Math.min(100, gt(grup) / g.sinir * 100))}%"></i></div><p class="soft">${tl(g.sinir)} sınırın var, ${sinirYazi(g)}.</p>` : ''}<button class="dug" data-ayar="${esc(g.id)}">${g.sinir ? 'Grubu ayarla' : 'Aylık sınır koy'}</button>` : '<p class="soft">Kart borcu ödemesi ve kendi hesapların arasındaki aktarımlar gibi harcama olmayan çıkışlar.</p>'}</div></div>
    ${grup === 'abone' && V.abonelikler.length ? '<p style="margin-top:22px"><button class="duz" data-git="abone">Aboneliklerin için karar ver</button></p>' : ''}
    ${L.length ? `<ul class="liste tablo">${L.map(x => `<li class="satir"><span class="yay"><b>${esc(x.ham)}</b><small>${gunAd(x.tarih)}${x.tutar < 0 ? ', iade' : ''}</small></span><span class="tut">${tam(x.tutar)}</span><span class="secim"><button data-tasi="${esc(x.id)}">Grubu değiştir</button></span></li>`).join('')}</ul>` : '<p class="soft" style="padding-top:26px">Bu ay burada harcama yok.</p>'}`; },
  gruplar: () => { const say = V.islemler.filter(x => x.g === '-' && ayi(x) === ay); return `<div class="sira" style="justify-content:space-between"><h1 tabindex="-1" style="font-size:clamp(34px,4.4vw,48px);font-weight:700">Gruplar</h1><button class="dug" data-grupekle>Grup ekle</button></div>
    <ul class="liste tablo">${V.gruplar.map(g => `<li class="satir ${sinirDurum(g)}"><span class="yay"><button class="adi" data-grup="${esc(g.id)}">${esc(g.ad)}</button><small>${g.say ? sinirYazi(g) : 'toplama katılmıyor'}</small></span>${g.sinir ? `<span class="olcu" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, gt(g.id) / g.sinir * 100))}%"></i></span>` : ''}<span class="tut">${tl(gt(g.id))}<small>${g.sinir ? 'sınır ' + tl(g.sinir) : ayAd(ay)}</small></span><span class="secim"><button data-ayar="${esc(g.id)}">Ayarla</button></span></li>`).join('')}</ul>
    ${say.length ? `<p style="margin-top:18px"><button class="duz" data-grup="-">Harcama saymadıklarımız: ${ayAd(ay)} ayında ${say.length} işlem</button></p>` : ''}`; },
  abone: () => {
    if (!V.abonelikler.length) return `<div class="tek"><h1 tabindex="-1">Henüz abonelik yok</h1><p class="soft">Ekstrende düzenli yenilenen bir ödeme bulunca burada görünür.</p><div><button class="dug" data-ekle>Elle ekle</button></div></div>`;
    const A = V.abonelikler, ip = A.filter(a => a.karar === 'iptal'), bek = A.filter(a => !a.karar), Z = A.filter(zam);
    return `<div class="ust"><div><h1 tabindex="-1">Aboneliklere yılda giden</h1><div class="dev">${tl(topla(A))}</div></div>
    <div class="yan">${ip.length ? `<p class="kazanc">İptal edince yılda ${tl(topla(ip))} sende kalır</p>` : ''}${V.biten.length ? `<p class="soft">Şimdiye kadar iptal ettiklerin yılda ${tl(V.biten.reduce((t, x) => t + x.yillik, 0))} ediyordu.</p>` : ''}${bek.length ? `${ip.length ? '' : `<p class="soft">${bek.length} abonelik için henüz karar vermedin.</p>`}<button class="dug" data-sirayla>Sırayla karar ver</button>` : '<p>Hepsi için karar verdin.</p>'}</div></div>
    <ul class="harita" id="harita" aria-label="Aboneliklerin yıllık payı"></ul>
    <ul class="anahtar">${Object.entries(DURUM).map(([k, v]) => `<li class="${k}"><i></i>${v} <span class="soft">${tl(topla(A.filter(a => sinif(a) === k)))}</span></li>`).join('')}</ul>
    <div class="iki"><section><h2>Yaklaşan ödemeler</h2><ul class="liste">${[...A].sort((a, b) => gunu(a) - gunu(b)).slice(0, 3).map(a => `<li><button class="satir" data-ac="${esc(a.id)}">${gunu(a) ? `<span class="gun">${gunu(a)}<small>gün</small></span>` : '<span class="gun yazi">bugün</span>'}<b class="yay">${esc(a.ad)}</b><span class="tut">${tam(a.tutar)}</span></button></li>`).join('')}</ul></section>
    <section><h2>Zam gelenler</h2>${Z.length ? `<ul class="liste">${Z.map(a => `<li><button class="satir" data-ac="${esc(a.id)}"><span class="yay"><b>${esc(a.ad)}</b><small>önce ${tam(a.eski)}, şimdi ${tam(a.tutar)}</small></span><span class="zam">${zam(a)}</span></button></li>`).join('')}</ul>` : '<p class="soft" style="padding-top:14px">Ekstrelerinde zam görünmüyor.</p>'}</section></div>${abListe()}`;
  }
};
const abListe = () => { const L = [...V.abonelikler].sort((a, b) => yillik(b) - yillik(a)), mx = yillik(L[0]); return `<div class="sira" style="justify-content:space-between;margin-top:56px"><h2>Hepsi</h2><button class="duz" data-ekle>Elle ekle</button></div>
    <ul class="liste tablo">${L.map(a => `<li class="satir ${sinif(a)}"><span class="yay"><button class="adi" data-ac="${esc(a.id)}">${esc(a.ad)}</button><small>${gunYazi(a)}${a.donem === 'ay' ? `, yılda ${tl(yillik(a))}` : ''}</small></span><span class="cubuk" aria-hidden="true"><i style="width:${yillik(a) / mx * 100}%"></i></span><span class="tut">${tam(a.tutar)}<small>${a.donem === 'ay' ? 'her ay' : 'her yıl'}</small></span>
    <span class="secim" role="group" aria-label="${esc(a.ad)} için karar">${['kalsin', 'iptal'].map(k => `<button class="${k}" data-karar="${k}" data-id="${esc(a.id)}" aria-pressed="${a.karar === k}">${k === 'iptal' ? 'İptal' : 'Kalsın'}</button>`).join('')}</span></li>`).join('')}</ul>`; };

function git(e, odak = true) {
  const A = aylar(V), n = sorular().length; if (!A.includes(ay)) ay = A.at(-1) || bugun().slice(0, 7);
  if (e === 'onay' && !n) e = 'ozet';
  if (e === 'grup' && grup !== '-' && !gr(grup)) e = 'gruplar';
  if (e === 'ozet' && !A.length) e = V.abonelikler.length ? 'abone' : 'ilk';
  if (e === 'izin' && !dosyalar.length) e = 'ilk';
  ekran = e; const dolu = A.length || V.abonelikler.length;
  $('bas').innerHTML = '<b>Nereye Gitti</b>' + (dolu && e !== 'okuma' ? [...(A.length ? [['ozet', 'Özet']] : []), ['abone', 'Abonelikler'], ['gruplar', 'Gruplar']].map(([k, v]) => `<button data-git="${k}" ${k === e || (k === 'ozet' && e === 'grup') ? 'aria-current="page"' : ''}>${v}</button>`).join('') : '')
    + (n && !['onay', 'okuma'].includes(e) ? `<button data-git="onay">Sorulacak (${n})</button>` : '') + (['ilk', 'okuma'].includes(e) ? '' : '<button class="dug" data-git="ilk">Ekstre ekle</button>');
  $('ana').innerHTML = (uyari ? `<p class="uyari" role="alert" style="margin-bottom:20px">${esc(uyari)}</p>` : '') + CIZ[e](); uyari = ''; haritaCiz();
  if (odak) { scrollTo(0, 0); $('ana').querySelector('h1').focus({ preventScroll: true }); }
}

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
    const s = aktar(V, o.sonuc.map(x => x.islemler), kimlik); geri = V; sonuc = { S: o.sonuc.map(({ islemler, ...x }) => x), yeni: s.yeni, abone: s.abone }; V = s.veri; dosyalar = []; istek = null; ay = '';
    await kaydet(); git('onay');
  } catch (e) {
    istek = null; if (e.name !== 'AbortError') uyari = e instanceof TypeError ? 'Uygulamaya ulaşılamadı. Kapatıp yeniden aç.' : e.message; git('izin');
  }
}

const grupForm = g => pencere(`<form id="grupForm" data-id="${g ? esc(g.id) : ''}"><h2 id="pb">${g ? 'Grubu ayarla' : 'Grup ekle'}</h2><label>Adı<input name="ad" required maxlength="30" pattern=".*\\S.*" value="${g ? esc(g.ad) : ''}"></label>
  <label>Aylık sınır (TL)<input name="sinir" type="number" min="0" max="100000000" step="1" placeholder="Boş bırakırsan sınır olmaz" value="${g?.sinir || ''}">${g ? `<small class="soft" style="font-weight:400">${ayAd(ay)} ayında ${tl(gt(g.id))} harcadın.</small>` : ''}</label>
  <label class="tik"><input type="checkbox" name="say" ${!g || g.say ? 'checked' : ''}>Toplama kat</label>${g && V.gruplar.length > 1 ? `<label>Başka grupla birleştir<select name="birlestir"><option value="">Birleştirme</option>${V.gruplar.filter(x => x !== g).map(x => `<option value="${esc(x.id)}">${esc(x.ad)} grubuna aktar</option>`).join('')}</select></label>` : ''}
  <div class="sira"><button class="dug">Kaydet</button><button type="button" class="duz" data-kapat>Vazgeç</button></div></form>`);
const tasi = x => pencere(`<div class="ic" data-islem="${esc(x.id)}"><div><h2 id="pb">${esc(x.ham)}</h2><span class="soft">${tam(x.tutar)}, ${gunAd(x.tarih)}</span></div><b>Hangi gruba ait?</b>${secenekler('data-hedef', x.g)}${hepKutu}<div class="sira"><button class="duz" data-hedef="-">Harcama değil, sayma</button><button class="duz" data-kapat>Kapat</button></div></div>`);
// Sorudan ya da "Grubu değiştir" penceresinden gelen seçim; yeni açılan grup da buraya düşer.
function koy(g) {
  const p = $('pencere').querySelector('[data-islem]'), x = p ? V.islemler.find(y => y.id === p.dataset.islem) : sorular()[0][0], hep = $('hep').checked, y = scrollY;
  grupla(V, x, g, hep, kimlik); kaydet(); if (p) { $('pencere').close(); git(ekran, false); scrollTo(0, y); } else git('onay');
}

function pencere(ic) { $('pencere').innerHTML = ic; if (!$('pencere').open) $('pencere').showModal(); }
function ac(a) {
  const n = V.abonelikler.filter(x => !x.karar).length;
  pencere(`<form method="dialog"><div><h2 id="pb">${esc(a.ad)}</h2><span class="soft">${sirayla ? (n > 1 ? `${n} abonelik kaldı` : 'Son abonelik') : DURUM[sinif(a)]}</span></div><div><div class="dev" style="font-size:60px">${tl(yillik(a))}</div><span class="soft">${a.donem === 'ay' ? `yılda. Her ay ${tam(a.tutar)}` : 'yılda bir kez'}, sonraki ödeme ${gunYazi(a)}</span></div>${zam(a) ? `<div><span class="zam">${zam(a)}</span> <span class="soft">önce ${tam(a.eski)}</span></div>` : ''}
    <b>Bunu kullanıyor musun?</b><div class="karar"><button type="button" class="kalsin" data-karar="kalsin" data-id="${esc(a.id)}">Evet, kalsın</button><button type="button" class="iptal" data-karar="iptal" data-id="${esc(a.id)}">Hayır, iptal edeceğim</button></div>
    <div class="sira" style="justify-content:space-between"><button class="duz">${sirayla ? 'Sonra devam ederim' : 'Kapat'}</button>${sirayla ? '' : `<button type="button" class="duz" data-duzenle="${esc(a.id)}">Düzenle</button>`}${a.karar === 'iptal' ? `<button type="button" class="duz" data-bitti="${esc(a.id)}">İptal ettim, listeden çıkar</button>` : ''}</div></form>`);
}
function form(a) {
  pencere(`<form id="ekleForm" data-id="${a ? esc(a.id) : ''}"><h2 id="pb">${a ? 'Aboneliği düzenle' : 'Abonelik ekle'}</h2><label>Adı<input name="ad" required maxlength="60" pattern=".*\\S.*" value="${a ? esc(a.ad) : ''}"></label><label>Tutar (TL)<input name="tutar" type="number" min="0.01" max="10000000" step="0.01" required value="${a ? a.tutar : ''}"></label>
    <label>Ne sıklıkta?<select name="donem"><option value="ay">Her ay</option><option value="yıl" ${a?.donem === 'yıl' ? 'selected' : ''}>Her yıl</option></select></label><label>Sonraki ödeme<input name="son" type="date" required min="2000-01-01" max="2099-12-31" value="${a ? sonraki(a) : bugun()}"></label>
    <div class="sira"><button class="dug">${a ? 'Kaydet' : 'Ekle'}</button><button type="button" class="duz" data-kapat>Vazgeç</button>${a ? `<button type="button" class="duz" data-sil="${esc(a.id)}">Abonelik değil, sil</button>` : ''}</div></form>`);
}

$('pencere').addEventListener('close', () => { sirayla = false; });
$('dosya').addEventListener('change', e => { if (e.target.files.length) dosyaAl(e.target.files); e.target.value = ''; });
addEventListener('resize', haritaCiz);
addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); document.body.classList.add('surukle'); } });
addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('surukle'); });
addEventListener('drop', e => { e.preventDefault(); document.body.classList.remove('surukle'); if (e.dataTransfer.files.length && !$('pencere').open) dosyaAl(e.dataTransfer.files); });

document.addEventListener('submit', e => {
  const f = Object.fromEntries(new FormData(e.target));
  if (e.target.id === 'yeniForm') { e.preventDefault(); koy(grupAc(V, f.ad, kimlik).id); }
  else if (e.target.id === 'grupForm') {
    e.preventDefault(); const g = gr(e.target.dataset.id), y = { ad: f.ad.trim(), sinir: +f.sinir || 0, say: !!f.say }, es = V.gruplar.find(x => x !== g && sade(x.ad) === sade(y.ad));
    if (f.birlestir) { grupBirlestir(V, g.id, f.birlestir); if (grup === g.id) grup = f.birlestir; }
    else if (es) { const i = e.target.ad; i.setCustomValidity('Bu adda bir grup zaten var.'); i.reportValidity(); i.oninput = () => i.setCustomValidity(''); return; }
    else if (g) Object.assign(g, y); else V.gruplar.push({ id: kimlik(), ...y });
    $('pencere').close(); kaydet(); git(ekran, false);
  } else if (e.target.id === 'ekleForm') {
    e.preventDefault(); const a = bul(e.target.dataset.id), y = { ad: f.ad.trim(), tutar: +f.tutar, donem: f.donem, son: f.son };
    if (a) { if (y.son === sonraki(a)) y.son = a.son; if (y.tutar !== a.tutar || y.donem !== a.donem) y.eski = 0; Object.assign(a, y); }
    else V.abonelikler.push({ id: kimlik(), anahtar: anahtar(y.ad), ham: y.ad, eski: 0, karar: '', kez: 0, ...y });
    $('pencere').close(); kaydet(); git('abone', !a);
  }
});
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  const siradaki = () => [...V.abonelikler].sort((x, y) => yillik(y) - yillik(x)).find(a => !a.karar);
  const cikar = id => { const i = V.abonelikler.findIndex(a => a.id === id); return V.abonelikler.splice(i, 1)[0]; };
  if (d.git) { if (d.git !== 'onay') sonuc = null; git(d.git); }
  else if (d.ay) { ay = d.ay; sonuc = null; git('ozet', false); }
  else if (d.grup) { grup = d.grup; sonuc = null; git('grup'); }
  else if (d.cevap || d.hedef) koy(d.cevap || d.hedef);
  else if ('kalan' in d) { for (const x of V.islemler) if (x.g === '?') x.g = 'diger'; kaydet(); git('ozet'); }
  else if ('yenigrup' in d) { b.outerHTML = '<form id="yeniForm" class="yeniform"><input name="ad" required maxlength="30" pattern=".*\\S.*" aria-label="Yeni grubun adı" placeholder="Grubun adı"><button class="dug">Ekle ve koy</button></form>'; $('yeniForm').ad.focus(); }
  else if ('geri' in d) { V = geri; geri = sonuc = null; kaydet(); git('ozet'); }
  else if (d.tasi) tasi(V.islemler.find(x => x.id === d.tasi));
  else if (d.ayar) grupForm(gr(d.ayar));
  else if ('grupekle' in d) grupForm();
  else if ('sec' in d) $('dosya').click();
  else if (d.oku) oku(d.oku === '1');
  else if ('vazgec' in d) istek?.abort();
  else if ('sirayla' in d) { sirayla = true; ac(siradaki()); }
  else if ('ekle' in d) form();
  else if (d.duzenle) form(bul(d.duzenle));
  else if ('kapat' in d) $('pencere').close();
  else if (d.ac) ac(bul(d.ac));
  else if (d.karar) {
    bul(d.id).karar = d.karar; kaydet(); const y = scrollY, acik = $('pencere').open; git(ekran, false); scrollTo(0, y);
    if (sirayla && siradaki()) ac(siradaki());
    else if (acik) $('pencere').close();
    else document.querySelector(`#ana [data-karar="${d.karar}"][data-id="${CSS.escape(d.id)}"]`).focus({ preventScroll: true });
  }
  else if (d.bitti) { const a = cikar(d.bitti); V.biten.push({ ad: a.ad, anahtar: a.anahtar, yillik: yillik(a), tarih: bugun() }); $('pencere').close(); kaydet(); git(ekran); }
  // Abonelik değilse harcamaları yeniden sorulur.
  else if (d.sil) { const a = cikar(d.sil); V.degil.push(a.anahtar); delete V.kurallar[a.anahtar]; for (const x of V.islemler) if (x.g === 'abone' && anahtar(x.ham) === a.anahtar) x.g = '?'; $('pencere').close(); kaydet(); git(ekran); }
});

fetch('/api/veri').then(r => r.json()).then(o => { V = o.veri; rev = o.rev; claudeVar = o.claude; git('ozet', false); })
  .catch(() => { uyari = 'Uygulamaya ulaşılamadı. Kapatıp yeniden aç.'; git('ilk', false); });
