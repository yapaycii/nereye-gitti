'use strict';
const { yillik, topla, zamYuzde, sonraki, gunFarki, bugun, bol, bosVeri, anahtar, sade, aylar, ayi, grupToplam, toplam, gelir, gunler, odemeAylari, ayEkle, kuralAnahtari, onceki, grupla, grupBirlestir, grupSil, grupAc, aktar, ekstredeMi, ekstreSil } = Hesap;
const $ = i => document.getElementById(i);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// _(metin, değerler): seçili dildeki karşılığı. Türkçesi anahtar, İngilizcesi dil.js'te.
const _ = (m, ...p) => cevir(V.ayar.dil, m, ...p), yer = () => V.ayar.dil === 'en' ? 'en-GB' : 'tr-TR';
const PARA = { TRY: 'TL', EUR: '€', USD: '$', GBP: '£', CHF: 'CHF', AZN: '₼' }, birim = () => PARA[V.ayar.para] || V.ayar.para;
const yazPara = (n, k) => { const o = { minimumFractionDigits: k, maximumFractionDigits: k }; return V.ayar.para === 'TRY' ? n.toLocaleString(yer(), o) + ' TL' : n.toLocaleString(yer(), { ...o, style: 'currency', currency: V.ayar.para, currencyDisplay: 'narrowSymbol' }); };
const tl = n => V.ayar.kurus ? yazPara(n || 0, 2) : yazPara(Math.round(n) || 0, 0);
const tam = n => yazPara(n, Number.isInteger(n) && !V.ayar.kurus ? 0 : 2);
const YOL = { asagi: 'M6 9.5l6 6 6-6', ayar: 'M10.2 4.8L10.6 2.2L13.4 2.2L13.8 4.8L15.8 5.7L18.0 4.1L19.9 6.0L18.3 8.2L19.2 10.2L21.8 10.6L21.8 13.4L19.2 13.8L18.3 15.8L19.9 18.0L18.0 19.9L15.8 18.3L13.8 19.2L13.4 21.8L10.6 21.8L10.2 19.2L8.2 18.3L6.0 19.9L4.1 18.0L5.7 15.8L4.8 13.8L2.2 13.4L2.2 10.6L4.8 10.2L5.7 8.2L4.1 6.0L6.0 4.1L8.2 5.7zM12 9a3 3 0 100 6 3 3 0 000-6z', dosya: 'M6 3.5h8l4 4v13H6zM14 3.5v4h4M9 12.5h6M9 16h6', iade: 'M9 6L4.5 10.5 9 15M4.5 10.5H15a4.5 4.5 0 010 9h-3', soru: 'M9 9.2a3 3 0 115 2.2c-1.2 1-2 1.6-2 3M12 18v.1',
  harita: 'M4 4h9v16H4zM16.5 4H20v7h-3.5zM16.5 14.5H20V20h-3.5z', pasta: 'M11 5a8 8 0 108 8h-8zM15 3.6A8 8 0 0120.4 9H15z', cubuk: 'M4 6h16M4 12h10M4 18h6', aylar: 'M5 20v-9M12 20V4M19 20v-6', akis: 'M4 7c8 0 8 10 16 10M4 15c8 0 8-8 16-8',
  kapat: 'M6 6l12 12M18 6L6 18', kalem: 'M4 20l1-4L16.5 4.5a2.1 2.1 0 013 3L8 19l-4 1zM14.5 6.5l3 3', arti: 'M12 5v14M5 12h14', geri: 'M15 5l-7 7 7 7', ileri: 'M9 5l7 7-7 7', takvim: 'M4 6.5h16V20H4zM4 10.5h16M8 3.5v4M16 3.5v4', tik: 'M5 12.5l4.5 4.5L19 7.5', kilit: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3', guc: 'M12 3.5v8M7 6.5a7.5 7.5 0 1010 0', indir: 'M12 4v11M7 10.5l5 5 5-5M5 20h14', cop: 'M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13' };
const ik = a => `<svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><path d="${YOL[a]}"/></svg>`;
const ikon = (a, ad, veri) => `<button type="button" class="ikon" ${veri} aria-label="${esc(ad)}" title="${esc(ad)}">${ik(a)}</button>`;
const arti = (yazi, veri) => `<button type="button" class="artir" ${veri}>${ik('arti')}${yazi}</button>`;
const kimlik = () => crypto.randomUUID();
const sinif = a => a.karar || 'bekle', DURUM = () => ({ bekle: _('Karar bekliyor'), kalsin: _('Kalsın'), iptal: _('İptal edeceğim') });
const zam = a => zamYuzde(a) ? _('%{0} zam', zamYuzde(a)) : '';
const gunu = a => gunFarki(bugun(), sonraki(a)), gunYazi = a => { const n = gunu(a); return n === 0 ? _('bugün') : n === 1 ? _('yarın') : _('{0} gün sonra', n); };
const EKSTRE = [['Market', '412,50'], ['Dizi platformu', '230,00', 1], ['Akaryakıt', '1.150,00'], ['Müzik uygulaması', '100,00', 1], ['Eczane', '186,00'], ['Spor salonu', '1.500,00', 1], ['Kafe', '145,00'], ['Oyun aboneliği', '250,00', 1], ['Kitapçı', '320,00']];
const tarih = (t, o) => new Intl.DateTimeFormat(yer(), o).format(Hesap.okuTarih(t.length > 7 ? t : t + '-01')), ayAd = a => tarih(a, { month: 'long' }), ayYil = a => tarih(a, { month: 'long', year: 'numeric' }), gunAd = t => tarih(t, { day: 'numeric', month: 'long' });
const LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="1" y="1" width="17" height="30" rx="5" fill="#dff25c"/><rect x="20" y="1" width="11" height="14" rx="4.5" fill="#38c6bd"/><rect x="20" y="17" width="11" height="14" rx="4.5" fill="#ff7b61"/></svg>';
// Açıklama butonu içindekini gösterir: renk anahtarıysa renklerin kendisi, değilse konunun simgesi ve adı.
const ornek = R => `<span class="ornek" aria-hidden="true">${R.slice(0, 4).map(r => `<i style="background:${r}"></i>`).join('')}</span>`;
let bilgiNo = 0; const bilgi = (ic, ad, isaret) => { const id = 'bilgi' + ++bilgiNo; return `<span class="bilgi"><button type="button" aria-describedby="${id}">${isaret}<span>${ad}</span></button><span role="tooltip" id="${id}">${ic}</span></span>`; };
const hareket = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;

// sonuc: son okunan ekstrenin özeti ve ondan önceki veri; geri: bildirimdeki "Geri al" denince dönülecek veri; yigin: üst üste açılan pencereler.
let V = bosVeri(), rev = 0, claudeVar = false, ekran = 'ilk', ay = '', gun = '', sirayla = false, dosyalar = [], uyari = '', sonuc = null, geri = null, istek = null, kuyruk = Promise.resolve(), yigin = [], kutla = false, odak = '';
const bul = id => V.abonelikler.find(a => a.id === id), isl = id => V.islemler.find(x => x.id === id), gr = id => V.gruplar.find(g => g.id === id), don = () => ekran === 'ozet' && gun || ay, donAd = () => don().length > 7 ? gunAd(don()) : ayAd(ay), gt = (id, a = don(), g) => grupToplam(V, id, a, g);
// Tek güne bakılırken aylık sınır ve önceki ayla karşılaştırma geçerli değildir.
const once = () => don().length > 7 ? null : onceki(V, ay);
// Hazır grupların adı İngilizcede çevrilir; kullanıcının değiştirdiği ad olduğu gibi kalır.
const HAZIR = new Map(bosVeri().gruplar.map(g => [g.id, g.ad])), gad = g => HAZIR.get(g.id) === g.ad ? _(g.ad) : g.ad;
const grAd = id => id === '+' ? _('Gelir') : id === '-' ? _('Sayılmıyor') : id === '?' ? _('Grubu belli değil') : gad(gr(id));
const sinirDurum = g => !g.sinir || don().length > 7 ? 'yok' : gt(g.id) > g.sinir ? 'asti' : 'icinde', sinirYazi = g => !g.sinir ? _('sınır yok') : gt(g.id) > g.sinir ? _('sınırı {0} aştı', tl(gt(g.id) - g.sinir)) : _('sınıra {0} var', tl(g.sinir - gt(g.id)));
const farkYazi = d => Math.round(d) ? _(d > 0 ? '{0} fazla' : '{0} az', tl(Math.abs(d))) : _('aynı');
// Son ay yarımsa karşılaştırma önceki ayın yalnız aynı günleriyle yapılır.
const neyeGore = o => o.gun < 31 ? _('{0} ayının ilk {1} gününe', ayAd(o.ay), o.gun) : _('{0} ayına', ayAd(o.ay));
const topT = l => l.reduce((t, x) => t + x.tutar, 0);
// Emin olunamayan işlemler iş yerine göre toplanır, en büyüğü önce sorulur.
function sorular() { const M = new Map(); for (const x of V.islemler) if (x.g === '?') { const k = kuralAnahtari(x) || x.id; M.set(k, [...(M.get(k) || []), x]); } return [...M.values()].sort((a, b) => Math.abs(topT(b)) - Math.abs(topT(a))); }

// Değişiklikler sırayla kaydedilir; başka pencerede değişmişse oradaki hali yüklenir.
function kaydet(donus) {
  kuyruk = kuyruk.then(async () => {
    const r = await fetch('/api/veri', { method: 'PUT', body: JSON.stringify({ rev, veri: V, donus }) }), o = await r.json();
    if (r.status === 409) { V = o.veri; rev = o.rev; uyari = o.hata; geri = sonuc = null; $('haber').hidden = true; $('pencere').close(); git(ekran); } else if (!r.ok) throw new Error(o.hata); else rev = o.rev;
  }).catch(e => { uyari = _('Kaydedilemedi.') + ' ' + (e instanceof TypeError ? _('Uygulama kapanmış olabilir, yeniden aç.') : e.message); $('pencere').close(); git(ekran); });
  return kuyruk;
}
// Silinen her şey bir süre geri alınabilir; bütün verileri silmek dışında.
function haber(yazi, onceki_) {
  geri = onceki_; const e = $('haber'); e.innerHTML = `<span>${esc(yazi)}</span>${onceki_ ? `<button data-geri>${_('Geri al')}</button>` : ''}`; e.hidden = false;
  clearTimeout(haber.t); haber.t = setTimeout(() => { e.hidden = true; }, 10e3);
}

/* ---------- grafikler: ne çizileceği burada, nasıl çizileceği grafik.js'te ---------- */
const GORUNUM = [['harita', 'Harita'], ['pasta', 'Pasta'], ['cubuk', 'Çubuk'], ['aylar', 'Aylar'], ['akis', 'Akış']], gorunum = () => V.ayar.gorunum[ekran] || 'harita';
const YESIL = '#9cee62', KALAN = '#5b9bf0', RENKLER = { bekle: '#dff25c', kalsin: '#38c6bd', iptal: '#ff7b61' };
// Tek buton: her basışta sıradaki görünüme geçer, simge hangisinde olduğunu gösterir.
const grafikYeri = () => { const i = GORUNUM.findIndex(([k]) => k === gorunum()), [k, y] = GORUNUM[i], [sk, sy] = GORUNUM[(i + 1) % GORUNUM.length], sonraki_ = _('Sıradaki grafik: {0}', _(sy));
  return `<div class="gorunum"><button data-gorunum="${sk}" title="${sonraki_}" aria-label="${_('Grafiği değiştir')}. ${_(y)}. ${sonraki_}">${ik(k)}</button><span id="renkler"></span></div><div class="cizim" id="cizim"></div>`; };
// Yalnız ekrandaki grafikte geçen renkler yazılır.
function renkYaz(tur, { L, hepsi, G, gel }) {
  const sirali = [...hepsi].sort((a, b) => b.t - a.t), var_ = s => L.some(x => x.s === s), gunMu = don().length > 7, gizli = ekran === 'ozet' ? V.gruplar.filter(g => !g.say) : [], gelirRenk = gel && !(gunMu && tur === 'akis') ? [[YESIL, _('Gelir')]] : [];
  const R = tur === 'aylar' ? (ekran === 'abone' ? [['#111', _('O ay ödeyeceğin')]] : ekran === 'ozet' ? [...(aylar(V).slice(-12).some(a => gelir(V, a)) ? [[YESIL, _('Gelir')]] : []), ...G.map(({ g, i }) => [Grafik.renk(i), esc(gad(g))])] : G.map(({ g, i }) => [Grafik.renk(i), esc(gad(g))]))
    : ekran === 'abone' && tur !== 'pasta' ? Object.entries(DURUM()).filter(([k]) => var_(k)).map(([k, y]) => [RENKLER[k], `${y} <span class="soft">${tl(topla(V.abonelikler.filter(a => sinif(a) === k)))}</span>`])
    : tur === 'pasta' || tur === 'akis' ? [...(tur === 'akis' ? gelirRenk : []), ...sirali.map(x => [x.renk, x.ad])]
    : [...[['yok', RENKLER.bekle, gunMu ? _('Harcama') : _('Sınır yok')], ['icinde', RENKLER.kalsin, _('Sınırın içinde')], ['asti', RENKLER.iptal, _('Sınırı aştı')]].filter(([s]) => var_(s)).map(([, r, y]) => [r, y]), ...gelirRenk, ...(tur === 'harita' && hepsi.length > L.length ? [[KALAN, _('Kalan')]] : [])];
  const not = [tur === 'cubuk' && L.some(x => x.sinir) ? _('Kesik çizgi, koyduğun sınırı gösterir.') : '', gizli.length ? _('Toplama katılmayan: {0}', gizli.map(g => esc(gad(g))).join(', ')) : ''].filter(Boolean);
  $('renkler').innerHTML = R.length ? bilgi(`<ul class="anahtar">${R.map(([r, y]) => `<li style="--c:${r}"><i></i><span>${y}</span></li>`).join('')}</ul>${not.map(n => `<p style="margin-top:8px">${n}</p>`).join('')}`, _('Renkler'), ornek(R.map(r => r[0]))) : '';
}
function grafikCiz(renkler = true) {
  const e = $('cizim'); if (!e) return; const W = e.clientWidth, tur = gorunum(), aboneMi = ekran === 'abone', G = V.gruplar.map((g, i) => ({ g, i })).filter(({ g }) => g.say);
  const L = aboneMi ? V.abonelikler.map((a, i) => ({ ad: esc(a.ad), t: yillik(a), s: sinif(a), renk: Grafik.renk(i), z: zam(a), kaynak: ['bekle', 'kalsin', 'iptal'].indexOf(sinif(a)), veri: `data-ac="${esc(a.id)}"`, soz: `${_('yılda {0}', tl(yillik(a)))}, ${DURUM()[sinif(a)]}` }))
    : G.filter(({ g }) => gt(g.id) > 0).map(({ g, i }) => ({ ad: esc(gad(g)), t: gt(g.id), s: sinirDurum(g), renk: sinirDurum(g) === 'asti' ? RENKLER.iptal : Grafik.renk(i), sinir: don().length > 7 ? 0 : g.sinir, z: sinirDurum(g) === 'asti' ? _('{0} aştı', tl(gt(g.id) - g.sinir)) : '', veri: `data-grup="${esc(g.id)}"`, soz: tl(gt(g.id)) + (g.sinir && don().length < 8 ? `, ${sinirYazi(g)}` : '') }));
  const gunMu = don().length > 7, gel = aboneMi ? 0 : gelir(V, don()), toplami = L.reduce((q, x) => q + x.t, 0), yazi = x => `${x.ad}: ${x.soz}`, A = { tl, kisa, yazi, yuzde: n => _('%{0}', n) }, gelirDilimi = { ad: _('Gelir'), t: gel, s: 'kazanilan', renk: YESIL, isaret: '+', veri: 'data-grup="+"', soz: tl(gel) };
  // Maaş günü gibi tek bir günde "kalan" bir şey anlatmaz; yalnız ayda gösterilir.
  const hepsi = gel > toplami && !gunMu ? [...L, { ...gelirDilimi, ad: _('Kalan'), s: 'kalan', renk: KALAN, isaret: '', t: gel - toplami, soz: _('{0} harcanmadı', tl(gel - toplami)) }] : L;
  // Gelir harcamalarla aynı ölçekte çizilirse onları ezer; kendi şeridinde durur.
  const serit = gel ? `<div class="gelirbar"><button data-grup="+" style="flex:${gel} 1 0">${_('Gelir')} <b>+${tl(gel)}</b></button>${toplami > gel ? `<p style="flex:${toplami - gel} 1 0" data-ipucu="${_('Gelirini aşan')}: ${tl(toplami - gel)}">${(toplami - gel) / toplami > .3 ? `${_('Gelirini aşan')} <b>${tl(toplami - gel)}</b>` : ''}</p>` : ''}</div>` : '';
  if (renkler) renkYaz(tur, { L, hepsi, G, gel });
  if (tur === 'aylar') e.innerHTML = Grafik.aylar(aboneMi ? odemeAylari(V.abonelikler).map(({ ay: a, t }) => ({ ad: tarih(a, { month: 'short' }), soz: `${ayYil(a)}: ${tl(t)}`, veri: '', S: [[{ t, renk: '#111' }]] }))
    : aylar(V).slice(-12).map(a => { const gg = gelir(V, a), h = Math.max(0, toplam(V, a)), grupSutun = G.map(({ g, i }) => ({ t: Math.max(0, gt(g.id, a)), renk: Grafik.renk(i), soz: `${esc(gad(g))}, ${ayYil(a)}: ${tl(gt(g.id, a))}` })); return { ad: tarih(a, { month: 'short' }), secili: a === ay, veri: `data-ay="${a}"`, soz: `${ayYil(a)}: ${gg ? `${_('gelir')} ${tl(gg)}, ` : ''}${_('harcama')} ${tl(h)}`, S: ekran === 'ozet' ? [[{ t: gg, renk: YESIL, soz: `${_('Gelir')}, ${ayYil(a)}: ${tl(gg)}` }], grupSutun] : [grupSutun] }; }), A);
  else if (!hepsi.length) e.innerHTML = serit + `<p class="soft" style="padding:40px 0">${_(gunMu ? 'Bu gün gruplanmış harcama yok.' : 'Bu ay gruplanmış harcama yok.')}</p>`;
  else if (tur === 'pasta') e.innerHTML = Grafik.pasta(hepsi, { ...A, orta: aboneMi ? [_('yılda'), tl(toplami)] : gel > toplami && !gunMu ? [_('Gelir'), tl(gel)] : [_('Harcama'), tl(toplami)] });
  else if (tur === 'cubuk') e.innerHTML = serit + Grafik.cubuk(L, A);
  else if (tur === 'akis') e.innerHTML = aboneMi ? Grafik.akis(Object.entries(DURUM()).map(([k, ad]) => ({ ad, renk: RENKLER[k], t: topla(V.abonelikler.filter(a => sinif(a) === k)) })), L.map(x => ({ ...x, renk: RENKLER[x.s] })), W, A)
    : Grafik.akis(gel && !gunMu ? [gelirDilimi, { ad: _('Gelirini aşan'), t: toplami - gel, renk: '#ff7b61' }] : [{ ad: _('Harcama'), t: toplami, renk: '#111' }], hepsi, W, A);
  else e.innerHTML = serit + Grafik.harita(hepsi, W, innerWidth <= 820 ? 520 : Math.min(520, Math.max(380, innerHeight * .46)), A);
}

// İade, hangi gruptan düşüleceğini sorar; asıl kaydı grup kutucuğu yapar.
const secenekler = (nit, x, secili) => { const iade = x.tutar < 0 && !!gr(secili); return `<div class="secenek${iade ? ' iadesec' : ''}">${x.tutar < 0 ? `<button type="button" ${nit}="+" ${secili === undefined ? '' : `aria-pressed="${secili === '+'}"`}>${_('Gelir')}</button>` : ''}${V.gruplar.map(g => `<button type="button" ${nit}="${esc(g.id)}" ${secili === undefined ? '' : `aria-pressed="${g.id === secili}"`}>${esc(gad(g))}</button>`).join('')}<button type="button" class="yeni" data-yenigrup>${ik('arti')}${_('Yeni grup')}</button>${x.tutar < 0 ? `<button type="button" class="yeni iade" data-iade aria-pressed="${iade}">${ik('iade')}${_('İade')}</button><p role="status">${iade ? _('Hangi grubun iadesi? Yukarıdan seç, o gruptan düşülür.') : ''}</p>` : ''}</div>`; };
// İade çoğunlukla tek seferliktir; kural olarak hatırlanması istenerek seçilir.
const hepKutu = (iade = false) => `<label class="tik"><input type="checkbox" id="hep" ${iade ? '' : 'checked'}>${_('Bundan sonra hep böyle yap')}</label>`;
function sonucYazi() {
  if (!sonuc) return ''; const { S, yeni, abone } = sonuc, F = S.filter(x => x.durum === 'fark'), yok = S.filter(x => x.durum === 'yok');
  return F.map(x => `<p class="uyari" role="alert">${esc(x.ad)}: ${x.fark ? _('okunan işlemlerle ekstredeki bakiye arasında {0} fark var.', tam(x.fark)) : _('bazı satırlar okunamadı.')} ${_('Eksik ya da yanlış okunan işlem olabilir.')}</p>`).join('')
    + `<div class="sira"><p class="${F.length || yok.length ? '' : 'uygun'}">${yeni ? (abone ? _('{0} yeni işlem eklendi, {1} abonelik bulundu.', yeni, abone) : _('{0} yeni işlem eklendi.', yeni)) : _('Bu ekstredeki işlemlerin hepsi zaten vardı.')}${S.every(x => x.durum === 'tam') ? ' ' + _('Toplam, ekstredeki bakiyeyle aynı.') : ''}</p>${yeni ? `<button class="duz" data-geri="ekstre">${_('Geri al')}</button>` : ''}</div>`
    + (yok.length ? `<p class="soft">${_('{0}: ekstrede başlangıç ve bitiş bakiyesi bulunamadı, toplamı kontrol edemedik.', yok.map(x => esc(x.ad)).join(', '))}</p>` : '');
}
// Giren para artıyla, çıkan yalın yazılır.
const para = x => x.tutar < 0 ? `<span class="giren">+${tam(-x.tutar)}</span>` : tam(x.tutar);
const islemListe = (L, alt) => `<ul class="liste">${L.map(x => `<li><button class="satir" data-islem="${esc(x.id)}"><span class="yay"><b>${esc(x.ham)}</b><small>${alt(x)}</small></span><span class="tut">${para(x)}</span></button></li>`).join('')}</ul>`;

const pdfVar = () => dosyalar.some(d => /\.pdf$/i.test(d.name));
const aralik = () => _('{0} göre', neyeGore(once()));
const CIZ = {
  ilk: () => `<div class="giris"><div class="soz"><h1 tabindex="-1">${_('Bu ay paran nereye gitti?')}</h1><p class="soft">${_('Banka ya da kart ekstreni ver. Harcamalarını gruplara ayıralım, gelirini ve aboneliklerini bulalım.')}</p>
    <div class="sira"><button class="dug" data-sec>${_('Ekstre seç')}</button><button class="dug cizgili" data-yeniislem>${ik('arti')}${_('Harcama ya da gelir yaz')}</button>${bilgi(`${_('PDF ya da CSV.')} ${_('Hesap ve kart ekstreni birlikte verebilirsin, kart borcu ödemesi iki kez sayılmaz.')}`, _('Hangi dosyalar?'), ik('dosya'))}</div>${claudeVar ? '' : `<small class="soft">${_('Claude Code bulunamadı, bu yüzden yalnız CSV okunur.')}</small>`}${ekstreler().length ? `<button class="duz" data-ekstreler>${_('Eklediğin ekstreler')}</button>` : ''}</div>
    <ul class="ekstre" aria-hidden="true">${EKSTRE.map(([a, t, f], i) => `<li ${f ? `class="f" style="--n:${i / 2 | 0}"` : ''}><span>${_(a)}</span><span>${t}</span></li>`).join('')}</ul></div>
    <section class="nasil"><h2>${_('Nasıl çalışır?')}</h2><ol>${[[_('Ekstreni indir'), _('Bankanın uygulamasından PDF ya da CSV olarak al.')], [_('Buraya ver'), _('Harcamalarını gruplara ayırır, emin olmadığını sana sorarız.')], [_('Nereye gittiğini gör'), _('Toplamın, sınırların ve aboneliklerin tek yerde.')]].map(([b, y]) => `<li><b>${b}</b><span class="soft">${y}</span></li>`).join('')}</ol>
    <p>${ik('kilit')}<span><b>${_('Harcamaların yalnız bu bilgisayarda saklanır.')}</b> ${_('Bize ya da başka birine gönderilmez. Ekstreyi Claude okusun istersen yalnız kendi Claude hesabına gider, önce sana sorarız. İstersen adını, kart numaranı ve IBAN\'ını dosyadan önceden silebilirsin.')}</span></p></section>`,
  izin: () => {
    const p = pdfVar(), c = dosyalar.some(d => !/\.pdf$/i.test(d.name));
    const liste = `<div class="odeme"><ul class="dosyalar">${dosyalar.map(d => `<li><b>${esc(d.name)}</b><span class="soft">${Math.max(1, Math.round(d.size / 1024)).toLocaleString(yer())} KB</span></li>`).join('')}</ul>`;
    if (!claudeVar) return `<div class="tek"><h1 tabindex="-1">${p ? _('PDF için Claude gerekiyor') : _('Ekstreye bakalım mı?')}</h1>${liste}<p>${p ? _('Bu bilgisayarda Claude Code bulunamadı. Bankandan ekstreyi CSV olarak indirebilirsin.') : _('Dosya bu bilgisayardan çıkmaz. Her iş yerinin grubunu bir kez sana sorarız, sonra hatırlarız.')}</p></div>
      <div class="sira">${p ? `<button class="dug" data-sec>${_('Başka dosya seç')}</button>` : `<button class="dug" data-oku="0">${_('Harcamaları grupla')}</button>`}</div></div>`;
    return `<div class="tek"><h1 tabindex="-1">${dosyalar.length > 1 ? _('Ekstrelerini Claude okusun mu?') : _('Ekstreni Claude okusun mu?')}</h1>${liste}
      <p>${p ? _('PDF olduğu gibi, içindeki bütün işlemlerle kendi Claude hesabına gönderilir.') : ''} ${c ? _("CSV'den yalnız açıklama ve tutar gönderilir; kart numarası ve IBAN silinir.") : ''} ${_('Sonuçlar bu bilgisayarda saklanır.')}</p></div>
      <div class="sira"><button class="dug" data-oku="1">${_('Gönder ve grupla')}</button>${p ? `<button class="duz" data-git="ilk">${_('Vazgeç')}</button>` : `<button class="duz" data-oku="0">${_('Göndermeden kendim grupla')}</button>`}</div></div>`;
  },
  okuma: () => `<div class="tek"><h1 tabindex="-1">${_('Ekstren okunuyor')}</h1><div class="bekleme" role="progressbar" aria-label="${_('Okunuyor')}"><i></i></div><p class="soft">${_('Uzun ekstrelerde bir iki dakika sürebilir.')}</p><div><button class="duz" data-vazgec>${_('Vazgeç')}</button></div></div>`,
  onay: () => { const Q = sorular(), q = Q[0], x = q[0], n = Q.length, gir = x.tutar < 0, son = gunAd(q.reduce((s, y) => y.tarih > s ? y.tarih : s, ''));
    return `<div class="tek">${sonucYazi()}<h1 tabindex="-1">${gir ? _('Bu gelen para ne?') : _('Bu hangi gruba ait?')}</h1><p class="soft">${n > 1 ? _('{0} ödemeden emin olamadık.', n) : _('Bir ödemeden emin olamadık.')}</p>
    <div class="odeme"><div><mark>${esc(x.ham)}</mark></div><div><div class="dev orta">${gir ? '+' : ''}${tam(Math.abs(topT(q)))}</div><span class="soft">${q.length > 1 ? _('{0} kez, son olarak {1}', q.length, son) : son}</span></div>${secenekler('data-cevap', x)}${hepKutu()}</div>
    <div class="sira"><button class="duz" data-cevap="-">${gir ? _('Gelir değil, sayma') : _('Harcama değil, sayma')}</button>${n > 3 && gr('diger') ? `<button class="duz" data-kalan>${_('Kalan harcamaların hepsi {0}', esc(gad(gr('diger'))))}</button>` : ''}</div></div>`; },
  ozet: () => {
    const islemBas = b => `<div class="bolbas"><h2>${b}</h2><button class="dug ufak" data-yeniislem data-tarih="${gun}">${ik('arti')}${_('Harcama ya da gelir ekle')}</button></div>`;
    const G = V.gruplar.filter(g => g.say), o = once(), D = o ? G.map(g => ({ g, d: gt(g.id) - gt(g.id, o.ay, o.gun) })).filter(x => Math.round(x.d)).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)) : [], asan = G.filter(g => sinirDurum(g) === 'asti'), I = V.islemler.filter(x => x.tarih.startsWith(don())).sort((a, b) => a.tarih < b.tarih ? 1 : -1), bek = I.filter(x => x.g === '?');
    const t = toplam(V, don()), gel = gelir(V, don()), f = o ? t - toplam(V, o.ay, o.gun) : 0, en = [...D].sort((a, b) => f > 0 ? b.d - a.d : a.d - b.d)[0];
    const soz = [gun ? '' : !o ? _('Önceki ayın tamamı ekstrelerinde yok, bu yüzden karşılaştırmadık.') : Math.abs(f) < 100 ? _('{0} göre neredeyse aynı.', neyeGore(o)) : _('{0} göre <b>{1}</b> harcadın.', neyeGore(o), farkYazi(f)) + (en ? ' ' + _('En büyük fark: <b>{0}</b>.', esc(gad(en.g))) : ''), !gel ? '' : gel < t ? _('Gelirinden <b>{0}</b> fazla harcadın.', tl(t - gel)) : gun ? '' : _('Gelirinden <b>{0}</b> kaldı.', tl(gel - t))].filter(Boolean).join(' ');
    return `${sonuc ? `<div class="tek sonuc">${sonucYazi()}</div>` : ''}<div class="donemsatir"><h1 tabindex="-1"><button class="donem" data-takvim aria-haspopup="dialog">${gun ? tarih(gun, { day: 'numeric', month: 'long', year: 'numeric' }) : ayYil(ay)}${ik('asagi')}</button></h1>${gun ? `<button class="duz" data-ay="${ay}">${_('Bütün aya dön')}</button>` : ''}</div>
    <div class="ust"><div><p style="font-size:20px">${_('Toplam harcama')}</p><div class="dev" id="toplam">${tl(t)}</div></div>${soz ? `<p class="cumle">${soz}</p>` : ''}</div>
    ${grafikYeri()}
    ${bek.length ? `<p style="margin-top:18px">${_('{0} işlem henüz bir grupta değil, toplama katılmadı.', bek.length)} <button class="duz" data-git="onay">${_('Şimdi grupla')}</button></p>` : ''}
    ${gun ? `<section style="margin-top:44px">${islemBas(_('O günün işlemleri'))}${I.length ? islemListe(I, x => esc(grAd(x.g))) : `<p class="soft" style="padding-top:14px">${_('Bu gün işlem yok.')}</p>`}</section>` : `<div class="iki"><section><h2 class="bolbas">${o ? aralik() : _('Karşılaştırma')}</h2>${D.length ? `<ul class="liste">${D.slice(0, 4).map(({ g, d }) => `<li><button class="satir" data-grup="${esc(g.id)}"><b class="yay">${esc(gad(g))}</b><span class="tut">${farkYazi(d)}</span></button></li>`).join('')}</ul>` : `<p class="soft" style="padding-top:14px">${o ? _('Gruplarda fark yok.') : _('İki ay art arda olunca burada görünür.')}</p>`}
      <h2 class="bolbas" style="margin-top:28px">${_('Sınırını aşanlar')}</h2>${asan.length ? `<ul class="liste">${asan.map(g => `<li><button class="satir" data-grup="${esc(g.id)}"><span class="yay"><b>${esc(gad(g))}</b><small>${_('sınır {0}, harcanan {1}', tl(g.sinir), tl(gt(g.id)))}</small></span><span class="zam asti">${_('{0} aştı', tl(gt(g.id) - g.sinir))}</span></button></li>`).join('')}</ul>` : `<p class="soft" style="padding-top:14px">${G.some(g => g.sinir) ? _('Bu ay sınırını aşan grup yok.') : _('Henüz sınır koymadın. Bir gruba basıp aylık sınır koyabilirsin.')}</p>`}</section>
    <section>${islemBas(_('Son işlemler'))}${islemListe(I.slice(0, 5), x => `${gunAd(x.tarih)}, ${esc(grAd(x.g))}`)}<button class="duz" data-tumu>${_('Bütün işlemler ve arama')}</button></section></div>`}`;
  },
  gruplar: () => { const say = V.islemler.filter(x => x.g === '-' && ayi(x) === ay); return `<h1 tabindex="-1" class="sayfa">${_('Gruplar')}</h1>
    ${aylar(V).length ? grafikYeri() : ''}
    <ul class="liste tablo">${V.gruplar.map(g => `<li class="satir"><span class="yay"><button class="adi" data-grup="${esc(g.id)}">${esc(gad(g))}</button><small>${g.say ? sinirYazi(g) : _('toplama katılmıyor')}</small></span>${g.sinir ? Grafik.olcu(gt(g.id), g.sinir, Math.max(gt(g.id), g.sinir), sinirDurum(g)) : ''}<span class="tut">${tl(gt(g.id))}<small>${g.sinir ? _('sınır {0}', tl(g.sinir)) : ayAd(ay)}</small></span>${ikon('kalem', _('{0} grubunu ayarla', gad(g)), `data-ayar="${esc(g.id)}"`)}</li>`).join('')}<li>${arti(_('Grup ekle'), 'data-grupekle')}</li></ul>
    ${say.length ? `<p style="margin-top:18px"><button class="duz" data-grup="-">${_('Saymadıklarımız: {0} ayında {1} işlem', ayAd(ay), say.length)}</button></p>` : ''}`; },
  abone: () => {
    if (!V.abonelikler.length) return `<div class="tek"><h1 tabindex="-1">${_('Henüz abonelik yok')}</h1><p class="soft">${_('Ekstrende düzenli yenilenen bir ödeme bulunca burada görünür.')}</p><div><button class="dug" data-ekle>${ik('arti')}${_('Abonelik ekle')}</button></div></div>`;
    const A = V.abonelikler, ip = A.filter(a => a.karar === 'iptal'), bek = A.filter(a => !a.karar), Z = A.filter(zam);
    return `<div class="ust"><div><h1 tabindex="-1">${_('Aboneliklere yılda giden')}</h1><div class="dev">${tl(topla(A))}</div></div>
    <div class="yan">${ip.length ? `<p class="kazanc">${_('İptal edince yılda {0} sende kalır', tl(topla(ip)))}</p>` : ''}${V.biten.length ? `<p class="soft">${_('Şimdiye kadar iptal ettiklerin yılda {0} ediyordu.', tl(V.biten.reduce((t, x) => t + x.yillik, 0)))}</p>` : ''}${bek.length ? `${ip.length ? '' : `<p class="soft">${_('{0} abonelik için henüz karar vermedin.', bek.length)}</p>`}<button class="dug" data-sirayla>${_('Sırayla karar ver')}</button>` : ''}</div></div>
    ${grafikYeri()}
    <div class="iki"><section><h2 class="bolbas">${_('Yaklaşan ödemeler')}</h2><ul class="liste">${[...A].sort((a, b) => gunu(a) - gunu(b)).slice(0, 3).map(a => `<li><button class="satir" data-ac="${esc(a.id)}"><span class="gun">${gunu(a) ? _('{0} gün', gunu(a)) : _('bugün')}</span><b class="yay">${esc(a.ad)}</b><span class="tut">${tam(a.tutar)}</span></button></li>`).join('')}</ul></section>
    <section><h2 class="bolbas">${_('Zam gelenler')}</h2>${Z.length ? `<ul class="liste">${Z.map(a => `<li><button class="satir" data-ac="${esc(a.id)}"><span class="yay"><b>${esc(a.ad)}</b><small>${_('önce {0}, şimdi {1}', tam(a.eski), tam(a.tutar))}</small></span><span class="zam">${zam(a)}</span></button></li>`).join('')}</ul>` : `<p class="soft" style="padding-top:14px">${_('Ekstrelerinde zam görünmüyor.')}</p>`}</section></div>${abListe()}`;
  }
};
const abListe = () => { const L = [...V.abonelikler].sort((a, b) => yillik(b) - yillik(a)), mx = yillik(L[0]); return `<h2 style="margin-top:56px">${_('Hepsi')}</h2>
    <ul class="liste tablo">${L.map(a => `<li class="satir ${sinif(a)}"><span class="yay"><button class="adi" data-ac="${esc(a.id)}">${esc(a.ad)}</button><small>${gunYazi(a)}${a.donem === 'ay' ? `, ${_('yılda {0}', tl(yillik(a)))}` : ''}</small></span><span class="cubuk" aria-hidden="true"><i style="width:${yillik(a) / mx * 100}%"></i></span><span class="tut">${tam(a.tutar)}<small>${a.donem === 'ay' ? _('her ay') : _('her yıl')}</small></span>
    <span class="secim" role="group" aria-label="${_('{0} için karar', esc(a.ad))}">${['kalsin', 'iptal'].map(k => `<button class="${k}" data-karar="${k}" data-id="${esc(a.id)}" aria-pressed="${a.karar === k}">${k === 'iptal' ? _('İptal') : _('Kalsın')}</button>`).join('')}${ikon('kalem', _('{0} aboneliğini düzenle', a.ad), `data-duzenle="${esc(a.id)}"`)}</span></li>`).join('')}<li>${arti(_('Abonelik ekle'), 'data-ekle')}</li></ul>`; };

