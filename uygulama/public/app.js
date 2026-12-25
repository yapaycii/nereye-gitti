'use strict';
const { yillik, topla, zamYuzde, sonraki, gunFarki, bugun, bol, birlestir, bosVeri, anahtar } = Hesap;
const $ = i => document.getElementById(i);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tl = n => Math.round(n).toLocaleString('tr-TR') + ' TL';
const tam = n => n.toLocaleString('tr-TR', Number.isInteger(n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';
const sinif = a => a.karar || 'bekle', DURUM = { bekle: 'Karar bekliyor', kalsin: 'Kalsın', iptal: 'İptal edeceğim' };
const zam = a => zamYuzde(a) ? `%${zamYuzde(a)} zam` : '';
const gunu = a => gunFarki(bugun(), sonraki(a)), gunYazi = a => { const n = gunu(a); return n === 0 ? 'bugün' : n === 1 ? 'yarın' : `${n} gün sonra`; };
const EKSTRE = [['Market', '412,50'], ['Dizi platformu', '230,00', 1], ['Akaryakıt', '1.150,00'], ['Müzik uygulaması', '100,00', 1], ['Eczane', '186,00'], ['Spor salonu', '1.500,00', 1], ['Kafe', '145,00'], ['Oyun aboneliği', '250,00', 1], ['Kitapçı', '320,00']];

let V = bosVeri(), rev = 0, claudeVar = false, ekran = 'ilk', sirayla = false, dosyalar = [], uyari = '', bilgi = '', istek = null, kuyruk = Promise.resolve();
const bul = id => V.abonelikler.find(a => a.id === id);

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
  e.innerHTML = bol(V.abonelikler, W, Y).map(b => {
    const a = b.a, z = zam(a), dar = b.w < 100 || b.h < 72, ic = b.w - (dar ? 19 : 36), sig = (t, n) => ic / (t.length * n), f = Math.min(60, Math.sqrt(b.w * b.h) / 6.2, sig(tl(yillik(a)), .54));
    const uzun = a.ad.split(' ').reduce((q, k) => k.length > q.length ? k : q, '');
    return `<li><button class="blok ${sinif(a)}${dar ? ' dar' : ''}" data-ac="${esc(a.id)}" title="${esc(a.ad)}, yılda ${tl(yillik(a))}" aria-label="${esc(a.ad)}, yılda ${tl(yillik(a))}, ${DURUM[sinif(a)]}${z ? ', ' + z : ''}" style="left:${b.x / W * 100}%;top:${b.y / Y * 100}%;width:${b.w / W * 100}%;height:${b.h / Y * 100}%"><span>${b.h > 26 && b.w > 40 ? `<span><span class="ad" style="font-size:${Math.max(11, Math.min(22, Math.max(15, f * .55), sig(uzun, .6)))}px">${esc(a.ad)}</span>${z && b.w > 110 && b.h > 110 ? `<span class="zam" style="margin-top:6px">${z}</span>` : ''}</span>` : ''}${b.h > 64 && f >= 13 ? `<span class="tut" style="font-size:${f}px">${tl(yillik(a))}</span>` : ''}</span></button></li>`;
  }).join('');
}

const pdfVar = () => dosyalar.some(d => /\.pdf$/i.test(d.name));
const CIZ = {
  ilk: () => `<div class="giris"><div class="soz"><h1 tabindex="-1">Her ay nereye para gidiyor?</h1><p class="soft">Son 3 ayın ekstresini ver. Tekrar eden ödemeleri bulup işaretleyelim.</p>
    <div class="sira"><button class="dug" data-sec>Ekstre seç</button><button class="duz" data-ekle>Elle ekle</button></div><small class="soft">${claudeVar ? 'PDF ya da CSV.' : 'Claude Code bulunamadı, bu yüzden yalnız CSV okunur.'} Dosyaları sayfanın herhangi bir yerine de bırakabilirsin.</small></div>
    <ul class="ekstre" aria-hidden="true">${EKSTRE.map(([a, t, f], i) => `<li ${f ? `class="f" style="--n:${i / 2 | 0}"` : ''}><span>${a}</span><span>${t}</span></li>`).join('')}</ul></div>`,
  izin: () => {
    const p = pdfVar(), c = dosyalar.some(d => !/\.pdf$/i.test(d.name));
    const liste = `<div class="odeme"><ul class="dosyalar">${dosyalar.map(d => `<li><b>${esc(d.name)}</b><span class="soft">${Math.max(1, Math.round(d.size / 1024)).toLocaleString('tr-TR')} KB</span></li>`).join('')}</ul>`;
    if (!claudeVar) return `<div class="tek"><h1 tabindex="-1">${p ? 'PDF için Claude gerekiyor' : 'Ekstreye bakalım mı?'}</h1>${liste}<p>${p ? 'Bu bilgisayarda Claude Code bulunamadı. Bankandan ekstreyi CSV olarak indirebilir ya da aboneliklerini elle ekleyebilirsin.' : 'Dosya bu bilgisayardan çıkmaz. Tekrar eden ödemeleri bulup sana tek tek soracağız.'}</p></div>
      <div class="sira">${p ? '<button class="dug" data-sec>Başka dosya seç</button>' : '<button class="dug" data-oku="0">Tekrar edenleri bul</button>'}<button class="duz" data-ekle>Elle ekle</button></div></div>`;
    return `<div class="tek"><h1 tabindex="-1">${dosyalar.length > 1 ? 'Ekstrelerini' : 'Ekstreni'} Claude okusun mu?</h1>${liste}
      <p>${p ? 'PDF olduğu gibi, içindeki bütün işlemlerle kendi Claude hesabına gönderilir.' : ''} ${c ? 'CSV\'den yalnız tarih, açıklama ve tutar gönderilir; kart numarası ve IBAN silinir.' : ''} Sonuçlar bu bilgisayarda saklanır.</p></div>
      <div class="sira"><button class="dug" data-oku="1">Gönder ve bul</button>${p ? '<button class="duz" data-ekle>Göndermeden elle ekle</button>' : '<button class="duz" data-oku="0">Göndermeden bul</button>'}</div></div>`;
  },
  okuma: () => `<div class="tek"><h1 tabindex="-1">Ekstren okunuyor</h1><div class="bekleme" role="progressbar" aria-label="Okunuyor"><i></i></div><p class="soft">Genellikle bir dakikadan kısa sürer.</p><div><button class="duz" data-vazgec>Vazgeç</button></div></div>`,
  onay: () => { const a = V.sorulacak[0], n = V.sorulacak.length; return `<div class="tek"><h1 tabindex="-1">Bunu tanıyor musun?</h1><p class="soft">${bilgi ? bilgi + ' ' : ''}${n > 1 ? n + ' ödemeden' : 'Bir ödemeden'} emin olamadık.</p>
    <form id="soruForm" style="display:grid;gap:22px"><div class="odeme"><div><mark>${esc(a.ham)}</mark></div><div><div class="dev" style="font-size:64px">${tam(a.tutar)}</div><span class="soft">${a.kez > 1 ? `Ekstrede ${a.kez} kez var` : 'Ekstrede bir kez var'}, ${a.donem === 'ay' ? 'her ay' : 'yılda bir'} çekiliyor gibi</span></div><label>Adı ne olsun?<input name="ad" maxlength="60" value="${a.ad === a.ham ? '' : esc(a.ad)}" placeholder="Örneğin: Kargo üyeliği"></label></div>
    <div class="sira"><button class="dug">Abonelik, ekle</button><button type="button" class="duz" data-degil>Abonelik değil</button></div></form></div>`; },
  ozet: () => {
    const A = V.abonelikler, ip = A.filter(a => a.karar === 'iptal'), bek = A.filter(a => !a.karar), Z = A.filter(zam);
    return `<div class="ust"><div><h1 tabindex="-1">Aboneliklere yılda giden</h1><div class="dev">${tl(topla(A))}</div></div>
    <div class="yan">${ip.length ? `<p class="kazanc">İptal edince yılda ${tl(topla(ip))} sende kalır</p>` : ''}${V.biten.length ? `<p class="soft">Şimdiye kadar iptal ettiklerin yılda ${tl(V.biten.reduce((t, x) => t + x.yillik, 0))} ediyordu.</p>` : ''}${bek.length ? `${ip.length ? '' : `<p class="soft">${bek.length} abonelik için henüz karar vermedin.</p>`}<button class="dug" data-sirayla>Sırayla karar ver</button>` : '<p>Hepsi için karar verdin.</p>'}</div></div>
    <ul class="harita" id="harita" aria-label="Aboneliklerin yıllık payı"></ul>
    <ul class="anahtar">${Object.entries(DURUM).map(([k, v]) => `<li class="${k}"><i></i>${v} <span class="soft">${tl(topla(A.filter(a => sinif(a) === k)))}</span></li>`).join('')}</ul>
    <div class="iki"><section><h2>Yaklaşan ödemeler</h2><ul class="liste">${[...A].sort((a, b) => gunu(a) - gunu(b)).slice(0, 3).map(a => `<li><button class="satir" data-ac="${esc(a.id)}">${gunu(a) ? `<span class="gun">${gunu(a)}<small>gün</small></span>` : '<span class="gun yazi">bugün</span>'}<b class="yay">${esc(a.ad)}</b><span class="tut">${tam(a.tutar)}</span></button></li>`).join('')}</ul></section>
    <section><h2>Zam gelenler</h2>${Z.length ? `<ul class="liste">${Z.map(a => `<li><button class="satir" data-ac="${esc(a.id)}"><span class="yay"><b>${esc(a.ad)}</b><small>önce ${tam(a.eski)}, şimdi ${tam(a.tutar)}</small></span><span class="zam">${zam(a)}</span></button></li>`).join('')}</ul>` : '<p class="soft" style="padding-top:14px">Ekstrelerinde zam görünmüyor.</p>'}</section></div>`;
  },
  liste: () => { const L = [...V.abonelikler].sort((a, b) => yillik(b) - yillik(a)), mx = yillik(L[0]); return `<div class="sira" style="justify-content:space-between"><h1 tabindex="-1" style="font-size:clamp(34px,4.4vw,48px);font-weight:700">Abonelikler</h1><button class="duz" data-ekle>Elle ekle</button></div>
    <ul class="liste tablo">${L.map(a => `<li class="satir ${sinif(a)}"><span class="yay"><button class="adi" data-ac="${esc(a.id)}">${esc(a.ad)}</button><small>${gunYazi(a)}${a.donem === 'ay' ? `, yılda ${tl(yillik(a))}` : ''}</small></span><span class="cubuk" aria-hidden="true"><i style="width:${yillik(a) / mx * 100}%"></i></span><span class="tut">${tam(a.tutar)}<small>${a.donem === 'ay' ? 'her ay' : 'her yıl'}</small></span>
    <span class="secim" role="group" aria-label="${esc(a.ad)} için karar">${['kalsin', 'iptal'].map(k => `<button class="${k}" data-karar="${k}" data-id="${esc(a.id)}" aria-pressed="${a.karar === k}">${k === 'iptal' ? 'İptal' : 'Kalsın'}</button>`).join('')}</span></li>`).join('')}</ul>`; }
};

function git(e, odak = true) {
  if (e === 'onay' && !V.sorulacak.length) e = 'ozet';
  if ((e === 'ozet' || e === 'liste') && !V.abonelikler.length) e = V.sorulacak.length ? 'onay' : 'ilk';
  if (e === 'izin' && !dosyalar.length) e = 'ilk';
  ekran = e;
  $('bas').innerHTML = '<b>Abonelik Avcısı</b>' + (V.abonelikler.length ? [['ozet', 'Özet'], ['liste', 'Abonelikler']].map(([k, v]) => `<button data-git="${k}" ${k === e ? 'aria-current="page"' : ''}>${v}</button>`).join('') : '')
    + (V.sorulacak.length && e !== 'onay' ? `<button data-git="onay">Sorulacak (${V.sorulacak.length})</button>` : '') + (['ilk', 'okuma'].includes(e) ? '' : '<button class="dug" data-git="ilk">Ekstre ekle</button>');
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
    const s = birlestir(V, o.bulunan, () => crypto.randomUUID()), once = V.abonelikler.length; V = s.veri; dosyalar = []; istek = null;
    const n = V.abonelikler.length - once; bilgi = n ? `${n} abonelik eklendi.` : '';
    if (!s.yeni && !s.guncel) uyari = o.bulunan.length ? 'Bu ekstrede yeni bir şey yok, listen güncel.' : 'Tekrar eden ödeme bulamadık. Birkaç ayın ekstresini birlikte ver ya da elle ekle.';
    await kaydet(); git('onay');
  } catch (e) {
    istek = null; if (e.name !== 'AbortError') uyari = e instanceof TypeError ? 'Uygulamaya ulaşılamadı. Kapatıp yeniden aç.' : e.message; git('izin');
  }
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
  if (e.target.id === 'soruForm') {
    e.preventDefault(); const a = V.sorulacak.shift(); a.ad = f.ad.trim() || a.ad; V.abonelikler.push(a); bilgi = ''; kaydet(); git('onay');
  } else if (e.target.id === 'ekleForm') {
    e.preventDefault(); const a = bul(e.target.dataset.id), y = { ad: f.ad.trim(), tutar: +f.tutar, donem: f.donem, son: f.son };
    if (a) { if (y.son === sonraki(a)) y.son = a.son; if (y.tutar !== a.tutar || y.donem !== a.donem) y.eski = 0; Object.assign(a, y); }
    else V.abonelikler.push({ id: crypto.randomUUID(), anahtar: anahtar(y.ad), ham: y.ad, eski: 0, karar: '', kez: 0, ...y });
    $('pencere').close(); kaydet(); git(a ? ekran : 'liste');
  }
});
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  const siradaki = () => [...V.abonelikler].sort((x, y) => yillik(y) - yillik(x)).find(a => !a.karar);
  const cikar = id => { const i = V.abonelikler.findIndex(a => a.id === id); return V.abonelikler.splice(i, 1)[0]; };
  if (d.git) git(d.git);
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
  else if (d.sil) { const a = cikar(d.sil); V.degil.push(a.anahtar); $('pencere').close(); kaydet(); git(ekran); }
  else if ('degil' in d) { V.degil.push(V.sorulacak.shift().anahtar); bilgi = ''; kaydet(); git('onay'); }
});

fetch('/api/veri').then(r => r.json()).then(o => { V = o.veri; rev = o.rev; claudeVar = o.claude; git(V.sorulacak.length ? 'onay' : 'ozet', false); })
  .catch(() => { uyari = 'Uygulamaya ulaşılamadı. Kapatıp yeniden aç.'; git('ilk', false); });
