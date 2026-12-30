/* Gaz Takip Programı - yeni yapının sayfaları (v76): Ana sayfa, Ödemeler, Gaz alışları, Gaz satışları, Rapor, Fiyatlar
   Sade kutular; ayrıntı kutuya tıklayınca pencerede, istenirse bir kutu daha açılır.
   v77 (kullanıcı istedi): toplam kutularının içinde iki grup yazar (grup seçiliyse şirketleri), ayrı "Gruplar ve şirketler" bölümü kalktı;
   ana sayfada üç toplam + Hızlı bilgi (yalnız birim fiyat ve TÜFE) + tablo var, Kapanış Rapor'da; 000 ile tam rakam; tablo seçilen süreyi
   (A, Y, 3Y, 5Y, Tüm) gösterir, yılın ayları yılın başlığından kapanır. Ayarlar js/views/yeni-ayar.js'te, iskelet js/kabuk.js'te. */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u, h = GT.h, app = GT.app, Y = GT.yv, K = GT.kabuk, D = K.d, I = GT.simge, esc = u.esc;
  const N = (GT.yeni = {});
  const kay = Y.kay, yil = Y.yil, ayAd = u.ayAd;

  // ---------------- biçim ----------------
  const T0 = (n) => (n === null || n === undefined ? '–' : u.fmt(n, 0)), yz = (n, d = 1) => '%' + u.fmt(n, d);
  /** Büyük rakam: noktalı TL düğmesinde seçilen ölçekle; brm birimini buna göre yazar */
  const mn = (n) => (n === null || n === undefined ? '–' : K.olcekli(n)), brm = K.olcekBirim;
  const bs = (v, k = brm('Sm3')) => `${v}<span class="y-b s">${k}</span>`, bt = (v, k = brm('TL')) => `${v}<span class="y-b t">${k}</span>`;
  /** Seçilen KDV'ye göre: alış ve ödeme tutarları (satış hep KDV hariçtir) */
  const kdvK = (tur) => (tur !== 'satis' && D.kdv === 'h' ? 1 / (1 + h.kdv()) : 1);
  const kdvAd = () => (D.kdv === 'h' ? 'KDV hariç' : 'KDV dahil');
  const carp = (v, k) => (k === 1 || v.t === null ? v : { s: v.s, t: v.t * k });
  const tpl = (tur, sec, aylar) => carp(Y.tpl(tur, sec, aylar), kdvK(tur));
  const yilTop = (tur, sec, y) => carp(Y.yilTop(tur, sec, y), kdvK(tur));
  const birim = () => (app.sayfa === 'odeme' ? 't' : D.birim), alan = () => (birim() === 't' ? 't' : 's');
  const yaz = (v, b = birim()) => (b === 's' ? [bs(mn(v.s))] : b === 't' ? [bt(mn(v.t))] : [bs(mn(v.s)), v.t === null ? (v.s === null ? '' : '<i>tutar raporda yok</i>') : bt(mn(v.t))]);
  const deg = (y, e) => { if (!e || y === null) return ''; const f = (y / e - 1) * 100; return `${f >= 0 ? '▲' : '▼'} ${yz(Math.abs(f))}`; };
  /** Geçen yılın aynı aylarıyla karşılaştırma; birden çok yıl seçiliyken yapılmaz (yıllar birbirine girer) */
  const gecenYil = (tur, sec, aylar, al) => (aylar.length > 12 ? null : Y.gecenYil(tur, sec, aylar, al));
  const gecen = (tur, sec, aylar, al) => { const g = gecenYil(tur, sec, aylar, al); return g ? deg(g[0], g[1]) : ''; };
  const satisYok = () => !GT.satis.var();
  const SATIS_YOK = () => (K.satisDurum === 'bekle' ? 'Satış raporları yükleniyor' : 'Satış rakamları yalnız masaüstü programda');

  /** Rakamı olan aylar: "11 ay · Oca 26 – Kas 26" */
  const kapsam = (tur, l) => { const v = l.filter((a) => Y.aylar(tur === 'satis' ? 'satis' : 'alis').includes(a)); return !v.length ? 'veri yok' : v.length === 1 ? ayAd(v[0]) : `${v.length} ay · ${u.ayKisa(v[0])} – ${u.ayKisa(v[v.length - 1])}`; };
  function kiyas(tur, sec, al = alan()) { // tek karşılaştırma satırı
    const l = K.donAylar();
    if (K.don() === 'ay' && tur !== 'satis') { const e = kay(K.ay(), -1), x = tpl(tur, sec, e)[al]; return x ? `${K.ayE(e)} göre <b>${deg(tpl(tur, sec, l)[al], x)}</b>` : 'önceki ay verisi yok'; }
    const x = gecen(tur, sec, l, al); return x ? `Geçen yıla göre <b>${x}</b>` : K.don() === 'ay' ? 'geçen yıl verisi yok' : kapsam(tur, l);
  }

  // ---------------- kutular ----------------
  /** { r: bölüm rengi, ik, kod, ad, d: [satır1, satır2], alt, oran, kucuk, git: pencere | sayfa, hedef, gir | eski } */
  N.kutu = function (k) {
    const t = k.git ? `data-ygit="${esc(k.git)}"` : k.sayfa ? `data-ysayfa="${k.sayfa}"${k.hedef ? ` data-yhedef="${esc(JSON.stringify(k.hedef))}"` : ''}${k.gir ? ' data-ygir' : ''}` : k.eski ? `data-yeski="${k.eski}"` : '', et = t ? 'button type="button"' : 'div';
    return `<${et} class="y-kutu${k.kucuk ? ' kucuk' : ''}"${k.r ? ` data-yr="${k.r}"` : ''} ${t}><span class="bas">${k.ik ? `<span class="y-ikon">${I(k.ik)}</span>` : ''}${k.kod ? `<span class="kod">${k.kod}</span>` : ''}<em>${k.ad}</em>${t ? I('sag', 'ok') : ''}</span>`
      + `<span class="d1">${k.d[0]}</span>${k.d[1] ? `<span class="d2">${k.d[1]}</span>` : ''}${k.oran !== undefined && k.oran !== null ? `<span class="oran"><i style="width:${Math.max(1.5, Math.min(100, k.oran))}%"></i></span>` : ''}${k.alt ? `<span class="alt">${k.alt}</span>` : ''}</${et.split(' ')[0]}>`;
  };
  const kutular = (N.kutular = (l, n = 4) => `<div class="y-kg k${n}">${l.map(N.kutu).join('')}</div>`);
  const bos = (N.bos = (b, m = 'Yukarıdaki seçiciden verisi olan bir ay seçin.') => `<div class="y-bos"><b>${b}</b>${m}</div>`);
  /** Başlıklı bölüm; kod verilirse başlığından kapatılır (kullanıcı istedi: "yatay giden alanları üstten kapatabilelim") */
  const bolum = (N.bolum = (ad, alt, ic, sag = '', kod = '') => {
    const id = kod && app.sayfa + ':' + kod, kp = !!id && K.bolKapali(id);
    return `<section${kp ? ' class="kapali"' : ''}><div class="y-bol"><h2>${id ? `<button type="button" class="y-bolk" data-ybol="${id}" aria-expanded="${!kp}" title="${kp ? 'Aç' : 'Kapat'}">${ad}${I('asagi', kp ? 'kap' : '')}</button>` : ad}</h2>${alt && !kp ? `<span>${alt}</span>` : ''}${sag && !kp ? `<div class="y-sag">${sag}</div>` : ''}</div>${kp ? '' : ic}</section>`;
  });
  /** Sayfanın ilk kutuları: dönem ve şirket zaten seçicide yazdığı için başlığı yalnız baskıda görünür */
  const ustBol = (ic) => `<section class="y-ustbol"><div class="y-bol y-yaz"><h2>${K.donAd()}</h2><span>${esc(Y.secAd(D.sec))}</span></div>${ic}</section>`;
  const dg = (ad, oz, ik) => `<button type="button" class="y-dugme" ${oz}>${ik ? I(ik) : ''}${ad}</button>`;

  /** Toplam kutusu: üstte rakam, altında satırlar. { r, ik, ad, d: [satır1, satır2], alt, git | sayfa, det, sat: [{ ad, kod, alt, v: [1, 2], git }] } */
  const oz = (k) => (k.git ? `data-ygit="${esc(k.git)}"` : k.sayfa ? `data-ysayfa="${k.sayfa}"` : '');
  function topKutu(k) {
    const sik = k.sat.length > 4, st = (x) => { const e = x.git ? 'button' : 'div'; return `<${e}${x.git ? ` type="button" ${oz(x)}` : ''}><span class="sad">${x.kod ? `<span class="kod">${x.kod}</span>` : ''}<b>${x.ad}</b>${x.alt && !sik ? `<small>${x.alt}</small>` : ''}</span><span class="sde"><b>${x.v[0]}</b>${x.v[1] ? `<small>${x.v[1]}</small>` : ''}</span></${e}>`; };
    return `<div class="y-kutu y-top"${k.r ? ` data-yr="${k.r}"` : ''}><button type="button" class="yt-ust" ${oz(k)}><span class="bas"><span class="y-ikon">${I(k.ik)}</span><em>${k.ad}</em>${k.det ? `<span class="det">${k.det}</span>` : ''}${I('sag', 'ok')}</span>${k.d ? `<span class="d1">${k.d[0]}</span>${k.d[1] ? `<span class="d2">${k.d[1]}</span>` : ''}` : ''}${k.alt ? `<span class="alt">${k.alt}</span>` : ''}</button>${k.sat.length ? `<div class="ic${sik ? ' sik' : ''}">${k.sat.map(st).join('')}</div>` : ''}</div>`;
  }
  const topKutular = (l) => `<div class="y-kg k${Math.min(4, l.length)} y-tops">${l.map(topKutu).join('')}</div>`;
  /** Toplamın içi: bütün şirketlerde iki grup, grup seçiliyse şirketleri. say(seçim) → rakam, yazi(seçim) → [satır1, satır2], pen: açılacak pencerenin türü */
  function icSat(say, yazi, pen, yok = 'bu dönemde yok') {
    const sec = D.sec; if (!Y.grupMu(sec)) return [];
    const T = say(sec), l = sec === 'tum' ? Y.gruplar().map((g) => ({ ad: g.ad, s: g.id, git: `grup:${pen}|${g.id}` })) : Y.kodlar(sec).map((S) => ({ ad: S.ad, kod: S.k, s: S.k, git: 'sirket:' + S.k }));
    return l.map((x) => { const n = say(x.s); return { ad: esc(x.ad), kod: x.kod, git: x.git, v: n ? yazi(x.s) : ['–'], alt: n ? `payı ${yz(T ? (n / T) * 100 : 0)}` : yok }; });
  }
  /** tur: rakam türü; b: 's' | 't' | 'iki' */
  const icTur = (tur, b, pen = tur) => { const l = K.donAylar(), al = b === 't' ? 't' : 's'; return icSat((s) => tpl(tur, s, l)[al], (s) => yaz(tpl(tur, s, l), b).map((x) => (x.startsWith('<i>') ? 'tutar raporda yok' : x)), pen); };

  const taksit = (ay) => Y.taksit(ay), tkGun = (t) => K.gunE(t.gun);
  /** "18'inde 4.361 · 25'inde 1.869 · LNG / CNG 280" */
  const odeAlt = (sec, l) => { const tk = taksit(l[l.length - 1]).map((t, i) => `${tkGun(t)} <b>${mn(tpl('tk' + i, sec, l).t)}</b>`), g = tpl('lng', sec, l).t; return tk.join(' · ') + (g ? ` · LNG / CNG <b>${mn(g)}</b>` : ''); };

  /** Fiyatlar sayfasının kutuları (ana sayfada yalnız Hızlı bilgi var) */
  function fiyatKutulari() {
    const a = K.ay(), pm = kay(a, -1), l = [];
    for (const x of Y.anaFiyat()) {
      const f = Y.fiyat(a, x.kat), o = Y.fiyat(pm, x.kat); if (!f) continue;
      l.push({ r: 'fiyat', ik: 'etiket', ad: x.ad, d: [bt(u.fmt(f.f, 6), 'TL/Sm3'), f.iki ? `${bt(u.fmt(f.f2, 6), '2. fiyat')}` : ''], alt: !o ? 'önceki ay yok' : Math.abs(o.f2 - f.f) < 1e-9 ? `${K.ayT(pm)} ile aynı` : `${K.ayT(pm)} <b>${u.fmt(o.f2, 6)}</b> · ${deg(f.f, o.f2)}`, git: 'amac:' + x.kat });
    }
    const k = Y.anaFiyat()[0], f = k && Y.fiyat(a, k.kat);
    if (f) l.push({ r: 'fiyat', ik: 'belge', ad: 'ÖTV', d: [bt(u.fmt(f.o, 4), 'TL/Sm3')], alt: `Konut + ÖTV <b>${u.fmt(f.f + f.o, 6)}</b>`, git: 'fiyatlar' });
    const t = Y.tufe(a), s = Y.sonTufe();
    l.push({ r: 'fiyat', ik: 'yuzde', ad: `TÜFE · ${K.ayT(a)} fiyatına`, d: [t.o === null ? '–' : `${yz(t.o * 100, 2)}<span class="y-b">${ayAd(t.ka)}</span>`], alt: t.o === null ? `${ayAd(t.ka)} TÜFE’si girilmedi` : `Hizmet fiyatı × <b>${u.fmt(1 + t.o, 4)}</b>${s && s.o !== null ? ` · son TÜFE ${ayAd(s.ay)} ${yz(s.o * 100, 2)}` : ''}`, git: 'tufe' });
    return l;
  }

  function sirketKutulari(tur, sec) {
    const l = K.donAylar(), al = alan(), T = tpl(tur, sec, l)[al], odeme = app.sayfa === 'odeme' && tur === 'alis';
    return Y.kodlar(sec).map((S) => { const v = tpl(tur, S.k, l), o = T ? ((v[al] || 0) / T) * 100 : 0; return { kucuk: 1, kod: S.k, ad: esc(S.ad), d: yaz(v), oran: o, alt: odeme ? odeAlt(S.k, l) : Y.kodlar(sec).length > 1 ? `payı <b>${yz(o)}</b>` : esc(S.il.join(' ve ')), git: 'sirket:' + S.k }; });
  }
  /** Tek şirket seçiliyken ayrıntısı; grup ve bütün şirketlerde rakamlar toplam kutularının içindedir */
  // ---------------- yıllar ve aylar ----------------
  /** Ayları açık yıllar: başta yalnız seçili yıl; birden çok yıl seçilince hepsi kapalı, yıl toplamları yan yana */
  N.acikYillar = () => (D.yil === null ? (K.cokYil() ? [] : [yil(K.ay())]) : D.yil);
  /** Tablonun yılları, en yeni başta: seçilen sürenin yılları; tek ay ve tek yılda bir önceki yıl da görünür */
  function tabloYil(tur) {
    const l = K.donAylar(), s = yil(K.ay()), i = K.cokYil() || K.don() === 'don' ? yil(l[0] || K.ay()) : String(s - 1);
    return [...new Set(Y.aylar(tur === 'satis' ? 'satis' : 'alis').map(yil))].filter((y) => y >= i && y <= s).reverse();
  }
  const tabloBos = (st) => (Y.aylar(st ? 'satis' : 'alis').length ? bos(`${K.donAd()} için ${st ? 'satış' : 'alış'} verisi yok`) : bos(st ? SATIS_YOK() : 'Alış verisi yok', st ? 'Tahakkuk raporları müşteri bilgisi içerdiği için internete konmaz.' : ''));
  function matris(tur, br = birim()) {
    if (app.telefon) return telAylar(tur, br);
    const st = tur === 'satis', ayl = Y.aylar(st ? 'satis' : 'alis'), yl = tabloYil(tur), cift = br === 'iki', ac = N.acikYillar(), sec = D.sec, secili = new Set(['ay', 'don'].includes(K.don()) ? K.donAylar() : []), kol = [];
    if (!yl.length) return tabloBos(st);
    const yAy = (y) => ayl.filter((a) => yil(a) === y);
    for (const y of yl) { const l = ac.includes(y) ? yAy(y).reverse() : []; kol.push({ y, n: l.length }); l.forEach((a) => kol.push({ a })); }
    const hc = (v) => (v.s === null ? '<span class="yok">–</span>' : cift ? `${mn(v.s)}<span class="ik2">${mn(v.t)}</span>` : br === 't' ? mn(v.t) : mn(v.s));
    const sat = (s) => kol.map((k) => (k.y ? `<td class="yt ilk">${hc(yilTop(tur, s, k.y))}</td>` : `<td${secili.has(k.a) ? ' class="sec"' : ''}>${hc(tpl(tur, s, k.a))}</td>`)).join('');
    const sir = (S) => `<tr class="s"><td class="ad"><button type="button" data-ygit="sirket:${S.k}"><span class="kod">${S.k}</span>${esc(S.ad)}</button></td>${sat(S.k)}</tr>`;
    let g = '';
    if (sec === 'tum') {
      g = `<tr class="t"><td class="ad">Tüm şirketler</td>${sat('tum')}</tr>`;
      for (const G of Y.gruplar()) { const kp = D.kapG.includes(G.id); g += `<tr class="g"><td class="ad"><button type="button" data-ykap="${esc(G.id)}" aria-expanded="${!kp}">${I('asagi', kp ? 'kap' : '')}${esc(G.ad)}</button></td>${sat(G.id)}</tr>` + (kp ? '' : Y.kodlar(G.id).map(sir).join('')); }
    } else g = (Y.grupMu(sec) ? `<tr class="t"><td class="ad">${esc(Y.secAd(sec))}</td>${sat(sec)}</tr>` : '') + Y.kodlar(sec).map(sir).join('');
    const not = st ? 'TL: Tutar + SKB, KDV hariç; Yalova ve Çorlu’nun tutarı yalnız Haziran 2024 – Şubat 2025 raporlarında var' : br === 's' ? 'Botaş + LNG / CNG' : `TL: ödenecek tutar, ${kdvAd()}, fiyat farkı içinde`, acik = yl.some((y) => ac.includes(y));
    return `<div class="y-mk"><div class="y-mat"><table class="y-m${cift ? ' cift' : ''}${kol.length < 7 ? ' dar' : ''}"><thead><tr><th class="ad"><button type="button" class="y-aykap" data-yis="ayKapat" aria-expanded="${acik}">${I('asagi', acik ? '' : 'kap')}${acik ? 'Ayları kapat' : 'Ayları aç'}</button></th>${kol.filter((k) => k.y).map((k) => `<th class="ilk ybas" data-yybas="${k.y}" colspan="${1 + k.n}"><span><button type="button" data-yyil="${k.y}" aria-expanded="${!!k.n}" title="${k.y} aylarını ${k.n ? 'kapat' : 'aç'}">${k.y}${I('asagi', k.n ? '' : 'kap')}</button></span></th>`).join('')}</tr>
      <tr><th class="ad">Şirket</th>${kol.map((k) => (k.y ? `<th class="yt ilk">${yAy(k.y).length < 12 ? yAy(k.y).length + ' ay' : 'Yıl'} toplamı</th>` : `<th${secili.has(k.a) ? ' class="sec"' : ''}><button type="button" data-yay="${k.a}">${K.ayT(k.a)}</button></th>`)).join('')}</tr></thead><tbody>${g}</tbody></table></div>
      <div class="y-not">${cift ? `Üst satır ${brm('Sm3')}, alt satır ${brm('TL')}` : 'Rakamlar ' + brm(br === 't' ? 'TL' : 'Sm3')}. ${not}.<span class="y-ekr"> Yıla basınca ayları açılır ya da kapanır, aya basınca o ay seçilir, şirkete basınca ayrıntısı açılır.</span></div></div>`;
  }
  /** Telefonda tablo yerine liste: yıllar, açık yılın altında ayları, en yeni başta */
  function telAylar(tur, br) {
    const st = tur === 'satis', ayl = Y.aylar(st ? 'satis' : 'alis'), yl = tabloYil(tur), ac = N.acikYillar(); if (!yl.length) return tabloBos(st);
    const dg1 = (v) => `<span class="deg">${br === 't' ? `<b>${mn(v.t)}</b> ${brm('TL')}` : `<b>${mn(v.s)}</b> ${brm('Sm3')}${br === 'iki' && v.t !== null ? `<small>${mn(v.t)} ${brm('TL')}</small>` : ''}`}</span>`;
    return `<div class="y-tl">${yl.map((y) => { const l = ayl.filter((a) => yil(a) === y).reverse(), on = ac.includes(y); return `<button type="button" class="kalin" data-yyil="${y}" aria-expanded="${on}">${I('asagi', on ? '' : 'kap')}<span class="gad"><b>${y}</b><small>${l.length} ay</small></span>${dg1(yilTop(tur, D.sec, y))}</button>` + (on ? l.map((a) => `<button type="button" class="${K.don() === 'ay' && a === K.ay() ? 'on' : ''}" data-yay="${a}"><span class="gad"><b>${ayAd(a)}</b></span>${dg1(tpl(tur, D.sec, a))}</button>`).join('') : ''); }).join('')}</div>`;
  }

  // ---------------- paylaşma ----------------
  /** Seçili dönemin şirket tablosu: Sm3 ve TL sütunları gruplu */
  function sirketModel(tur) {
    const l = K.donAylar(), sec = D.sec, al = tur !== 'satis', sa = tur !== 'alis' && !satisYok(), ad0 = al && sa ? 'Gaz alış ve satışları' : al ? 'Gaz alışları' : 'Gaz satışları', kol = [{ ad: 'Şirket', sol: true }];
    if (al) kol.push({ ad: 'Alış', grup: 'Gaz hacmi · ' + brm('Sm3'), grupTur: 'sm3' }); if (sa) kol.push({ ad: 'Satış', grup: 'Gaz hacmi · ' + brm('Sm3'), grupTur: 'sm3' });
    if (al) kol.push({ ad: 'Ödenecek', grup: 'Tutar · ' + brm('TL'), grupTur: 'tl' }); if (sa) kol.push({ ad: 'Tutar + SKB', grup: 'Tutar · ' + brm('TL'), grupTur: 'tl' });
    const sat = (ad, s, tip) => { const a = tpl('alis', s, l), z = tpl('satis', s, l); return { tip, h: [ad].concat(al ? [mn(a.s)] : [], sa ? [mn(z.s)] : [], al ? [mn(a.t)] : [], sa ? [mn(z.t)] : []) }; };
    const R = [];
    if (sec === 'tum') Y.gruplar().forEach((g) => { R.push(sat(g.ad, g.id, 'grup')); Y.kodlar(g.id).forEach((S) => R.push(sat(`${S.k} ${S.ad}`, S.k, 'alt'))); }); else Y.kodlar(sec).forEach((S) => R.push(sat(`${S.k} ${S.ad}`, S.k, '')));
    if (Y.grupMu(sec)) R.push(sat(Y.secAd(sec), sec, 'toplam'));
    return { ust: 'Gaz Takip', baslik: ad0, alt: `${K.donAd()} · ${Y.secAd(sec)}${al ? ' · ödenecek ' + kdvAd() : ''}${sa ? ' · satış KDV hariç' : ''}`, bolumler: [{ kolonlar: kol, satirlar: R }], dosya: `${ad0} ${K.donAd()}` };
  }
  function odemeModel() {
    const l = K.donAylar(), tk = taksit(K.ay()), kol = [{ ad: 'Şirket', sol: true }].concat(tk.map((t) => ({ ad: `${tkGun(t)} %${Math.round(t.oran * 100)}`, grup: 'Botaş · TL', grupTur: 'tl' })), [{ ad: 'Botaş toplamı', grup: 'Botaş · TL', grupTur: 'tl' }, { ad: 'LNG / CNG', grup: 'Toplam · TL', grupTur: 'tl' }, { ad: 'Ödenecek', grup: 'Toplam · TL', grupTur: 'tl' }]);
    const sat = (ad, s, tip) => { const b = tpl('botas', s, l).t || 0, g = tpl('lng', s, l).t || 0; return { tip, h: [ad].concat(tk.map((t, i) => T0(tpl('tk' + i, s, l).t)), [T0(b), T0(g), T0(b + g)]) }; }, R = [], sec = D.sec;
    if (sec === 'tum') Y.gruplar().forEach((g) => { R.push(sat(g.ad, g.id, 'grup')); Y.kodlar(g.id).forEach((S) => R.push(sat(`${S.k} ${S.ad}`, S.k, 'alt'))); }); else Y.kodlar(sec).forEach((S) => R.push(sat(`${S.k} ${S.ad}`, S.k, '')));
    if (Y.grupMu(sec)) R.push(sat(Y.secAd(sec), sec, 'toplam'));
    return { ust: 'Gaz Takip', baslik: `${K.donAd()} alışlarının ödemesi`, alt: `${Y.secAd(sec)} · ${kdvAd()}, fiyat farkı içinde`, bolumler: [{ kolonlar: kol, satirlar: R }], dosya: `Ödemeler ${K.donAd()}` };
  }
  function fiyatModel() {
    const a = K.ay(); return { ust: 'Gaz Takip', baslik: 'Botaş birim fiyatları', alt: `${ayAd(a)} · TL/Sm3, KDV hariç`, bolumler: [{ kolonlar: [{ ad: 'Kullanım amacı', sol: true }, { ad: 'Fiyat' }, { ad: 'ÖTV' }, { ad: 'Fiyat + ÖTV' }], satirlar: Y.fiyatAmac().map((x) => { const f = Y.fiyat(a, x.kat); return { tip: '', h: [x.ad].concat(f ? [u.fmt(f.f, 6), u.fmt(f.o, 6), u.fmt(f.f + f.o, 6)] : ['–', '–', '–']) }; }) }], dosya: `Botaş fiyatları ${ayAd(a)}` };
  }

  // ---------------- sayfalar ----------------
  const kdvDug = () => `<button type="button" class="y-sirsec" data-yis="kdv" title="Alış ve ödeme tutarları: KDV dahil / hariç">${kdvAd()}</button>`;
  const birimSec = () => K.seg('birim', [['s', 'Sm3'], ['t', 'TL'], ['iki', 'İkisi']], D.birim, 'Birim');
  /** Sayfa çizer: başlık satırı + bölümler; model: Paylaş düğmesi */
  function ciz(kap, sag, bolumler, model) {
    const k = K.sayfa(kap, K.baslik(sag) + bolumler.join(''));
    if (model) k.querySelector('[data-ypay]').appendChild(GT.paylas.buton(model)); return k;
  }
  const kutuT = (tur, ad, ik, git, pen) => ({ ik, ad, d: tpl(tur, D.sec, K.donAylar()).s === null ? ['–'] : yaz(tpl(tur, D.sec, K.donAylar())), alt: kiyas(tur, D.sec), git, sat: icTur(tur, birim(), pen) });
  const kutuTL = (ad, ik, v, alt, o) => Object.assign({ ik, ad, d: [bt(mn(v))], alt }, o);

  /** Hızlı bilgi (kullanıcı istedi: yalnız birim fiyat ve TÜFE; fazlası Detay'da, Fiyatlar sayfasında) */
  function hizliBilgi() {
    const a = K.ay(), pm = kay(a, -1), t = Y.tufe(a), s = Y.sonTufe(), sat = [];
    for (const x of Y.anaFiyat()) {
      const f = Y.fiyat(a, x.kat), o = Y.fiyat(pm, x.kat); if (!f) continue;
      sat.push({ ad: x.ad, alt: f.iki ? 'ay içinde değişti' : !o ? ayAd(a) : Math.abs(o.f2 - f.f) < 1e-9 ? `${K.ayT(pm)} ile aynı` : `${K.ayE(pm)} göre ${deg(f.f, o.f2)}`, v: [bt(u.fmt(f.f, 6), 'TL/Sm3'), f.iki ? 'sonra ' + u.fmt(f.f2, 6) : ''], git: 'amac:' + x.kat });
    }
    sat.push({ ad: 'TÜFE · ' + ayAd(t.ka), alt: `${K.ayT(a)} hizmet fiyatına uygulanan`, v: [t.o === null ? '–' : yz(t.o * 100, 2)], git: 'tufe' });
    if (s && s.o !== null && s.ay !== t.ka) sat.push({ ad: 'Son TÜFE · ' + ayAd(s.ay), alt: typeof s.y === 'number' ? `yıllık ${yz(s.y * 100, 2)}` : '', v: [yz(s.o * 100, 2)], git: 'tufe' });
    return { r: 'fiyat', ik: 'etiket', ad: 'Hızlı bilgi', det: 'Detay', sayfa: 'fiyat', sat };
  }
  /** Tek şirket seçiliyken ana sayfa kutusunun içi: Botaş ve LNG / CNG */
  const kalemSat = (b) => [['botas', 'Botaş', 'grup:botas|' + D.sec], ['lng', 'LNG / CNG', 'lng']].map(([tur, ad, git]) => { const l = K.donAylar(), al = b === 't' ? 't' : 's', v = tpl(tur, D.sec, l), T = tpl('alis', D.sec, l)[al]; return { ad, git, v: yaz(v, b), alt: `payı ${yz(T ? ((v[al] || 0) / T) * 100 : 0)}` }; });

  const satisKalem = (sec, l) => { const x = Y.satisAyrinti(sec, l); return !x.t ? [] : [['Gaz tutarı', x.tu], ['Sistem kullanım bedeli', x.skb]].map(([ad, n]) => ({ ad, git: 'satis', v: [bt(mn(n))], alt: `payı ${yz((n / x.t) * 100)}` })); };

  /** Ana sayfa: Toplam gaz hacmi, Toplam ödenecek, Toplam satış (içlerinde gruplar) ve Hızlı bilgi; altında tek tablo */
  function ana(kap) {
    const l = K.donAylar(), sec = D.sec, a = K.ay(), br = D.birim, A = tpl('alis', sec, l), S = tpl('satis', sec, l), dolu = A.s !== null, sat = S.s !== null, son = Y.cari(), grp = Y.grupMu(sec), ic = (b) => (!dolu ? [] : grp ? icTur('alis', b) : kalemSat(b)), kl = [];
    if (br !== 't') kl.push({ r: 'alis', ik: 'alev', ad: 'Toplam gaz hacmi', d: [dolu ? bs(mn(A.s)) : '–'], alt: dolu ? kiyas('alis', sec, 's') : 'alış verisi yok', git: 'alis', sat: ic('s') });
    if (br !== 's') kl.push({ r: 'odeme', ik: 'kart', ad: 'Toplam ödenecek', d: [dolu ? bt(mn(A.t)) : '–'], alt: dolu ? `${kiyas('alis', sec, 't')} · ${kdvAd()}` : 'alış verisi yok', git: 'odeme', sat: ic('t') });
    kl.push(Object.assign({ r: 'satislar', ik: 'cubuk', ad: 'Toplam satış', d: ['–'], alt: satisYok() ? SATIS_YOK() : 'bu dönemde satış raporu yok', sayfa: 'satislar', sat: [] }, sat ? { d: yaz(S, br), alt: kiyas('satis', sec, br === 't' ? 't' : 's') + (br === 's' ? '' : ' · KDV hariç'), git: 'satis', sat: grp ? icTur('satis', br) : br === 's' ? [] : satisKalem(sec, l) } : {}));
    if (GT.store.aylar().includes(a)) kl.push(hizliBilgi());
    const tb = br === 't' && D.mat === 'alis' ? 'odeme' : br === 's' && D.mat === 'odeme' ? 'alis' : D.mat, sg = [['alis', 'Gaz hacmi'], ['odeme', 'Ödenecek'], ['satis', 'Satış']].filter(([k]) => k !== (br === 't' ? 'alis' : br === 's' ? 'odeme' : ''));
    ciz(kap, K.sirketSec() + kdvDug() + birimSec(), [
      ustBol(dolu || sat ? topKutular(kl) : bos(K.donAd() + ' için veri yok', tpl('alis', 'tum', [son]).s === null ? 'Henüz alış verisi girilmedi. Veriler Ayarlar › Aylık veri girişi bölümünden girilir.' : `Verisi olan son ay ${ayAd(son)}.`)),
      bolum('Yıllar ve aylar', { alis: 'alınan gaz', odeme: 'ödenecek tutar', satis: 'satılan gaz ve tutarı' }[tb], tb === 'satis' ? matris('satis', br) : matris('alis', tb === 'odeme' ? 't' : 's'), K.seg('mat', sg, tb, 'Tablo'), 'tablo')], () => sirketModel('iki'));
  }

  function odeme(kap) {
    const l = K.donAylar(), sec = D.sec, a = K.ay(), tekAy = K.don() === 'ay', T = tpl('alis', sec, l).t, sag = K.sirketSec() + kdvDug(), tk = taksit(a), tur = D.mo;
    if (T === null) { ciz(kap, sag, [bolum(K.donAd(), esc(Y.secAd(sec)), bos(K.donAd() + ' için ödeme yok'))]); return; }
    const g = tpl('lng', sec, l).t || 0, fk = l.reduce((t, x) => t + Y.fark(sec, x).f, 0) * kdvK('alis'), rv = l.reduce((t, x) => { const r = Y.revize(sec, x); return { n: t.n + r.n, t: t.t + r.t }; }, { n: 0, t: 0 }), ic = l.reduce((t, x) => t + Y.icmal(sec, x), 0);
    ciz(kap, sag, [
      bolum(K.donAd() + ' alışlarının ödemesi', `${esc(Y.secAd(sec))} · ${kdvAd()}`, topKutular([kutuTL('Toplam ödenecek', 'kart', T, 'Botaş + LNG / CNG', { git: 'odeme', sat: icTur('alis', 't') })].concat(tk.map((t, i) => kutuTL(tekAy ? t.ad : 'Ayın ' + tkGun(t), 'takvim', tpl('tk' + i, sec, l).t, `Botaş <b>%${Math.round(t.oran * 100)}</b>`, { git: 'odeme', sat: icTur('tk' + i, 't', 'alis') })), [kutuTL('LNG / CNG', 'kamyon', g, `toplamın <b>${yz((g / (T || 1)) * 100)}</b> payı`, { git: 'lng', sat: icTur('lng', 't') })]))),
      bolum('Yıllar ve aylar', 'alış ayına göre ödenecek', matris(tur), K.seg('mo', [['alis', 'Toplam']].concat(tk.map((t, i) => ['tk' + i, tkGun(t)]), [['lng', 'LNG / CNG']]), tur, 'Tablo'), 'tablo'),
      bolum('Fiyat farkı, revize ve kayıt', K.donAd(), kutular([kutuTL('Fiyat farkı', 'revize', fk, 'ödenecek tutarın içinde', { git: 'fark' }), kutuTL('Revize faturaları', 'belge', rv.t, `<b>${u.fmt(rv.n, 0)}</b> kayıt · KDV hariç`, { sayfa: 'revize' }), kutuTL('Muhasebe kaydı', 'liste', ic, 'İcmal maliyeti · KDV hariç', { sayfa: 'kayit' }), { ik: 'onay', ad: 'Ödeme takibi', d: ['Ödendi işaretleri'], alt: 'şirket ve tedarikçi listesi', sayfa: 'odemeler' }]), '', 'diger')], odemeModel);
  }

  function alis(kap) {
    const l = K.donAylar(), sec = D.sec, am = Y.amaclar(sec, l), T = u.sum(am, (x) => x.s), e = am[0];
    const mt = matris(D.mt), sag = K.sirketSec() + kdvDug() + birimSec();
    if (tpl('alis', sec, l).s === null) { ciz(kap, sag, [bolum(K.donAd(), esc(Y.secAd(sec)), bos(K.donAd() + ' için alış verisi yok')), bolum('Yıllar ve aylar', '', mt)]); return; }
    ciz(kap, sag, [
      ustBol(topKutular([kutuT('alis', 'Toplam alış', 'alev', 'alis'), kutuT('botas', 'Botaş', 'alev', 'grup:botas|' + sec), kutuT('lng', 'LNG / CNG', 'kamyon', 'lng'), { ik: 'katman', ad: 'Kullanım amacı', d: [e ? yz((e.s / T) * 100) : '–'], alt: e ? `${esc(e.ad)} payı · Botaş` : 'Botaş alışı yok', git: 'kullanim', sat: am.slice(1, 1 + (sec === 'tum' ? 2 : Math.max(2, Y.kodlar(sec).length))).map((x) => ({ ad: esc(x.ad), alt: 'Botaş alışındaki payı', v: [yz((x.s / T) * 100)], git: 'kullanim' })) }])),
      bolum('Yıllar ve aylar', 'gruplar ve şirketler', mt, K.seg('mt', [['alis', 'Toplam'], ['botas', 'Botaş'], ['lng', 'LNG / CNG']], D.mt, 'Tablo'), 'tablo'),
      bolum('Ayrıntılı ekranlar', '', kutular([{ kucuk: 1, ik: 'alev', ad: 'Botaş alışları', d: ['İl il'], alt: 'kullanım amacı, dönem ve revize', sayfa: 'botas' }, { kucuk: 1, ik: 'kamyon', ad: 'LNG / CNG alışları', d: ['Lokasyonlar'], alt: 'tedarikçi ve kullanım amacı', sayfa: 'cng' }, { kucuk: 1, ik: 'katman', ad: 'Kullanım amacı tablosu', d: ['Ay ay'], alt: 'gruplar, şirketler, yıllar', eski: 'kademe' }, { kucuk: 1, ik: 'liste', ad: 'Dönem karşılaştırma', d: ['Sütun ekle'], alt: 'dönem, grup ve şirket seçerek', eski: 'donem' }]), '', 'ekran')], () => sirketModel('alis'));
  }

  function satislar(kap) {
    const l = K.donAylar(), sec = D.sec, sag = K.sirketSec() + birimSec();
    if (satisYok()) { ciz(kap, '', [bolum('Gaz satışları', '', bos(SATIS_YOK(), K.satisDurum === 'bekle' ? 'Birkaç saniye sürer.' : 'Tahakkuk raporları müşteri bilgisi içerdiği için internete konmaz; bu sayfa masaüstü programda dolu açılır.'))]); return; }
    const v = Y.satisAyrinti(sec, l); if (!v.s) { ciz(kap, sag, [bolum(K.donAd(), esc(Y.secAd(sec)), bos(K.donAd() + ' için satış raporu yok')), bolum('Yıllar ve aylar', '', matris('satis'))]); return; }
    const g = gecen('satis', sec, l, 's'), gt = gecen('satis', sec, l, 't'), kp = kapsam('satis', l), f = (k) => icSat((s) => Y.satisAyrinti(s, l)[k], (s) => { const x = Y.satisAyrinti(s, l)[k]; return [(k === 's' ? bs : bt)(mn(x))]; }, 'satis', k === 's' ? undefined : 'tutar raporda yok');
    const t = (ad, ik, k, alt) => (v[k] ? kutuTL(ad, ik, v[k], alt, { git: 'satis', sat: f(k) }) : { ik, ad, d: ['–'], alt: 'raporda tutar yok', git: 'satis', sat: [] }), br = D.birim;
    ciz(kap, sag, [
      ustBol(topKutular([br !== 't' && { ik: 'cubuk', ad: 'Satılan gaz', d: [bs(mn(v.s))], alt: g ? `Geçen yıla göre <b>${g}</b>` : K.don() === 'ay' ? 'geçen yıl verisi yok' : kp, git: 'satis', sat: f('s') }].concat(br === 's' ? [] : [t('Gaz tutarı', 'kart', 'tu', 'SKB hariç, KDV hariç'), t('Sistem kullanım bedeli', 'sinir', 'skb', v.tu ? `tutara oranı <b>${yz((v.skb / v.tu) * 100)}</b>` : ''), t('Tutar + SKB', 'liste', 't', gt ? `Geçen yıla göre <b>${gt}</b>` : 'KDV hariç')]).filter(Boolean))),
      bolum('Yıllar ve aylar', 'gruplar ve şirketler', matris('satis'), '', 'tablo'),
      bolum('Ayrıntılı ekran', '', kutular([['ozet', 'cubuk', 'Şirketler', 'şirket kodu bazında satış'], ['km', 'hedef', 'Kar merkezleri', 'kar merkezi bazında'], ['hesap', 'liste', 'Ana hesaplar', 'hesap ve hesap sınıfı'], ['tt', 'katman', 'Tarife tipleri', 'kullanım amacı ve kademe']].map(([s, ik, ad, alt]) => ({ kucuk: 1, ik, ad, d: ['Aç'], alt, sayfa: 'satis', hedef: { sekme: s } }))), '', 'ekran')], () => sirketModel('satis'));
  }

  // ---------------- Rapor ----------------
  function grafik({ ad, alt, seri, et, birim: br, vurgu }) {
    const enB = Math.max(0, ...seri.flatMap((s) => s.v.map((x) => x || 0))) / 1e6; if (!enB) return `<div class="y-gr"><h3>${ad}</h3><div class="galt">${alt}</div>${bos('Bu dönemde veri yok', '')}</div>`;
    const us = Math.pow(10, Math.floor(Math.log10(enB))), ad1 = [1, 2, 2.5, 5, 10].map((k) => (k * us) / 2).find((k) => enB / k <= 4.2), mx = Math.ceil(enB / ad1) * ad1; let cz = '';
    for (let i = ad1; i <= mx + 1e-9; i += ad1) cz += `<span class="cz" style="bottom:${(i / mx) * 100}%"><span>${u.fmt(i, ad1 % 1 ? 1 : 0)}</span></span>`;
    return `<div class="y-gr"><h3>${ad}</h3><div class="galt">${alt} · ${br}</div>${seri.length > 1 ? `<div class="y-lej">${seri.map((s) => `<span><i style="background:${s.renk}"></i>${s.ad}</span>`).join('')}</div>` : ''}
      <div class="y-gr-al">${cz}<div class="y-gr-s">${et.map((e, i) => `<div class="${seri.length === 1 ? 'tek' : ''}">${seri.map((s) => `<span class="c" style="height:${((s.v[i] || 0) / 1e6 / mx) * 100}%;background:${s.renk}"></span>`).join('')}<span class="ip"><b>${e.uzun}</b>${seri.map((s) => `<br>${seri.length > 1 ? s.ad + ' ' : ''}${mn(s.v[i])}`).join('')} ${brm(br.slice(3))}</span></div>`).join('')}</div></div>
      <div class="y-gr-e">${et.map((e) => `<span${e.k === vurgu ? ' class="on"' : ''}>${e.kisa}</span>`).join('')}</div></div>`;
  }
  function raporlar(kap) {
    const l = K.donAylar(), sec = D.sec, a = K.ay(), y = +yil(a), brl = D.birim === 'iki' ? ['s', 't'] : [D.birim], bad = { s: 'mn Sm3', t: 'mn TL' }, tekAy = K.don() === 'ay', rap = satisYok() ? 'alis' : D.rap;
    const son12 = Array.from({ length: 12 }, (_, i) => kay(a, i - 11)), kis = (x) => u.AYLAR[+x.slice(5) - 1].slice(0, 3), et12 = son12.map((x) => ({ k: x, kisa: kis(x), uzun: ayAd(x) }));
    const A = (b) => ({ ad: 'Alış', renk: 'var(--a-galis)', v: son12.map((x) => tpl('alis', sec, x)[b]) }), S = (b) => ({ ad: 'Satış', renk: 'var(--a-gsatis)', v: son12.map((x) => tpl('satis', sec, x)[b]) });
    let gl = [];
    if (rap === 'iki') gl = brl.map((b) => grafik({ ad: b === 's' ? 'Alınan ve satılan gaz' : 'Ödenecek ve satış tutarı', alt: b === 's' ? 'son 12 ay' : `son 12 ay · ödenecek ${kdvAd()}, satış KDV hariç`, birim: bad[b], et: et12, vurgu: a, seri: [A(b), S(b)] }));
    if (rap === 'alis') gl = brl.map((b) => grafik({ ad: b === 's' ? 'Alınan gaz' : 'Ödenecek tutar', alt: b === 's' ? 'son 12 ay' : 'son 12 ay · ' + kdvAd(), birim: bad[b], et: et12, vurgu: a, seri: [A(b)] }));
    if (rap === 'satis') {
      const yy = [y - 1, y].map((k) => Y.yilAylari(String(k))), yl = Y.yillar('satis').slice().reverse(), sonY = Y.aylar('satis').filter((x) => yil(x) === yl[yl.length - 1]).length;
      gl = brl.map((b) => grafik({ ad: `${y} ve ${y - 1}, ay ay`, alt: b === 's' ? 'satılan gaz' : 'Tutar + SKB', birim: bad[b], et: yy[1].map((x) => ({ k: x, kisa: kis(x), uzun: K.ayT(x) })), vurgu: a, seri: [{ ad: String(y - 1), renk: 'var(--a-geski)', v: yy[0].map((x) => tpl('satis', sec, x)[b]) }, { ad: String(y), renk: 'var(--a-gsatis)', v: yy[1].map((x) => tpl('satis', sec, x)[b]) }] }))
        .concat(brl.map((b) => grafik({ ad: 'Yıllara göre', alt: (b === 's' ? 'satılan gaz' : 'Tutar + SKB') + (sonY < 12 ? ` · ${yl[yl.length - 1]} ${sonY} ay` : ''), birim: bad[b], et: yl.map((k) => ({ k, kisa: k.slice(2), uzun: k })), vurgu: String(y), seri: [{ ad: 'Satış', renk: 'var(--a-gsatis)', v: yl.map((k) => yilTop('satis', sec, k)[b]) }] })));
    }
    const a1 = tpl('alis', sec, l), s1 = tpl('satis', sec, l), gS = gecenYil('satis', sec, l, 's'), kl = Y.kodlar(sec), enB = (t) => kl.map((x) => [x.ad, tpl(t, x.k, l).s || 0]).sort((p, r) => r[1] - p[1])[0], ea = enB('alis'), es = enB('satis'), pm = kay(a, -1), o1 = tpl('alis', sec, pm), yA = Y.yilAylari(String(y)).filter((x) => x <= a);
    const sn = [
      a1.s ? `Alış <b>${mn(a1.s)}</b> ${brm('Sm3')}${tekAy && o1.s ? `, ${K.ayE(pm)} göre <b>${deg(a1.s, o1.s)}</b>` : ''}` : 'Bu dönemde alış verisi yok',
      s1.s ? `Satış <b>${mn(s1.s)}</b> ${brm('Sm3')}${gS ? `, geçen yılın aynı dönemine göre <b>${deg(gS[0], gS[1])}</b>` : ''}` : satisYok() ? SATIS_YOK() : 'Bu dönemde satış raporu yok',
      `${yA.length > 1 ? 'Ocak – ' : ''}${ayAd(a)}: alış <b>${mn(tpl('alis', sec, yA).s)}</b>${satisYok() ? '' : `, satış <b>${mn(tpl('satis', sec, yA).s)}</b>`} ${brm('Sm3')}`,
      kl.length > 1 && a1.s ? `Alışta en büyük <b>${esc(ea[0])}</b> ${yz((ea[1] / a1.s) * 100)}${s1.s ? `, satışta <b>${esc(es[0])}</b> ${yz((es[1] / s1.s) * 100)}` : ''}` : kl.length > 1 && s1.s ? `Satışta en büyük <b>${esc(es[0])}</b> ${yz((es[1] / s1.s) * 100)}` : `${esc(Y.secAd(sec))} seçili`];
    const ps = (v, T) => (v === null || !T ? '–' : yz((v / T) * 100)), al = rap !== 'satis', sa = rap !== 'alis';
    const sat = (ad, sc, c, kod) => { const p = tpl('alis', sc, l), s = tpl('satis', sc, l), g = gecenYil('satis', sc, l, 's'), o = tekAy ? tpl('alis', sc, pm) : {}; return `<tr class="${c}"><td class="ad">${kod ? `<button type="button" data-ygit="sirket:${kod}"><span class="kod">${kod}</span>${esc(ad)}</button>` : esc(ad)}</td>${al ? `<td>${T0(p.s)}</td><td>${ps(p.s, a1.s)}</td><td>${T0(p.t)}</td>${tekAy ? `<td>${deg(p.s, o.s) || '–'}</td>` : ''}` : ''}${sa ? `<td class="ilk">${T0(s.s)}</td><td>${ps(s.s, s1.s)}</td><td>${T0(s.t)}</td><td>${g ? deg(g[0], g[1]) : '–'}</td>` : ''}</tr>`; };
    const tb = `<div class="y-mk"><div class="y-mat"><table class="y-m"><thead><tr><th class="ad"></th>${al ? `<th colspan="${tekAy ? 4 : 3}" class="ilk"><span class="y-gbas" data-yr="alis">Alış</span></th>` : ''}${sa ? '<th colspan="4" class="ilk"><span class="y-gbas" data-yr="satislar">Satış</span></th>' : ''}</tr><tr><th class="ad">Şirket</th>${al ? `<th class="ilk">Sm3</th><th>Pay</th><th>Ödenecek TL</th>${tekAy ? `<th>${K.ayE(pm)} göre</th>` : ''}` : ''}${sa ? '<th class="ilk">Sm3</th><th>Pay</th><th>Tutar + SKB TL</th><th>Geçen yıla göre</th>' : ''}</tr></thead><tbody>
      ${sat(Y.secAd(sec), sec, 't')}${sec === 'tum' ? Y.gruplar().map((g) => sat(g.ad, g.id, 'g') + Y.kodlar(g.id).map((x) => sat(x.ad, x.k, 's', x.k)).join('')).join('') : Y.grupMu(sec) ? kl.map((x) => sat(x.ad, x.k, 's', x.k)).join('') : ''}</tbody></table></div><div class="y-not">Alış fatura ayına, satış sayaç okuma dönemine göredir; aynı ayın iki rakamı bire bir eşleşmez. Satışa Taşıma dahildir.</div></div>`;
    ciz(kap, K.sirketSec() + kdvDug() + birimSec(), [
      bolum(K.donAd(), esc(Y.secAd(sec)), `<div class="y-sonuc">${sn.map((x) => `<div>${I('onay')}<span>${x}</span></div>`).join('')}</div>`, satisYok() ? '' : K.seg('rap', [['iki', 'Alış ve satış'], ['alis', 'Alış'], ['satis', 'Satış']], rap, 'Analiz')),
      kapanisBolum(sec, a),
      bolum('Grafikler', '', `<div class="y-kg k${gl.length > 1 ? 2 : 1}">${gl.join('')}</div>`, '', 'grafik'), bolum('Şirketlere göre', K.donAd(), tb, '', 'sirket'),
      bolum('Hazır raporlar', '', kutular([{ kucuk: 1, ik: 'belge', ad: 'Yönetici özeti', d: ['1 sayfa'], alt: 'A4, yazdırmaya hazır', git: 'ozet' }, { kucuk: 1, ik: 'sunum', ad: 'Rapor ve sunum', d: ['Hazırla'], alt: 'aylık rapor, sunum, kayıtlı sunumlar', sayfa: 'rapor' }, { kucuk: 1, ik: 'trend', ad: 'Trend', d: ['Ay ay'], alt: 'hacim ve tutarın gidişi', eski: 'trend' }, { kucuk: 1, ik: 'cubuk', ad: 'Fiyat ve miktar etkisi', d: ['Aç'], alt: 'değişim neden oldu', sayfa: 'analiz' }]), '', 'hazir')], () => sirketModel(rap));
  }
  /** Ay kapanışı (kullanıcı istedi: ana sayfadan Rapor'a taşındı): seçili ayın kutucukları */
  function kapanisBolum(sec, a) {
    const f = (s, ad, ik) => { const k = Y.kapanis(s, a); return k.toplam ? { kucuk: 1, ik, ad: esc(ad), d: ['%' + Math.round(k.oran * 100)], oran: k.oran * 100, alt: k.dolu === k.toplam ? 'tamam' : `<b>${k.toplam - k.dolu}</b> kutucuk kaldı`, git: 'kapanis:' + s } : null; };
    const l = [f(sec, sec === 'tum' ? 'Bütün işler' : Y.secAd(sec), 'onay')].concat(sec === 'tum' ? Y.gruplar().map((g) => f(g.id, g.ad, 'bina')) : []).filter(Boolean); if (!l.length) return '';
    return bolum('Kapanış', ayAd(a), kutular(l.concat([{ kucuk: 1, ik: 'liste', ad: 'Kapanış Takip', d: ['Aç'], alt: 'işaretleme ve takvim', sayfa: 'takip' }])), '', 'kapanis');
  }

  // ---------------- Fiyatlar ----------------
  function fiyat(kap) {
    const a = K.ay(), ayl = K.aylar('fiyat').slice(-12).reverse(), tel = app.telefon, goster = tel ? [a] : ayl, th = (x) => (x === a ? ' class="sec"' : ''), lok = Y.lokasyonlar('tum', a), ilk = Y.anaFiyat()[0];
    const hc = (v, d = 6) => (v === null || v === undefined ? '<span class="yok">–</span>' : u.fmt(v, d));
    const mk = tel ? kutular(Y.fiyatAmac().map((x) => { const f = Y.fiyat(a, x.kat); return { kucuk: 1, ad: esc(x.ad), d: [f ? u.fmt(f.f, 6) : '–'], alt: f ? `ÖTV ile <b>${u.fmt(f.f + f.o, 6)}</b>` : '', git: 'amac:' + x.kat }; }), 2)
      : `<div class="y-mk"><div class="y-mat"><table class="y-m"><thead><tr><th class="ad" style="height:38px;padding-left:16px">Kullanım amacı</th>${goster.map((x) => `<th${th(x)}><button type="button" data-yay="${x}">${u.ayKisa(x)}</button></th>`).join('')}</tr></thead><tbody>${Y.fiyatAmac().map((x) => `<tr><td class="ad"><button type="button" data-ygit="amac:${esc(x.kat)}">${esc(x.ad)}</button></td>${goster.map((m) => { const f = Y.fiyat(m, x.kat); return `<td${th(m)}>${f ? hc(f.f) + (f.iki ? `<span class="ik2">${hc(f.f2)}</span>` : '') : hc(null)}</td>`; }).join('')}</tr>`).join('')}
      <tr class="t"><td class="ad">ÖTV</td>${goster.map((m) => { const f = ilk && Y.fiyat(m, ilk.kat); return `<td${th(m)}>${hc(f && f.o, 4)}</td>`; }).join('')}</tr><tr class="g"><td class="ad"><button type="button" data-ygit="tufe">TÜFE, iki ay önceki</button></td>${goster.map((m) => { const t = Y.tufe(m); return `<td${th(m)}>${t.o === null ? hc(null) : yz(t.o * 100, 2)}</td>`; }).join('')}</tr></tbody></table></div><div class="y-not">TL/Sm3, ÖTV ve KDV hariç. TÜFE satırı o ayın hizmet fiyatına uygulanan orandır: ${K.ayT(a)} fiyatı = ${K.ayT(kay(a, -1))} hizmet fiyatı × (1 + ${K.ayT(kay(a, -2))} TÜFE).</div></div>`;
    const el = lok.filter((x) => x.v.manuel).length, ey = GT.tarife && GT.tarife.var && GT.tarife.var(), S = (sekme, o) => Object.assign({ sayfa: 'fiyatlar', hedef: { sekme } }, o);
    ciz(kap, '', [
      bolum(ayAd(a), 'Botaş ve TÜFE', kutular(fiyatKutulari())), bolum('Botaş birim fiyatları', 'kullanım amacına göre', mk, dg('Botaş fiyat listesi', 'data-ysayfa="fiyatlar" data-yhedef="{&quot;sekme&quot;:&quot;botas&quot;}"'), 'liste'),
      bolum('Hizmet fiyatı, sistem kullanım bedeli ve geçmiş', '', kutular([{ ik: 'konum', ad: 'LNG / CNG hizmet fiyatı', d: [`${lok.length}<span class="y-b">lokasyon</span>`], alt: el ? `${el} tanesi elle, diğerleri TÜFE ile` : 'TÜFE ile güncellenir', git: 'hizmet' }, S('bedel', { ik: 'sinir', ad: 'Sistem kullanım bedeli', d: ['6<span class="y-b">kademe</span>'], alt: 'şirket şirket, 2005’ten bugüne' }), S('gecmis', { ik: 'saat', ad: 'Botaş fiyat geçmişi', d: [ey ? '2005 – ' + yil(app.sonAy()) : 'Aç'], alt: 'yıl yıl bütün kullanım amaçları' }), { ik: 'yuzde', ad: 'TÜFE ve Yİ-ÜFE', d: ['1994 – ' + yil(app.sonAy())], alt: 'endeksler, karşılaştırma', sayfa: 'tufe' }, S('il', { kucuk: 1, ik: 'konum', ad: 'İl bazlı fiyatlar', d: ['Kademe sınırı'], alt: 'il il konut limitleri' }), S('skbtum', { kucuk: 1, ik: 'liste', ad: 'Bütün sistem kullanım bedelleri', d: ['Tek liste'], alt: 'Excel’e aktarmak için' })]), '', 'diger')], fiyatModel);
  }

  // ---------------- pencereler ----------------
  const tabloHtml = (t) => (app.telefon ? telTablo(t) : `<div class="y-mk"><div class="y-mat"><table class="y-t"><thead><tr>${t.kol.map((k) => `<th class="${k.s ? 's' : ''}">${k.ad}${k.b ? `<span class="y-b ${k.b === 'Sm3' ? 's' : k.b === 'TL' ? 't' : ''}">${k.b}</span>` : ''}</th>`).join('')}</tr></thead><tbody>${t.sat.map((r) => `<tr class="${r.c || ''}"${r.git ? ` data-y data-ygit="${esc(r.git)}" tabindex="0"` : ''}>${r.v.map((v, i) => `<td class="${t.kol[i].s ? 's' : ''}">${v === null || v === undefined ? '–' : v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${t.not ? `<div class="y-not">${t.not}</div>` : ''}</div>`);
  /** Telefonda tablo satırları liste olur: ad, altında iki bilgi, sağda ana rakam */
  function telTablo(t) {
    const adI = t.kol[0].ad === 'Şk' ? 1 : 0; let ai = t.kol.findIndex((k) => k.ana); if (ai < 0) ai = t.kol.length - 1;
    return `<div class="y-tl">${t.sat.map((r) => { const ara = t.kol.map((k, j) => (j <= adI || j === ai || r.v[j] === null || r.v[j] === undefined || r.v[j] === '' ? '' : `${k.ad} ${r.v[j]}${k.b ? ' ' + k.b : ''}`)).filter(Boolean).slice(0, 2).join(' · '); return `<${r.git ? `button type="button" data-ygit="${esc(r.git)}"` : 'div'} class="${r.c ? 'kalin' : ''}"><span class="gad"><b>${r.v[adI]}</b>${ara ? `<small>${ara}</small>` : ''}</span><span class="deg"><b>${r.v[ai] === null || r.v[ai] === undefined ? '–' : r.v[ai]}</b> ${t.kol[ai].b || ''}</span></${r.git ? 'button' : 'div'}>`; }).join('')}</div>${t.not ? `<div class="y-not">${t.not}</div>` : ''}`;
  }
  const duz = (v) => String(v === null || v === undefined ? '–' : v).replace(/<[^>]+>/g, '');
  const tabloModel = (ad, alt, t) => () => ({ ust: 'Gaz Takip', baslik: ad, alt, bolumler: [{ kolonlar: t.kol.map((k, i) => ({ ad: k.ad, sol: !k.s, grup: k.b && i ? k.b : undefined, grupTur: k.b === 'Sm3' ? 'sm3' : k.b === 'TL' ? 'tl' : undefined })), satirlar: t.sat.map((r) => ({ tip: { top: 'toplam', ara: 'grup' }[r.c] || '', h: r.v.map(duz) })) }], not: t.not ? duz(t.not) : undefined, dosya: `${ad} ${alt}`.replace(/[·|/]/g, ' ') });
  const altDug = (l) => { const x = l.filter(Boolean); return x.length ? `<div class="y-altdug">${x.join('')}</div>` : ''; };
  const sayfaDug = (ad, s, hd, ik) => dg(ad, `data-ysayfa="${s}"${hd ? ` data-yhedef="${esc(JSON.stringify(hd))}"` : ''}`, ik);
  const girNot = (k) => (app.salt ? '' : `<div class="y-kural" style="margin:16px 0 0">${I('kilit')}<span>Bu rakamlar <b>Ayarlar › Aylık veri girişi › ${k}</b> satırından girilir.</span></div>`);

  N.pencere = function (g) {
    const i = g.indexOf(':'), id = i < 0 ? g : g.slice(0, i), arg = i < 0 ? '' : g.slice(i + 1), l = K.donAylar(), sec = D.sec, a = K.ay(), donem = K.donAd(), alt0 = `${donem} · ${Y.secAd(sec)}`;
    const st = (ad, d, alt, o) => Object.assign({ kucuk: 1, ad, d: [].concat(d), alt }, o), ara = (ad) => `<div class="y-bol"><h2>${ad}</h2></div>`;
    /** Grup ve şirket satırları: f(ad, seçim, sınıf, kod) */
    const satirlar = (f) => [f(Y.secAd(sec), sec, 'top')].concat(sec === 'tum' ? Y.gruplar().flatMap((G) => [f(G.ad, G.id, 'ara')].concat(Y.kodlar(G.id).map((S) => f(S.ad, S.k, '', S.k)))) : Y.grupMu(sec) ? Y.kodlar(sec).map((S) => f(S.ad, S.k, '', S.k)) : []);
    if (id === 'grup') {
      const [tur, gr] = arg.split('|'), v = tpl(tur, gr, l);
      return { r: tur === 'satis' ? 'satislar' : K.bolum(), ad: Y.secAd(gr), alt: `${donem} · ${{ satis: 'gaz satışı', botas: 'Botaş alışı', lng: 'LNG / CNG alışı', alis: 'alış ve ödenecek' }[tur]}`, ic: kutular([st('Toplam', yaz(v), kiyas(tur, gr))], 1) + ara('Şirketler') + kutular(sirketKutulari(tur, gr), 3) + (tur === 'botas' ? altDug([sayfaDug('Botaş alışları ekranı', 'botas', null, 'alev')]) : '') };
    }
    if (id === 'sirket') {
      const S = Y.sirket(arg); if (!S) return null;
      const iki = (v) => yaz(v, 'iki'), b = tpl('botas', arg, l), n = tpl('lng', arg, l), ays = K.aylar('ana').filter((x) => +yil(x) >= Math.min(yil(a) - 1, yil(l[0] || a))).reverse(), secl = new Set(l);
      const t = { kol: [{ ad: 'Ay' }, { ad: 'Botaş alışı', b: 'Sm3', s: 1 }, { ad: 'LNG / CNG alışı', b: 'Sm3', s: 1 }, { ad: 'Ödenecek', b: 'TL', s: 1, ana: 1 }].concat(satisYok() ? [] : [{ ad: 'Satış', b: 'Sm3', s: 1 }, { ad: 'Tutar + SKB', b: 'TL', s: 1 }]), sat: ays.map((x) => { const p = tpl('botas', arg, x), r = tpl('lng', arg, x), z = tpl('satis', arg, x), T = tpl('alis', arg, x); return { c: secl.has(x) ? 'ara' : '', v: [ayAd(x), p.s === null ? null : T0(p.s), r.s ? T0(r.s) : null, T.t === null ? null : T0(T.t)].concat(satisYok() ? [] : [z.s === null ? null : T0(z.s), z.t === null ? null : T0(z.t)]) }; }), not: `Ödenecek ${kdvAd()}, fiyat farkı içinde; satış KDV hariç. Seçili dönem koyu zeminli.` };
      return { ad: `${S.k} ${S.ad}`, alt: donem + (S.il.length > 1 ? ' · ' + S.il.join(' ve ') : ''), model: tabloModel(`${S.k} ${S.ad}`, donem, t),
        ic: kutular([st('Alış', iki(tpl('alis', arg, l)), kiyas('alis', arg), { r: 'alis' }), st('Ödenecek', bt(mn(b.t === null ? null : b.t + (n.t || 0))), b.t ? odeAlt(arg, l) : '', { r: 'odeme' }), st('LNG / CNG', iki(n), n.s ? 'alışın ve ödemenin içinde' : 'bu şirkette yok', { r: 'alis' }), st('Satış', satisYok() ? '–' : iki(tpl('satis', arg, l)), satisYok() ? SATIS_YOK() : kiyas('satis', arg), { r: 'satislar' })])
          + altDug(S.il.map((x) => sayfaDug(`${esc(x)} Botaş alışı`, 'botas', { sekme: 'sirket', sirket: x }, 'alev')).concat(S.il.map((x) => n.s && sayfaDug(`${esc(x)} LNG / CNG`, 'cng', { sirket: x }, 'kamyon')), [!satisYok() && sayfaDug('Satış ayrıntısı', 'satis', { kod: S.k, grup: '' }, 'cubuk')])) + ara('Ay ay') + tabloHtml(t) };
    }
    if (id === 'alis') return { r: 'alis', ad: 'Gaz alışı', alt: alt0, model: () => sirketModel('alis'), ic: kutular([st('Botaş', yaz(tpl('botas', sec, l)), kiyas('botas', sec), { ik: 'alev', git: 'grup:botas|' + sec }), st('LNG / CNG', yaz(tpl('lng', sec, l)), kiyas('lng', sec), { ik: 'kamyon', git: 'lng' })], 2) + ara('Şirketler') + kutular(sirketKutulari('alis', sec), 3) + altDug([sayfaDug('Gaz alışları sayfası', 'alis')]) };
    if (id === 'odeme') {
      const tk = taksit(a), T = tpl('alis', sec, l).t, tekAy = K.don() === 'ay', t = { kol: [{ ad: 'Şk' }, { ad: 'Şirket' }].concat(tk.map((x) => ({ ad: `${tkGun(x)}, %${Math.round(x.oran * 100)}`, b: 'TL', s: 1 })), [{ ad: 'Botaş', b: 'TL', s: 1 }, { ad: 'LNG / CNG', b: 'TL', s: 1 }, { ad: 'Toplam', b: 'TL', s: 1, ana: 1 }]),
        sat: satirlar((ad, sc, c, k) => { const b = tpl('botas', sc, l).t || 0, n = tpl('lng', sc, l).t || 0; return { c, git: k ? 'sirket:' + k : '', v: [k || '', esc(ad)].concat(tk.map((x, j) => T0(tpl('tk' + j, sc, l).t)), [T0(b), T0(n), T0(b + n)]) }; }), not: `${kdvAd()}, fiyat farkı içinde.` };
      return { r: 'odeme', ad: 'Ödenecek', alt: alt0, model: odemeModel, ic: kutular([st('Toplam', bt(mn(T)), kdvAd())].concat(tk.map((x, j) => st(tekAy ? x.ad : 'Ayın ' + tkGun(x), bt(mn(tpl('tk' + j, sec, l).t)), `Botaş %${Math.round(x.oran * 100)}`)), [st('LNG / CNG', bt(mn(tpl('lng', sec, l).t)), 'tedarikçilere', { git: 'lng' })])) + altDug([sayfaDug('Ödeme işaretleri', 'odemeler', null, 'onay'), dg('Önceki aylarla karşılaştır', 'data-yeski="odeme"', 'saat')]) + ara('Gruplar ve şirketler') + tabloHtml(t) };
    }
    if (id === 'satis') {
      const v = Y.satisAyrinti(sec, l), t = { kol: [{ ad: 'Şk' }, { ad: 'Şirket' }, { ad: 'Satılan gaz', b: 'Sm3', s: 1, ana: 1 }, { ad: 'Gaz tutarı', b: 'TL', s: 1 }, { ad: 'SKB', b: 'TL', s: 1 }, { ad: 'Tutar + SKB', b: 'TL', s: 1 }], sat: satirlar((ad, sc, c, k) => { const x = Y.satisAyrinti(sc, l), z = (n) => (n ? T0(n) : null); return { c, git: k ? 'sirket:' + k : '', v: [k || '', esc(ad), z(x.s), z(x.tu), z(x.skb), z(x.t)] }; }), not: 'KDV hariç. Yalova ve Çorlu’nun tutarı yalnız Haziran 2024 – Şubat 2025 raporlarında var.' };
      return { r: 'satislar', ad: 'Gaz satışı', alt: alt0, model: tabloModel('Gaz satışı', alt0, t), ic: kutular([st('Satılan gaz', bs(mn(v.s)), kiyas('satis', sec)), st('Tutar + SKB', bt(mn(v.t || null)), 'KDV hariç')], 2) + altDug([sayfaDug('Satış ayrıntısı ekranı', 'satis', null, 'cubuk')]) + ara('Gruplar ve şirketler') + tabloHtml(t) };
    }
    if (id === 'lng') {
      const k = kdvK('lng'), t = { kol: [{ ad: 'Tedarikçi' }, { ad: 'Gaz' }, { ad: 'Alış', b: 'Sm3', s: 1 }, { ad: 'Dönem faturası', b: 'TL', s: 1 }, { ad: 'Fiyat farkı', b: 'TL', s: 1 }, { ad: 'Ödenecek', b: 'TL', s: 1, ana: 1 }], sat: Y.tedarikci(sec, l).filter((x) => x.s || x.d || x.f).map((x) => ({ v: [esc(x.ad), esc(x.gaz), T0(x.s), T0(x.d * k), T0(x.f * k), T0((x.d + x.f) * k)] })), not: kdvAd() + '.' };
      if (t.sat.length) { const v = Y.tedarikci(sec, l), z = (f) => T0(u.sum(v, f)); t.sat.push({ c: 'top', v: ['Toplam', '', z((x) => x.s), z((x) => x.d * k), z((x) => x.f * k), z((x) => (x.d + x.f) * k)] }); }
      return { r: 'alis', ad: 'LNG / CNG', alt: alt0, model: tabloModel('LNG / CNG tedarikçileri', alt0, t), ic: kutular([st('Alış', yaz(tpl('lng', sec, l), 'iki'), kiyas('lng', sec))], 1) + altDug([sayfaDug('LNG / CNG alışları ekranı', 'cng', null, 'kamyon'), dg('Tedarikçi, il ve lokasyon ağacı', 'data-yeski="tedarikci"', 'liste')]) + ara('Tedarikçiler') + tabloHtml(t) + ara('Şirketler') + kutular(sirketKutulari('lng', sec).filter((x) => tpl('lng', x.kod, l).s || tpl('lng', x.kod, l).t), 3) };
    }
    if (id === 'kullanim') {
      const am = Y.amaclar(sec, l), T = u.sum(am, (x) => x.s), t = { kol: [{ ad: 'Kullanım amacı' }, { ad: 'Tip' }, { ad: 'Alış', b: 'Sm3', s: 1, ana: 1 }, { ad: 'Pay', s: 1 }, { ad: 'Matrah', b: 'TL', s: 1 }], sat: am.map((x) => ({ v: [esc(x.ad), esc(x.tip), T0(x.s), yz((x.s / T) * 100), T0(x.t)] })).concat([{ c: 'top', v: ['Toplam', '', T0(T), '%100', T0(u.sum(am, (x) => x.t))] }]), not: 'Botaş dönem faturaları, KDV hariç. Taşıma ve LNG / CNG içinde yok.' };
      return { r: 'alis', ad: 'Kullanım amacına göre', alt: alt0 + ' · Botaş', model: tabloModel('Kullanım amacına göre Botaş alışı', alt0, t), ic: kutular(am.slice(0, 6).map((x) => st(esc(x.ad), bs(mn(x.s)), `payı <b>${yz((x.s / T) * 100)}</b>`, { oran: (x.s / T) * 100 })), 3) + altDug([dg('Ay ay, grup ve şirket seçerek', 'data-yeski="kademe"', 'katman')]) + ara('Tablo') + tabloHtml(t) };
    }
    if (id === 'fiyatlar') return { r: 'fiyat', sade: 1, ad: 'Botaş birim fiyatları', alt: `${ayAd(a)} · TL/Sm3`, model: fiyatModel, ic: kutular(Y.fiyatAmac().map((x) => { const f = Y.fiyat(a, x.kat); return st(esc(x.ad), f ? u.fmt(f.f, 6) : '–', f ? `ÖTV ile <b>${u.fmt(f.f + f.o, 6)}</b>` : '', { git: 'amac:' + x.kat }); })) + girNot('Botaş birim fiyatları') };
    if (id === 'amac') {
      const f = Y.fiyat(a, arg), x = u.amac(arg), t = { kol: [{ ad: 'Ay' }, { ad: 'Fiyat', b: 'TL', s: 1, ana: 1 }, { ad: 'ÖTV', b: 'TL', s: 1 }, { ad: 'Fiyat + ÖTV', b: 'TL', s: 1 }], sat: K.aylar('fiyat').slice().reverse().map((m) => { const z = Y.fiyat(m, arg), w = (n, o) => u.fmt(n, 6) + (z.iki ? ` / ${u.fmt(o, 6)}` : ''); return { c: m === a ? 'ara' : '', v: z ? [ayAd(m), w(z.f, z.f2), w(z.o, z.o2), w(z.f + z.o, z.f2 + z.o2)] : [ayAd(m), null, null, null] }; }), not: 'KDV hariç. Ay içinde fiyat değiştiyse iki fiyat yan yana yazar. Daha eski yıllar Botaş fiyat geçmişindedir.' };
      return { r: 'fiyat', sade: 1, ad: x.ad, alt: 'Botaş birim fiyatı', model: tabloModel(x.ad, 'Botaş birim fiyatı, TL/Sm3', t), ic: (f ? kutular([st(ayAd(a), bt(u.fmt(f.f, 6), 'TL/Sm3'), f.dev ? `${ayAd(f.dev)} fiyatıyla devam` : ''), st('ÖTV', bt(u.fmt(f.o, 6), 'TL/Sm3')), st('Fiyat + ÖTV', bt(u.fmt(f.f + f.o, 6), 'TL/Sm3'), `KDV dahil <b>${u.fmt((f.f + f.o) * (1 + h.kdv()), 6)}</b>`)], 3) : '') + altDug([sayfaDug('Botaş fiyat geçmişi, 2005’ten bugüne', 'fiyatlar', { sekme: 'gecmis' }, 'saat')]) + ara('Ay ay') + tabloHtml(t) + girNot('Botaş birim fiyatları') };
    }
    if (id === 'tufe') {
      const t0 = Y.tufe(a), s = Y.sonTufe(), E = GT.endeks, ayl = (GT.S.ana.tufe || []).map((x) => x.ay).filter((x) => h.tufeDegisim(x) !== null).sort().reverse().slice(0, 24), t = { kol: [{ ad: 'TÜFE ayı' }, { ad: 'Aylık', s: 1, ana: 1 }, { ad: 'Yıllık', s: 1 }, { ad: 'Uygulandığı fiyat ayı' }], sat: ayl.map((x) => { const y = E.yillik('tufe', x); return { c: x === t0.ka ? 'ara' : '', v: [ayAd(x), yz(h.tufeDegisim(x) * 100, 2), typeof y === 'number' ? yz(y * 100, 2) : null, ayAd(kay(x, h.tufeGecikme ? h.tufeGecikme() : 2))] }; }), not: 'Son 24 ay.' };
      return { r: 'fiyat', sade: 1, ad: 'TÜFE', alt: `${ayAd(a)} hizmet fiyatına ${ayAd(t0.ka)} uygulanır`, model: tabloModel('TÜFE', 'aylık ve yıllık değişim', t), ic: kutular([st(ayAd(t0.ka), t0.o === null ? '–' : yz(t0.o * 100, 2), `${K.ayT(a)} fiyatına uygulanan`), st('Çarpan', t0.o === null ? '–' : '× ' + u.fmt(1 + t0.o, 4), 'hizmet fiyatı için'), st(s ? 'Son TÜFE · ' + ayAd(s.ay) : 'Son TÜFE', s && s.o !== null ? yz(s.o * 100, 2) : '–', s && typeof s.y === 'number' ? `yıllık ${yz(s.y * 100, 2)}` : '')], 3) + altDug([sayfaDug('TÜFE ve Yİ-ÜFE sayfası', 'tufe', null, 'yuzde')]) + ara('Ay ay') + tabloHtml(t) + girNot('TÜFE') };
    }
    if (id === 'hizmet') {
      const pm = kay(a, -1), t = { kol: [{ ad: 'Lokasyon' }, { ad: 'Şirket' }, { ad: 'Tedarikçi' }, { ad: 'Gaz' }, { ad: K.ayT(pm), s: 1 }, { ad: K.ayT(a), s: 1, ana: 1 }, { ad: 'Değişim', s: 1 }, { ad: 'Kaynak' }], sat: Y.lokasyonlar(sec, a).map(({ l: x, v, o }) => ({ v: [esc(x.lokasyon || '–'), esc(x.sirket), esc(x.ted), esc(x.gaz || ''), o.h ? u.fmt(o.h, 4) : null, v.h ? u.fmt(v.h, 4) : null, v.h && o.h ? deg(v.h, o.h) : null, v.eksik ? 'fiyat yok' : v.manuel ? 'elle' : v.tufeEksik ? 'TÜFE bekliyor' : 'TÜFE'] })), not: 'TL/Sm3, KDV hariç.' };
      return { r: 'fiyat', sade: 1, ad: 'LNG / CNG hizmet fiyatı', alt: `${ayAd(a)} · TL/Sm3, KDV hariç`, model: tabloModel('LNG / CNG hizmet fiyatı', ayAd(a), t), ic: altDug([dg('Yıl yıl, il ve lokasyon ağacı', 'data-yeski="hizmet"', 'liste')]) + tabloHtml(t) + girNot('LNG / CNG hizmet fiyatı') };
    }
    if (id === 'fark') {
      const k = kdvK('alis'), grl = sec === 'tum' ? Y.gruplar().map((x) => [x.ad, x.id]) : [[Y.secAd(sec), sec]], top = (s) => l.reduce((r, x) => { const f = Y.fark(s, x); for (const z in f) r[z] = (r[z] || 0) + f[z] * k; return r; }, {}), T = top(sec), rv = u.sum(l, (x) => Y.revize(sec, x).n), rt = u.sum(l, (x) => Y.revize(sec, x).t);
      const t = { kol: [{ ad: 'Kalem' }, { ad: 'Dönem faturası', b: 'TL', s: 1 }, { ad: 'Fiyat farkı', b: 'TL', s: 1 }, { ad: 'Ödenecek', b: 'TL', s: 1, ana: 1 }], sat: grl.map(([ad, s]) => { const f = top(s); return { v: ['Botaş · ' + esc(ad), T0(f.bd), T0(f.bf), T0(f.bd + f.bf)] }; }).concat([{ v: ['LNG / CNG', T0(T.ld), T0(T.lf), T0(T.ld + T.lf)] }, { c: 'top', v: ['Toplam', T0(T.bd + T.ld), T0(T.f), T0(T.bd + T.ld + T.f)] }]), not: `${kdvAd()}. Revize: ${u.fmt(rv, 0)} kayıt, ${T0(rt)} TL (KDV hariç).` };
      return { r: 'odeme', ad: 'Fiyat farkı', alt: alt0, model: tabloModel('Fiyat farkı', alt0, t), ic: kutular([st('Toplam', bt(mn(T.f)), kdvAd()), st('Botaş', bt(mn(T.bf))), st('LNG / CNG', bt(mn(T.lf)))], 3) + altDug([sayfaDug('Revize kayıtları', 'revize', null, 'revize'), dg('Önceki aylarla karşılaştır', 'data-yeski="odeme"', 'saat')]) + '<div style="height:16px"></div>' + tabloHtml(t) };
    }
    if (id === 'kapanis') { const kg = arg || sec, k = Y.kapanis(kg, a); return { r: 'raporlar', sade: 1, ad: 'Kapanış takip', alt: `${ayAd(a)} · ${Y.secAd(kg)} · ${k.dolu} / ${k.toplam} kutucuk`, ic: kutular([...k.il].map(([ad, v]) => { const o = (v.dolu / v.toplam) * 100; return st(ad === '*' ? 'Genel' : esc(ad), '%' + Math.round(o), v.dolu === v.toplam ? 'tamam' : `${v.toplam - v.dolu} iş kaldı`, { r: v.dolu === v.toplam ? 'odeme' : 'raporlar', oran: o }); })) + altDug([sayfaDug('Kapanış Takip sayfası', 'takip', null, 'onay')]) }; }
    if (id === 'ozet') {
      const p = tpl('alis', sec, l), s = tpl('satis', sec, l), sa = !satisYok(), tk = taksit(a);
      return { r: 'raporlar', ad: 'Yönetici özeti', alt: alt0, model: () => sirketModel('iki'), ic: `<div class="y-a4"><h4>Gaz ${sa ? 'alış ve satış' : 'alış'} özeti</h4><div class="tr">${esc(Y.secAd(sec))} · ${donem}</div><div class="r4"><div><span>Alış · ${brm('Sm3')}</span><b>${mn(p.s)}</b></div><div><span>Ödenecek · ${brm('TL')}</span><b>${mn(p.t)}</b></div>${sa ? `<div><span>Satış · ${brm('Sm3')}</span><b>${mn(s.s)}</b></div><div><span>Tutar + SKB · ${brm('TL')}</span><b>${mn(s.t)}</b></div>` : ''}</div>${K.don() === 'ay' && p.t ? `<p>Botaş ödemesi: ${tk.map((x, j) => `${x.ad} ${mn(tpl('tk' + j, sec, l).t)} ${brm('TL')}`).join(', ')}. LNG / CNG: ${mn(tpl('lng', sec, l).t)} ${brm('TL')}. Tutarlar ${kdvAd()}.</p>` : ''}
        <table><tr><th>Şirket</th><th>Alış ${brm('Sm3')}</th><th>Ödenecek ${brm('TL')}</th>${sa ? `<th>Satış ${brm('Sm3')}</th><th>Tutar + SKB ${brm('TL')}</th>` : ''}</tr>${Y.kodlar(sec).map((S) => { const x = tpl('alis', S.k, l), z = tpl('satis', S.k, l); return `<tr><td>${S.k} ${esc(S.ad)}</td><td>${mn(x.s)}</td><td>${mn(x.t)}</td>${sa ? `<td>${mn(z.s)}</td><td>${mn(z.t)}</td>` : ''}</tr>`; }).join('')}<tr class="t"><td>Toplam</td><td>${mn(p.s)}</td><td>${mn(p.t)}</td>${sa ? `<td>${mn(s.s)}</td><td>${mn(s.t)}</td>` : ''}</tr></table></div>${altDug([sayfaDug('Ayrıntılı aylık rapor ve sunum', 'rapor', null, 'sunum')])}` };
    }
    return null;
  };

  /** Eski programın karşılaştırma pencereleri (js/views/panel.js): sütun ekleme, dönem ve grup seçimi, aylar matrisi */
  N.eski = function (id) {
    const a = app.ay, P = GT.kutuDuzen, l0 = K.donAylar().filter((x) => Y.aylar('alis').includes(x)), l = l0.length ? l0 : [a], son = l[l.length - 1], y = l.length === 1 ? null : yil(son); // eski pencereler (ay, yıl ya da null, aylar) ister
    ({ odeme: () => P.odemePencere('botas', son, y, l, true), kademe: () => P.kademePencere(son, y, l, true), trend: () => P.trendPencere(son, y, l, true), tedarikci: () => P.tedarikciPencere(son, y, l, true), hizmet: () => P.hizmetPencere(a), donem: () => P.donemPencere('toplam', a, { y: yil(son), n: '1', aylar: l, kdv: D.kdv }) }[id] || (() => {}))();
  };

  const sayfa = (f) => ({ ciz: (kap) => { K.ayUydur(); f(kap); } });
  Object.assign(GT.sayfalar, { ana: sayfa(ana), odeme: sayfa(odeme), alis: sayfa(alis), satislar: sayfa(satislar), raporlar: sayfa(raporlar), fiyat: sayfa(fiyat) });
})();