const SIRA = ['ilk', 'ozet', 'abone', 'gruplar'];
function canlandir(e, sinif_) { e.classList.remove('sagdan', 'soldan', 'kutla', 'belir'); void e.offsetWidth; e.classList.add(sinif_); }
function git(e, odakla = true) {
  const A = aylar(V), n = sorular().length, onceEkran = ekran; if (gun) ay = gun.slice(0, 7); else if (!A.includes(ay)) ay = A.at(-1) || bugun().slice(0, 7);
  document.documentElement.lang = V.ayar.dil; document.body.dataset.birak = _('Bırak, bakalım'); $('ipucu').hidden = true;
  if (e === 'onay' && !n) e = 'ozet';
  if (e === 'ozet' && !A.length) { e = 'ilk'; gun = ''; }
  if (e === 'izin' && !dosyalar.length) e = 'ilk';
  ekran = e; const dolu = A.length || V.abonelikler.length;
  $('bas').innerHTML = `<button class="marka" data-git="ozet" aria-label="Nereye Gitti">${LOGO}</button>` + (dolu && e !== 'okuma' ? `<nav aria-label="${_('Sayfalar')}">${[...(A.length ? [['ozet', _('Özet')]] : []), ['abone', _('Abonelikler')], ['gruplar', _('Gruplar')]].map(([k, v]) => `<button data-git="${k}" ${k === e ? 'aria-current="page"' : ''}>${v}</button>`).join('')}${n && e !== 'onay' ? `<button data-git="onay">${_('Sorulacak ({0})', n)}</button>` : ''}</nav>` : '')
    + (['ilk', 'okuma'].includes(e) ? '' : `<button class="dug" data-git="ilk">${_('Ekstre ekle')}</button>`) + (e === 'okuma' ? '' : ikon('ayar', yeniSurum ? _('Ayarlar, yeni sürüm var') : _('Ayarlar'), `data-ayarlar ${yeniSurum ? 'data-yeni' : ''}`));
  $('ana').innerHTML = (uyari ? `<p class="uyari" role="alert" style="margin-bottom:20px">${esc(uyari)}</p>` : '') + CIZ[e](); uyari = ''; grafikCiz();
  if (e === 'ozet' && kutla) { kutla = false; canlandir($('ana'), 'kutla'); say($('toplam'), toplam(V, don())); setTimeout(() => $('ana').classList.remove('kutla'), 1800); setTimeout(teklifEt, 2500); }
  else if (e !== onceEkran) canlandir($('ana'), SIRA.indexOf(e) >= SIRA.indexOf(onceEkran) ? 'sagdan' : 'soldan');
  else $('ana').classList.remove('sagdan', 'soldan', 'kutla', 'belir');
  // Tarayıcının geri tuşu bir önceki sayfaya döner.
  if (ekran !== 'izin' && ekran !== 'okuma' && history.state?.e !== ekran) history[history.state ? 'pushState' : 'replaceState']({ e: ekran }, '');
  if (odakla) { scrollTo(0, 0); $('ana').querySelector('h1').focus?.({ preventScroll: true }); }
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
  const uygun = d => /\.(pdf|csv)$/i.test(d.name), olmaz = [...L].filter(d => !uygun(d)); dosyalar = [...L].filter(uygun);
  if (!dosyalar.length) uyari = _('Yalnız PDF ve CSV açılabiliyor. Excel dosyasını CSV olarak kaydedip ver.');
  else if (dosyalar.reduce((t, d) => t + d.size, 0) > 20e6) { uyari = _('Dosyalar çok büyük. Toplam 20 MB\'ı geçmesin.'); dosyalar = []; }
  else if (olmaz.length) uyari = _('Yalnız PDF ve CSV açılabiliyor. Alınmayan: {0}', olmaz.map(d => d.name).join(', '));
  git('izin');
}
const b64 = d => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result.split(',')[1] || ''); r.onerror = () => rej(new Error(_('{0} okunamadı.', d.name))); r.readAsDataURL(d); });
async function oku(claudeIle) {
  const i = istek = new AbortController(); git('okuma');
  try {
    const gonder = await Promise.all(dosyalar.map(async d => ({ ad: d.name, b64: await b64(d) })));
    const r = await fetch('/api/oku', { method: 'POST', body: JSON.stringify({ dosyalar: gonder, claudeIle }), signal: i.signal }), o = await r.json();
    if (!r.ok) throw new Error(o.hata);
    // Okuma dakikalar sürebilir; bu arada başka pencerede yapılan değişiklik varsa ekstre onun üstüne eklenir.
    await kuyruk; const g = await sunucudan('/api/veri', { signal: i.signal }); if (g.rev !== rev) { V = g.veri; rev = g.rev; }
    const s = aktar(V, o.sonuc.map(x => x.islemler), kimlik, o.sonuc.map(x => x.ad)); geri = null; $('haber').hidden = true; sonuc = { once: V, S: o.sonuc.map(({ islemler, ...x }) => x), yeni: s.yeni, abone: s.abone }; V = s.veri; dosyalar = []; istek = null; ay = gun = ''; kutla = true;
    git('onay'); kaydet(); // önce ekran: kayıt hatası çıkarsa üstünde görünsün
  } catch (e) {
    istek = null; if (e.name !== 'AbortError') uyari = e instanceof TypeError ? _('Uygulamaya ulaşılamadı. Kapatıp yeniden aç.') : e.message; git('izin');
  }
}

/* ---------- pencereler: her biri { baslik, ic, ikonlar? } döndüren bir işlev; üst üste açılınca geri oku çıkar ---------- */
// Üstüne pencere açılan liste, geri dönünce kaldığı yerden devam eder.
const govde = () => $('pencere').querySelector('.pic');
function pencere(ciz) { if (yigin.at(-1)) yigin.at(-1).y = govde().scrollTop; yigin.push(ciz); goster(); }
function goster() {
  const p = $('pencere'), c = yigin.at(-1)?.(); if (!c) return p.close();
  p.innerHTML = `<div class="pbas">${yigin.length > 1 ? ikon('geri', _('Geri'), 'data-gerigit') : ''}<h2 id="pb" tabindex="-1">${esc(c.baslik)}</h2>${c.ikonlar || ''}${ikon('kapat', _('Kapat'), 'data-kapat')}</div><div class="pic">${c.ic}</div>`;
  p.classList.toggle('genis', !!c.genis); if (!p.open) p.showModal(); (p.querySelector('[data-odak]') || $('pb')).focus();
}
const geriGit = () => { yigin.pop(); goster(); if (yigin.length) govde().scrollTop = yigin.at(-1).y || 0; };
const bitir = () => { kaydet(); tazele(); geriGit(); };

const grupPenceresi = id => () => {
  const g = gr(id), o = once(), L = V.islemler.filter(x => x.g === id && x.tarih.startsWith(don())).sort((a, b) => Math.abs(b.tutar) - Math.abs(a.tutar)), s = g?.sinir && don().length < 8; if (!g && id !== '-' && id !== '+') return null;
  return { genis: true, baslik: `${id === '+' ? _('Gelir') : g ? gad(g) : _('Saymadıklarımız')}, ${donAd()}`, ikonlar: g ? ikon('kalem', _('Grubu ayarla'), `data-ayar="${esc(id)}"`) : id === '-' ? bilgi(_('Kart borcu ödemesi ve kendi hesapların arasındaki aktarımlar gibi, ne harcama ne gelir olan işlemler.'), _('Neden'), ik('soru')) : '',
    ic: `${id === '-' ? '' : `<div><div class="dev orta">${tl(id === '+' ? gelir(V, don()) : gt(id))}</div>${g && o ? `<p class="soft">${_('{0} göre {1}', neyeGore(o), farkYazi(gt(id) - gt(id, o.ay, o.gun)))}</p>` : ''}</div>`}
    ${s ? `<div>${Grafik.olcu(gt(id), g.sinir, Math.max(gt(id), g.sinir), sinirDurum(g))}<p class="soft" style="margin-top:12px">${_('{0} sınırın var, {1}.', tl(g.sinir), sinirYazi(g))}</p></div>` : ''}
    <div>${L.length ? islemListe(L, x => gunAd(x.tarih) + (x.tutar < 0 && g ? `, ${_('iade')}` : '')) : `<p class="soft">${id === '+' ? _('Bu dönemde gelir yok.') : _('Bu dönemde harcama yok.')}</p>`}${id === '-' ? '' : arti(id === '+' ? _('Gelir ekle') : _('Harcama ekle'), `data-yeniislem data-g="${esc(id)}" data-tarih="${don().length > 7 ? gun : ''}"`)}</div>` };
};
// Boşken bakılan ay, yazınca bütün aylar.
let ara = '';
const tumListe = () => {
  const q = sade(ara).trim(), L = V.islemler.filter(x => q ? sade(x.ham).includes(q) || sade(grAd(x.g)).includes(q) : ayi(x) === ay).sort((a, b) => a.tarih < b.tarih ? 1 : -1), son = 300;
  // shortcut: en yeni 300 satır çizilir; daha eskisi arama daraltılarak bulunur.
  return `<p class="soft" role="status">${q ? '' : `${ayYil(ay)}, `}${_('{0} işlem', L.length)}${L.length > son ? `. ${_('En yeni {0} tanesi görünüyor.', son)}` : ''}</p>${islemListe(L.slice(0, son), x => `${tarih(x.tarih, { day: 'numeric', month: 'long', ...(q && { year: 'numeric' }) })}, ${esc(grAd(x.g))}`)}`;
};
const tumPenceresi = () => ({ genis: true, baslik: _('Bütün işlemler'), ic: `<input type="search" id="ara" value="${esc(ara)}" aria-label="${_('Bütün aylarda ara')}" placeholder="${_('Bütün aylarda ara')}"><div id="tumu">${tumListe()}</div>` });
const islemPenceresi = id => () => { const x = isl(id); return x && { baslik: x.ham, ikonlar: x.elle ? ikon('kalem', _('Düzenle'), `data-islemduzenle="${esc(id)}"`) : '',
  ic: `<div><div class="dev orta">${x.tutar < 0 ? '+' : ''}${tam(Math.abs(x.tutar))}</div><p class="soft">${gunAd(x.tarih)}${x.elle ? `, ${_('elle eklendi')}` : ''}</p></div><b>${x.tutar < 0 ? _('Bu gelen para ne?') : _('Bu hangi gruba ait?')}</b>${secenekler('data-hedef', x, x.g)}${hepKutu(x.tutar < 0 && !!gr(x.g))}<div><button class="duz" data-hedef="-">${x.g === '-' ? _('Şu an sayılmıyor') : _('Sayma')}</button></div>` }; };
// Elle harcama ve gelir. Ekstre sonradan gelirse aynı gün ve tutardaki kayıt tek sayılır.
const tutarAlani = n => `<label>${_('Tutar')} (${birim()})<input name="tutar" type="number" inputmode="decimal" min="0.01" max="1000000000" step="0.01" required value="${n}"></label>`;
const islemFormu = (x, g = '', t = '') => () => { const gelirMi = x ? x.tutar < 0 : g === '+'; return { baslik: x ? _('Düzenle') : _('Harcama ya da gelir ekle'), ic: `<form id="islemForm" data-id="${x ? esc(x.id) : ''}">
  <fieldset class="secenek"><legend>${_('Türü')}</legend><label><input type="radio" name="tur" value="harcama" ${gelirMi ? '' : 'checked'}>${_('Harcama')}</label><label><input type="radio" name="tur" value="gelir" ${gelirMi ? 'checked' : ''}>${_('Gelir')}</label></fieldset>
  <label>${_('Adı')}<input name="ad" required maxlength="60" pattern=".*\\S.*" data-odak value="${x ? esc(x.ham) : ''}" placeholder="${_('Örneğin: maaş, pazar alışverişi')}"></label>${tutarAlani(x ? Math.abs(x.tutar) : '')}
  <label>${_('Tarih')}<input name="tarih" type="date" required min="2000-01-01" max="2099-12-31" value="${x ? x.tarih : t || bugun()}"></label>
  <label class="grupsec">${_('Grubu')}<select name="g">${V.gruplar.map(y => `<option value="${esc(y.id)}" ${y.id === (x ? x.g : g) ? 'selected' : ''}>${esc(gad(y))}</option>`).join('')}</select></label>
  <div class="sira"><button class="dug">${x ? _('Kaydet') : `<span class="gidersec">${_('Harcama ekle')}</span><span class="gelirsec">${_('Gelir ekle')}</span>`}</button>${x ? `<button type="button" class="dug cizgili" data-islemsil="${esc(x.id)}">${ik('cop')}${_('Sil')}</button>` : ''}</div></form>` }; };
const abonePenceresi = id => () => { const a = bul(id), n = V.abonelikler.filter(x => !x.karar).length; return a && { baslik: a.ad, ikonlar: ikon('kalem', _('Düzenle'), `data-duzenle="${esc(id)}"`),
  ic: `<div><span class="soft">${sirayla ? (n > 1 ? _('{0} abonelik kaldı', n) : _('Son abonelik')) : DURUM()[sinif(a)]}</span><div class="dev orta">${tl(yillik(a))}</div><span class="soft">${a.donem === 'ay' ? _('yılda. Her ay {0}, sonraki ödeme {1}', tam(a.tutar), gunYazi(a)) : _('yılda bir kez, sonraki ödeme {0}', gunYazi(a))}</span></div>${zam(a) ? `<div><span class="zam">${zam(a)}</span> <span class="soft">${_('önce {0}', tam(a.eski))}</span></div>` : ''}
    <b>${_('Bunu kullanıyor musun?')}</b><div class="karar">${[['kalsin', _('Evet, kalsın')], ['iptal', _('Hayır, iptal edeceğim')]].map(([k, y]) => `<button type="button" class="${k}" data-karar="${k}" data-id="${esc(id)}" aria-pressed="${a.karar === k}">${a.karar === k ? ik('tik') : ''}${y}</button>`).join('')}</div>${a.karar === 'iptal' ? `<button type="button" class="dug cizgili" data-bitti="${esc(id)}">${ik('tik')}${_('İptal ettim, listeden çıkar')}</button>` : ''}` }; };
const aboneFormu = a => () => ({ baslik: a ? _('Aboneliği düzenle') : _('Abonelik ekle'), ic: `<form id="ekleForm" data-id="${a ? esc(a.id) : ''}"><label>${_('Adı')}<input name="ad" required maxlength="60" pattern=".*\\S.*" data-odak value="${a ? esc(a.ad) : ''}"></label>${tutarAlani(a ? a.tutar : '')}
    <label>${_('Ne sıklıkta?')}<select name="donem"><option value="ay">${_('Her ay')}</option><option value="yıl" ${a?.donem === 'yıl' ? 'selected' : ''}>${_('Her yıl')}</option></select></label><label>${_('Sonraki ödeme')}<input name="son" type="date" required min="2000-01-01" max="2099-12-31" value="${a ? sonraki(a) : bugun()}"></label>
    <div class="sira"><button class="dug">${a ? _('Kaydet') : _('Ekle')}</button>${a ? `<button type="button" class="dug cizgili" data-sil="${esc(a.id)}">${ik('cop')}${a.kez ? _('Abonelik değil, sil') : _('Sil')}</button>` : ''}</div></form>` });
const grupFormu = g => () => ({ baslik: g ? _('Grubu ayarla') : _('Grup ekle'), ic: `<form id="grupForm" data-id="${g ? esc(g.id) : ''}"><label>${_('Adı')}<input name="ad" required maxlength="30" pattern=".*\\S.*" data-odak value="${g ? esc(gad(g)) : ''}"></label>
  <label>${_('Aylık sınır')} (${birim()})<input name="sinir" type="number" inputmode="numeric" min="0" max="1000000000" step="1" placeholder="${_('Boş bırakırsan sınır olmaz')}" value="${g?.sinir || ''}">${g ? `<small class="soft" style="font-weight:400">${_('{0} ayında {1} harcadın.', ayAd(ay), tl(gt(g.id, ay)))}</small>` : ''}</label>
  <label class="tik"><input type="checkbox" name="say" ${!g || g.say ? 'checked' : ''}>${_('Toplama kat')}</label>${g && V.gruplar.length > 1 ? `<label>${_('Başka grupla birleştir')}<select name="birlestir"><option value="">${_('Birleştirme')}</option>${V.gruplar.filter(x => x !== g).map(x => `<option value="${esc(x.id)}">${_('{0} grubuna aktar', esc(gad(x)))}</option>`).join('')}</select></label>` : ''}
  <div class="sira"><button class="dug">${_('Kaydet')}</button>${g && V.gruplar.length > 1 ? `<button type="button" class="dug cizgili" data-grupsil="${esc(g.id)}">${ik('cop')}${_('Sil')}</button>` : ''}</div>${g && V.islemler.some(x => x.g === g.id) ? `<small class="soft">${_('Silersen içindeki {0} işlemin grubunu yeniden sorarız.', V.islemler.filter(x => x.g === g.id).length)}</small>` : ''}</form>` });
// Dönem seçimi: gün ya da ay. Seçince Özet o dönemin dağılımını gösterir.
let takvimAy = '', takvimTur = 'gun';
const kisa = n => n >= 1e6 ? _('{0} mn', (n / 1e6).toLocaleString(yer(), { maximumFractionDigits: 1 })) : n >= 1000 ? _('{0} bin', (n / 1000).toLocaleString(yer(), { maximumFractionDigits: n < 1e4 ? 1 : 0 })) : Math.round(n).toLocaleString(yer());
const koyu = (c, mx) => c > 0 ? Math.round(18 + 82 * Math.sqrt(c / mx)) : 0;
const takvimPenceresi = () => {
  const gunMu = takvimTur === 'gun', M = gunler(V, takvimAy), [y, a] = takvimAy.split('-').map(Number), n = new Date(y, a, 0).getDate(), bos = (new Date(y, a - 1, 1).getDay() + 6) % 7, mx = Math.max(1, ...Object.values(M).map(d => d.cikan)), var_ = aylar(V);
  const AY = Array.from({ length: 12 }, (_x, i) => { const k = `${y}-${String(i + 1).padStart(2, '0')}`; return { k, t: Math.max(0, toplam(V, k)) }; }), amx = Math.max(1, ...AY.map(x => x.t));
  return { genis: true, baslik: _('Hangi döneme bakalım?'), ic: `<div class="sekme" role="group" aria-label="${_('Dönem türü')}"><button data-takvimtur="gun" aria-pressed="${gunMu}">${_('Gün')}</button><button data-takvimtur="ay" aria-pressed="${!gunMu}">${_('Ay')}</button>${bilgi(_('Renk koyulaştıkça harcama artar. Yeşil nokta o gün gelir olduğunu gösterir.'), _('Renkler'), ornek(['#f3f4c6', '#dff25c', '#2f8f2a']))}</div>
    <div class="aylik"><button class="ikon" data-takvimay="${gunMu ? -1 : -12}" aria-label="${gunMu ? _('Önceki ay') : _('Önceki yıl')}">${ik('geri')}</button><b aria-live="polite">${gunMu ? ayYil(takvimAy) : y}</b><button class="ikon" data-takvimay="${gunMu ? 1 : 12}" aria-label="${gunMu ? _('Sonraki ay') : _('Sonraki yıl')}">${ik('ileri')}</button></div>
    ${gunMu ? `<div class="takvim"><div class="hafta" aria-hidden="true">${Array.from({ length: 7 }, (_x, i) => `<span>${tarih(`2024-01-0${i + 1}`, { weekday: 'short' })}</span>`).join('')}</div><div class="gunler">${Array.from({ length: n }, (_x, i) => { const t = `${takvimAy}-${String(i + 1).padStart(2, '0')}`, d = M[t], c = d?.cikan > 0 ? d.cikan : 0;
      return `<button data-gun="${t}" aria-pressed="${t === gun}" ${t === bugun() ? 'class="bugun"' : ''} style="${i ? '' : `grid-column:${bos + 1};`}--k:${koyu(c, mx)}%" aria-label="${gunAd(t)}, ${d ? `${_('harcama')} ${tl(c)}${d.giren ? `, ${_('gelir')} ${tl(d.giren)}` : ''}` : _('işlem yok')}"><b>${i + 1}</b>${c ? `<small>${kisa(c)}</small>` : ''}${d?.giren ? '<i></i>' : ''}</button>`; }).join('')}</div></div>`
      : `<div class="aysec">${AY.map(({ k, t }) => `<button data-aysec="${k}" aria-pressed="${!gun && k === ay}" ${var_.includes(k) ? '' : 'disabled'} style="--k:${koyu(t, amx)}%"><b>${ayAd(k)}</b>${var_.includes(k) ? tl(t) : ''}</button>`).join('')}</div>`}` };
};
// Ayarlar seçildiği anda kaydedilir.
const ayarPenceresi = () => ({ baslik: _('Ayarlar'), ic: `<fieldset class="secenek"><legend>${_('Dil')}</legend>${[['tr', 'Türkçe'], ['en', 'English']].map(([k, y]) => `<label lang="${k}"><input type="radio" name="dil" value="${k}" data-ayarla ${V.ayar.dil === k ? 'checked' : ''}>${y}</label>`).join('')}</fieldset>
  <label>${_('Para birimi')}<select name="para" data-ayarla>${Object.entries(PARA).map(([k, y]) => `<option value="${k}" ${V.ayar.para === k ? 'selected' : ''}>${new Intl.DisplayNames(yer(), { type: 'currency' }).of(k)} (${y})</option>`).join('')}</select><small class="soft" style="font-weight:400">${_('Tutarlar çevrilmez, yalnız yazılışı değişir.')}</small></label>
  <label class="tik"><input type="checkbox" name="kurus" data-ayarla ${V.ayar.kurus ? 'checked' : ''}>${_('Kuruşları her yerde göster')}</label>
  <label class="tik"><input type="checkbox" name="bildirim" data-ayarla ${V.ayar.bildirim ? 'checked' : ''}>${_('Abonelik yenilenmeden önce haber ver')}</label>
  ${kurulum || kurulabilir || kurulu ? `<div class="ayaralt"><b>${_('Bilgisayara kurulum')}</b>${kurBolum()}</div>` : ''}
  <div class="ayaralt"><b>${_('Sürüm')} ${esc(surum)}</b><div><button type="button" class="dug cizgili" data-denetle>${ik('iade')}${_('Güncellemeleri denetle')}</button></div><div id="guncs" class="ic" role="status">${guncYazi()}</div></div>
  <div class="ayaralt"><b>${_('Verilerin')}</b><div class="sira"><button type="button" class="dug cizgili" data-ekstreler>${ik('dosya')}${_('Ekstreler')}</button><button type="button" class="dug cizgili" data-yedekler>${ik('iade')}${_('Yedekten dön')}</button><button type="button" class="dug cizgili" data-temizle>${ik('cop')}${_('Bütün verileri sil')}</button></div></div>
  <div class="ayaralt"><div class="sira"><button type="button" class="dug cizgili" data-uygkapat>${ik('guc')}${_('Uygulamayı kapat')}</button></div><small class="soft">${_('Pencereyi kapatınca uygulama arkada çalışmaya devam eder, abonelikleri böyle haber verir.')}</small></div>` });
// Tarayıcı kurulabilir dediğinde kendi penceresini saklar, Kur'a basılınca o açılır; demediyse sunucu kısayolları koyar.
let kurulum = null, kurulu = false, kurulabilir = false, surum = '', yeniSurum = null;
const kurBolum = () => kurulu ? `<p>${_('Uygulama bilgisayarına kurulu.')}</p><small class="soft">${_('Hep elinin altında dursun istersen uygulama açıkken görev çubuğundaki simgesine sağ tıklayıp sabitle.')}</small>`
  : `<small class="soft">${_('Kendi simgesiyle açılır.')}</small><div><button type="button" class="dug" data-kur>${ik('indir')}${_('Bilgisayara kur')}</button></div>`;
async function kur(b) {
  b.disabled = true; for (let i = 0; i < 15 && !kurulum; i++) await new Promise(r => setTimeout(r, 100));
  const k = kurulum; kurulum = null; $('teklif').hidden = true; if ($('pencere').open) $('pencere').close();
  if (k) return k.prompt();
  await sunucudan('/api/kur', { method: 'POST' }); kurulu = true; haber(_('Kuruldu. Masaüstünde ve Başlat menüsünde bulabilirsin.'));
}
const guncYazi = () => !yeniSurum ? '' : `<p><b>${_('Yeni sürüm: {0}', esc(yeniSurum.surum))}</b> ${esc(yeniSurum.notlar)}</p><div>${yeniSurum.kur ? `<button type="button" class="dug" data-guncelle>${ik('indir')}${_('Güncellemeyi kur')}</button>` : `<a href="${esc(yeniSurum.sayfa)}" target="_blank" rel="noopener">${_('Sürüm sayfasını aç')}</a>`}</div>`;
const guncDe = ic => { const e = $('guncs'); if (e) e.innerHTML = ic; };
async function denetle(b) {
  b.disabled = true; guncDe(`<p class="soft">${_('Bakılıyor…')}</p>`);
  try { yeniSurum = (await sunucudan('/api/guncelleme')).yeni; guncDe(guncYazi() || `<p class="uygun">${_('En son sürümü kullanıyorsun.')}</p>`); } catch (e) { guncDe(`<p class="uyari">${esc(e instanceof TypeError ? _('Uygulamaya ulaşılamadı. Kapatıp yeniden aç.') : e.message)}</p>`); }
  b.disabled = false;
}
async function guncelle() {
  const v = yeniSurum.surum, bas = Date.now(); guncDe(`<p>${_('Güncelleme kuruluyor. Uygulama birkaç saniye içinde yeni sürümle açılacak, verilerin kalır.')}</p>`);
  try { await kuyruk; await sunucudan('/api/guncelle', { method: 'POST' }); } catch (e) { return guncDe(`<p class="uyari">${esc(e instanceof TypeError ? _('Uygulamaya ulaşılamadı. Kapatıp yeniden aç.') : e.message)}</p>${guncYazi()}`); }
  const bak = async () => { try { if ((await sunucudan('/api/ben')).surum === v) return location.reload(); } catch { } if (Date.now() - bas < 90e3) setTimeout(bak, 1500); else guncDe(`<p class="uyari">${_('Güncelleme bitmedi. Klasöründeki Nereye Gitti dosyasına çift tıklayıp yeniden dene.')}</p>`); };
  setTimeout(bak, 2000);
}
// İlk özetten sonra bir kez sorulur; "Şimdi değil" denirse Ayarlar'da durur.
function teklifEt() {
  if (!(kurulum || kurulabilir) || kurulu || ekran !== 'ozet' || $('pencere').open || localStorage.getItem('kur-soruldu')) return;
  localStorage.setItem('kur-soruldu', '1');
  $('teklif').innerHTML = `<b id="teklifb">${_('Nereye Gitti\'yi bilgisayarına kurabilirsin')}</b><p>${_('Kendi simgesiyle açılır.')}</p><div class="sira"><button class="dug" data-kur>${ik('indir')}${_('Kur')}</button><button class="duz" data-teklifkapat>${_('Şimdi değil')}</button></div>`; $('teklif').hidden = false;
}
const ekstreler = () => [...V.ekstreler, ...(V.islemler.some(x => ekstredeMi(x, 'eski')) ? [{ id: 'eski', ad: '' }] : [])];
const ekstreAd = s => s.id === 'eski' ? _('Daha önce eklediklerin') : s.ad || _('Ekstre');
const ekstrePenceresi = () => { const E = ekstreler().reverse(); return { baslik: _('Ekstreler'), ic: E.length ? `<ul class="liste">${E.map(s => {
  const L = V.islemler.filter(x => ekstredeMi(x, s.id)).map(x => x.tarih).sort(), g = t => tarih(t, { day: 'numeric', month: 'short', year: 'numeric' });
  return `<li class="satir"><span class="yay"><b>${esc(ekstreAd(s))}</b><small>${_('{0} işlem', L.length)}${L.length ? `, ${g(L[0])} – ${g(L.at(-1))}` : ''}</small></span>${ikon('cop', _('{0} ekstresini sil', ekstreAd(s)), `data-ekstresil="${esc(s.id)}"`)}</li>`; }).join('')}</ul><small class="soft">${_('Silince içindeki işlemler de gider. Elle eklediklerin ve başka ekstrede de geçenler kalır.')}</small>` : `<p class="soft">${_('Henüz ekstre eklemedin.')}</p>` }; };
const temizlePenceresi = () => ({ baslik: _('Bütün veriler silinsin mi?'), ic: `<p>${_('Ekstreler, elle eklediklerin, gruplar, sınırlar, abonelikler ve yedekler silinir. Geri alınamaz.')}</p><p class="soft">${_('Dil ve para birimi gibi ayarların kalır.')}</p><div class="sira"><button type="button" class="dug tehlike" data-temizleonay>${ik('cop')}${_('Hepsini sil')}</button><button type="button" class="duz" data-gerigit>${_('Vazgeç')}</button></div>` });
async function temizle() {
  await kuyruk; const o = await sunucudan('/api/temizle', { method: 'POST' });
  V = o.veri; rev = o.rev; geri = sonuc = null; ay = gun = ara = ''; $('pencere').close(); git('ozet'); haber(_('Bütün veriler silindi.'));
}
let yedekler = [];
const yedekAd = a => tarih(a.slice(0, 10), { day: 'numeric', month: 'long', year: 'numeric' }) + (a.length > 10 ? `, ${a.slice(11, 13)}:${a.slice(13, 15)}` : '');
const yedekPenceresi = () => ({ baslik: _('Yedekten dön'), ic: yedekler.length ? `<p class="soft">${_('Her yedek, o günkü ilk değişiklikten önceki haldir. Şu anki halin de yedeklenir.')}</p><ul class="liste">${yedekler.map(y => `<li><button class="satir" data-yedek="${y.ad}"><span class="yay"><b>${yedekAd(y.ad)}</b><small>${_('{0} işlem', y.islem)}, ${_('{0} abonelik', y.abone)}</small></span></button></li>`).join('')}</ul>` : `<p class="soft">${_('Henüz yedek yok. Uygulamayı kullandığın günlerde kendiliğinden alınır.')}</p>` });
async function sunucudan(yol, o) { const r = await fetch(yol, o), j = await r.json(); if (!r.ok) throw new Error(j.hata); return j; }
const sorun = e => { uyari = e instanceof TypeError ? _('Uygulamaya ulaşılamadı. Kapatıp yeniden aç.') : e.message; $('pencere').close(); git(ekran); };
async function yedegeDon(ad) {
  await kuyruk; const { veri } = await sunucudan('/api/yedek?ad=' + ad), v = V;
  V = veri; ay = gun = ''; sonuc = null; $('pencere').close(); kaydet(true); git('ozet'); haber(_('{0} yedeğine dönüldü.', yedekAd(ad)), v);
}
async function uygKapat() {
  await kuyruk; await sunucudan('/api/kapat', { method: 'POST' }); $('pencere').close(); $('bas').innerHTML = ''; $('haber').hidden = true;
  $('ana').innerHTML = `<div class="tek"><h1 tabindex="-1">${_('Uygulama kapandı')}</h1><p class="soft">${_('Bu pencereyi kapatabilirsin. Yeniden açmak için Nereye Gitti simgesine çift tıkla.')}</p></div>`; $('ana').querySelector('h1').focus();
}

// Sorudan ya da işlem penceresinden gelen seçim; yeni açılan grup da buraya düşer.
function koy(g) {
  const acik = $('pencere').open, L = acik ? [isl(acikIslem)] : sorular()[0], hep = $('hep').checked;
  for (const x of L) grupla(V, x, g, hep, kimlik); if (acik) bitir(); else { kaydet(); git('onay'); }
}
let acikIslem = '';

$('pencere').addEventListener('close', () => { yigin = []; sirayla = false; if (odak) document.querySelector(odak)?.focus({ preventScroll: true }); odak = ''; });
// Yalnız basış da bırakış da dışarıdaysa kapanır; kutudan dışarı taşan metin seçimi kapatmaz.
let disari = false; const disMi = e => { if (e.target !== $('pencere')) return false; const k = $('pencere').getBoundingClientRect(); return e.clientX < k.left || e.clientX > k.right || e.clientY < k.top || e.clientY > k.bottom; };
$('pencere').addEventListener('pointerdown', e => { disari = disMi(e); });
$('pencere').addEventListener('click', e => { if (disari && disMi(e)) $('pencere').close(); });
$('dosya').addEventListener('change', e => { if (e.target.files.length) dosyaAl(e.target.files); e.target.value = ''; });
addEventListener('resize', () => grafikCiz(false));
addEventListener('popstate', e => {
  if ($('pencere').open || istek || !e.state) { $('pencere').close(); history.pushState({ e: ekran }, ''); } else { sonuc = null; git(e.state.e === 'okuma' ? 'ozet' : e.state.e); }
});
addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); document.body.classList.add('surukle'); } });
addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('surukle'); });
addEventListener('drop', e => { e.preventDefault(); document.body.classList.remove('surukle'); if (e.dataTransfer.files.length && !$('pencere').open) dosyaAl(e.dataTransfer.files); });

document.addEventListener('submit', e => {
  e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), id = e.target.dataset.id;
  if (e.target.id === 'yeniForm') koy((V.gruplar.find(g => sade(gad(g)) === sade(f.ad.trim())) || grupAc(V, f.ad, kimlik)).id);
  else if (e.target.id === 'grupForm') {
    const g = gr(id), y = { ad: g && f.ad.trim() === gad(g) ? g.ad : f.ad.trim(), sinir: +f.sinir || 0, say: !!f.say }, es = V.gruplar.find(x => x !== g && [x.ad, gad(x)].some(a => sade(a) === sade(y.ad)));
    if (f.birlestir) { const v = structuredClone(V); grupBirlestir(V, g.id, f.birlestir); yigin = [null]; haber(_('{0}, {1} grubuna aktarıldı.', gad(g), gad(gr(f.birlestir))), v); }
    else if (es) { const i = e.target.ad; i.setCustomValidity(_('Bu adda bir grup zaten var.')); i.reportValidity(); i.oninput = () => i.setCustomValidity(''); return; }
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
    if (ekran === 'ilk') ekran = 'ozet'; ay = ayi(y); if (gun) gun = y.tarih; sonuc = null; bitir();
  }
});
document.addEventListener('click', e => {
  const b = e.target.closest('button, .cizim path'); if (!b) return; const d = b.dataset;
  const siradaki = () => [...V.abonelikler].sort((x, y) => yillik(y) - yillik(x)).find(a => !a.karar);
  const cikar = i => V.abonelikler.splice(V.abonelikler.findIndex(a => a.id === i), 1)[0];
  if (!$('pencere').open) { const n = b.getAttributeNames().find(k => k.startsWith('data-')); odak = n ? `[${n}="${CSS.escape(b.getAttribute(n))}"]` : ''; }
  if (d.git) { if (d.git !== 'onay') sonuc = null; git(d.git); }
  else if (d.ay) { const ileri = d.ay > ay; ay = d.ay; gun = ''; sonuc = null; tazele(); canlandir($('ana'), ileri ? 'sagdan' : 'soldan'); }
  else if (d.gorunum) { V.ayar.gorunum[ekran] = d.gorunum; kaydet(); tazele(); canlandir($('cizim'), 'belir'); document.querySelector('[data-gorunum]').focus({ preventScroll: true }); }
  else if ('ayarlar' in d) pencere(ayarPenceresi);
  else if ('kapat' in d) $('pencere').close();
  else if ('gerigit' in d) geriGit();
  else if ('takvim' in d) { takvimAy = ay; takvimTur = 'gun'; pencere(takvimPenceresi); }
  else if (d.takvimay) { takvimAy = ayEkle(takvimAy + '-01', +d.takvimay).slice(0, 7); goster(); document.querySelector(`[data-takvimay="${d.takvimay}"]`).focus(); }
  else if (d.takvimtur) { takvimTur = d.takvimtur; goster(); document.querySelector(`[data-takvimtur="${d.takvimtur}"]`).focus(); }
  else if (d.gun || d.aysec) { gun = d.gun || ''; ay = d.aysec || ay; sonuc = null; $('pencere').close(); tazele(); canlandir($('ana'), 'belir'); }
  else if ('yeniislem' in d) pencere(islemFormu(null, d.g, d.tarih));
  else if (d.islem) { acikIslem = d.islem; pencere(islemPenceresi(d.islem)); }
  else if (d.islemduzenle) pencere(islemFormu(isl(d.islemduzenle)));
  else if (d.islemsil) { const v = structuredClone(V), x = isl(d.islemsil); V.islemler = V.islemler.filter(y => y !== x); haber(_('{0} silindi.', x.ham), v); yigin = [null]; bitir(); }
  else if (d.grup) pencere(grupPenceresi(d.grup));
  else if (d.cevap || d.hedef) koy(d.cevap || d.hedef);
  else if ('kalan' in d) { for (const x of V.islemler) if (x.g === '?' && x.tutar > 0) x.g = 'diger'; kaydet(); git('onay'); }
  else if ('iade' in d) { const s = b.parentElement.classList.toggle('iadesec'); b.setAttribute('aria-pressed', s); $('hep').checked = !s; b.nextElementSibling.textContent = s ? _('Hangi grubun iadesi? Yukarıdan seç, o gruptan düşülür.') : ''; }
  else if ('yenigrup' in d) { b.outerHTML = `<form id="yeniForm" class="yeniform"><input name="ad" required maxlength="30" pattern=".*\\S.*" aria-label="${_('Yeni grubun adı')}" placeholder="${_('Grubun adı')}"><button class="dug">${_('Ekle ve koy')}</button></form>`; $('yeniForm').ad.focus(); }
  else if ('geri' in d) { V = d.geri ? { ...sonuc.once, ayar: V.ayar } : geri; geri = sonuc = null; $('haber').hidden = true; kaydet(); git(ekran === 'onay' ? 'ozet' : ekran); }
  else if (d.ayar) pencere(grupFormu(gr(d.ayar)));
  else if (d.grupsil) { const v = structuredClone(V), g = gr(d.grupsil); grupSil(V, g.id); haber(_('{0} silindi.', gad(g)), v); yigin = [null]; bitir(); }
  else if ('tumu' in d) { ara = ''; pencere(tumPenceresi); }
  else if ('yedekler' in d) sunucudan('/api/yedekler').then(L => { yedekler = L; pencere(yedekPenceresi); }).catch(sorun);
  else if (d.yedek) yedegeDon(d.yedek).catch(sorun);
  else if ('kur' in d) kur(b).catch(sorun);
  else if ('denetle' in d) denetle(b);
  else if ('guncelle' in d) guncelle();
  else if ('teklifkapat' in d) $('teklif').hidden = true;
  else if ('ekstreler' in d) pencere(ekstrePenceresi);
  else if (d.ekstresil) { const v = structuredClone(V), ad = ekstreAd(ekstreler().find(s => s.id === d.ekstresil)); ekstreSil(V, d.ekstresil); gun = ''; sonuc = null; haber(_('{0} silindi.', ad), v); yigin = [null]; bitir(); }
  else if ('temizle' in d) pencere(temizlePenceresi);
  else if ('temizleonay' in d) { b.disabled = true; temizle().catch(sorun); }
  else if ('uygkapat' in d) uygKapat().catch(sorun);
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
  else if (d.bitti) { const v = structuredClone(V), a = cikar(d.bitti); V.biten.push({ ad: a.ad, anahtar: a.anahtar, yillik: yillik(a), tarih: bugun() }); haber(_('{0} listeden çıktı.', a.ad), v); yigin = [null]; bitir(); }
  // Ekstreden bulunan abonelik silinirse harcamaları yeniden sorulur ve bir daha abonelik sayılmaz.
  else if (d.sil) { const v = structuredClone(V), a = cikar(d.sil); if (a.kez) V.degil.push(a.anahtar); delete V.kurallar[a.anahtar]; for (const x of V.islemler) if (x.g === 'abone' && anahtar(x.ham) === a.anahtar) x.g = '?'; haber(_('{0} silindi.', a.ad), v); yigin = [null]; bitir(); }
});

document.addEventListener('input', e => { if (e.target.id === 'ara') { ara = e.target.value; $('tumu').innerHTML = tumListe(); } });
document.addEventListener('change', e => {
  if (!('ayarla' in e.target.dataset)) return; const { name: k, type, checked, value } = e.target;
  V.ayar[k] = type === 'checkbox' ? checked : value; kaydet(); tazele(); goster(); $('pencere').querySelector(type === 'radio' ? `[value="${value}"]` : `[name=${k}]`).focus();
});
// Grafik ipucu fareyi izler; bilgi kutusu ekranın ya da pencerenin dışına taşmaz.
addEventListener('pointermove', e => {
  const h = e.pointerType === 'mouse' && e.target.closest?.('[data-ipucu]'), k = $('ipucu'); k.hidden = !h; if (!h) return;
  k.textContent = h.dataset.ipucu; k.style.transform = `translate(${Math.min(e.clientX + 14, innerWidth - k.offsetWidth - 8)}px,${e.clientY > innerHeight - 70 ? e.clientY - k.offsetHeight - 12 : e.clientY + 18}px)`;
});
for (const olay of ['pointerover', 'focusin']) document.addEventListener(olay, e => {
  const b = e.target.closest?.('.bilgi'); if (!b) return; b.classList.remove('kapali'); const k = b.lastElementChild, s = b.closest('dialog')?.getBoundingClientRect() || { left: 0, right: document.documentElement.clientWidth };
  k.style.translate = ''; const o = k.getBoundingClientRect(); k.style.translate = `${Math.max(s.left + 14 - o.left, Math.min(0, s.right - 14 - o.right))}px`;
});
addEventListener('keydown', e => { if (e.key !== 'Escape') return; $('teklif').hidden = true; for (const b of document.querySelectorAll('.bilgi')) b.classList.add('kapali'); });

addEventListener('beforeinstallprompt', e => { e.preventDefault(); kurulum = e; });
addEventListener('appinstalled', () => { kurulum = null; kurulu = true; $('teklif').hidden = true; if (kurulabilir) sunucudan('/api/acilis', { method: 'POST' }).then(() => haber(_('Kuruldu. Simgesi hep açılsın diye bilgisayarla birlikte arka planda başlayacak.'))).catch(e => haber(e.message)); });
fetch('/api/veri').then(r => r.json()).then(o => { V = o.veri; rev = o.rev; const ilkDil = !rev && !/^tr/i.test(navigator.language); if (ilkDil) V.ayar.dil = 'en'; claudeVar = o.claude; kurulu = !!o.kurulu; kurulabilir = !!o.kurulabilir; surum = o.surum || ''; git('ozet', false); if (ilkDil) kaydet(); })
  // Açılışta sessizce bakılır; yeni sürüm varsa dişlide nokta çıkar.
  .then(() => sunucudan('/api/guncelleme').then(r => { yeniSurum = r.yeni; if (yeniSurum) document.querySelector('[data-ayarlar]')?.setAttribute('data-yeni', ''); }).catch(() => { }))
  .catch(() => { uyari = _('Uygulamaya ulaşılamadı. Kapatıp yeniden aç.'); git('ilk', false); });
