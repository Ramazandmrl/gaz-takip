/* Gaz Takip Programı - yeni yapının sayfaları (v76): Ana sayfa, Ödemeler, Gaz alışları, Gaz satışları, Rapor, Fiyatlar
   Sade kutular; ayrıntı kutuya tıklayınca pencerede, istenirse bir kutu daha açılır.
   v78 (kullanıcı istedi): her kutuda ayı belirgin yazar, kendi küçük A Y 3Y 5Y Tüm ve ••• TL düğmesi vardır; "Yıllar ve Aylar" büyük analiz
   kutusudur (ölçü, Botaş / LNG / CNG ayrımı, pay, değişim); Enerya ve Büyük Marmara kendi renginde; kutular taşınır, boyu değişir (js/duzen.js).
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
  const B = u.baslikYaz, C = u.ilkB;
  /** { r: bölüm rengi, gr: grup rengi, ik, kod, ad, d: [satır1, satır2], alt, oran, kucuk, git: pencere | sayfa, hedef, gir | eski } */
  N.kutu = function (k) {
    const t = k.git ? `data-ygit="${esc(k.git)}"` : k.sayfa ? `data-ysayfa="${k.sayfa}"${k.hedef ? ` data-yhedef="${esc(JSON.stringify(k.hedef))}"` : ''}` : k.eski ? `data-yeski="${k.eski}"` : '', et = t ? 'button type="button"' : 'div';
    return `<${et} class="y-kutu${k.kucuk ? ' kucuk' : ''}"${k.r ? ` data-yr="${k.r}"` : ''}${k.gr ? ` data-gr="${k.gr}"` : ''} ${t}><span class="bas">${k.ik ? `<span class="y-ikon">${I(k.ik)}</span>` : ''}${k.kod ? `<span class="kod">${k.kod}</span>` : ''}<em>${B(k.ad)}</em>${t ? I('sag', 'ok') : ''}</span>`
      + (k.ay ? `<span class="yt-don"><b class="yt-ay">${k.ay}</b></span>` : '') + `<span class="d1">${k.d[0]}</span>${k.d[1] ? `<span class="d2">${k.d[1]}</span>` : ''}${k.oran !== undefined && k.oran !== null ? `<span class="oran"><i style="width:${Math.max(1.5, Math.min(100, k.oran))}%"></i></span>` : ''}${k.alt ? `<span class="alt">${C(k.alt)}</span>` : ''}</${et.split(' ')[0]}>`;
  };
  /** Yan yana n kutu. grup: taşınıp boyu değişen kutuların saklandığı ad (js/duzen.js) */
  const tam = () => (K.uzun() ? 'y-tam' : '');
  const kutular = (N.kutular = (l, n = 4, grup = '') => K.izgara(grup, l.map((k) => ({ id: k.id || k.git || k.sayfa || k.eski || k.ad, k: 12 / n, ad: k.ad, sinif: tam(), html: N.kutu(k) }))));
  const bos = (N.bos = (b, m = 'Yukarıdaki seçiciden verisi olan bir ay seçin.') => `<div class="y-bos"><b>${b}</b>${m}</div>`);
  /** Başlıklı bölüm; kod verilirse başlığından kapatılır (kullanıcı istedi: "yatay giden alanları üstten kapatabilelim") */
  const bolBas = (id, ad) => { const kp = K.bolKapali(id); return `<button type="button" class="y-bolk" data-ybol="${id}" aria-expanded="${!kp}" title="${kp ? 'Aç' : 'Kapat'}">${B(ad)}${I('asagi', kp ? 'kap' : '')}</button>`; };
  const bolum = (N.bolum = (ad, alt, ic, sag = '', kod = '') => {
    const id = kod && app.sayfa + ':' + kod, kp = !!id && K.bolKapali(id);
    return `<section${kp ? ' class="kapali"' : ''}><div class="y-bol"><h2>${id ? bolBas(id, ad) : B(ad)}</h2>${alt && !kp ? `<span>${C(alt)}</span>` : ''}${sag && !kp ? `<div class="y-sag">${sag}</div>` : ''}</div>${kp ? '' : ic}</section>`;
  });
  /** Sayfanın ilk kutuları: dönem ve şirket zaten seçicide yazdığı için başlığı yalnız baskıda görünür */
  const ustBol = (ic) => `<section class="y-ustbol"><div class="y-bol y-yaz"><h2>${K.donAd()}</h2><span>${esc(Y.secAd(D.sec))}</span></div>${ic}</section>`;
  /** Tutarın KDV durumu, rakamın yanında (v81, kullanıcı sordu: "ödenecek rakam KDV dahil mi değil mi?"). Alış ve ödemede basınca dahil / hariç değişir; satış raporu hep KDV hariçtir */
  const kdvRz = (tur = 'alis') => (satMi(tur) ? '<span class="y-kdv sabit" title="Satış raporundaki tutarlar KDV hariçtir">KDV Hariç</span>' : `<button type="button" class="y-kdv" data-yis="kdv" title="Basınca KDV dahil / hariç değişir">${B(kdvAd())}</button>`);
  /** İki taraflı kutu (v81, kullanıcı istedi: "Sm3 üstte ve TL sağda daha net yer alsın"): solda gaz hacmi, sağda tutar; altında kalem kalem aynı sütunlar.
      { r, sol: { ad, v, alt }, sag: { ad, rz, v, alt }, sat: [[ad, Sm3, pay, TL, sınıf]] } */
  const cift = (o) => { const taraf = (x, c) => `<div class="${c}"><span class="yc-ad">${B(x.ad)}${x.rz || ''}</span><b class="yc-v">${x.v}</b>${x.alt ? `<small>${C(x.alt)}</small>` : ''}</div>`, sv = o.sat.some((x) => x[1]);
    return `<div class="y-kutu y-cift" data-yr="${o.r}"><div class="yc-ust">${taraf(o.sol, 'yc-s')}${taraf(o.sag, 'yc-t')}</div>${o.sat.length ? `<table class="yc-tb"><thead><tr><th></th><th>${sv ? brm('Sm3') : ''}</th><th>Pay</th><th>${brm('TL')}</th></tr></thead><tbody>${o.sat.map((x) => `<tr class="${x[4] || ''}"><td>${B(x[0])}</td>${[1, 2, 3].map((i) => `<td>${x[i] || ''}</td>`).join('')}</tr>`).join('')}</tbody></table>` : ''}</div>`; };
  const dg = (ad, oz, ik) => `<button type="button" class="y-dugme" ${oz}>${ik ? I(ik) : ''}${B(ad)}</button>`;

  /** Toplam kutusu: üstte başlık ve kutunun kendi düğmeleri (‹ ay ›, süre, •••); rakamdan aşağısı tıklanır ve penceresini açar (v79).
      { r, ik, ad, vur: başlığın bir tık büyük son sözü, d: [satır1, satır2], alt, git | sayfa, det: başlığın sağındaki bağlantı, tekAy, sat: [{ ad, kod, alt, v: [1, 2], git, gr }] } */
  const oz = (k) => (k.git ? `data-ygit="${esc(k.git)}"` : k.sayfa ? `data-ysayfa="${k.sayfa}"` : '');
  function topKutu(k) {
    const sik = k.sat.length > 4, st = (x) => { const e = x.git ? 'button' : 'div'; return `<${e}${x.git ? ` type="button" ${oz(x)}` : ''}${x.gr ? ` data-gr="${x.gr}"` : ''}><span class="sad">${x.kod ? `<span class="kod">${x.kod}</span>` : ''}<b>${B(x.ad)}</b>${x.alt && !sik ? `<small>${C(x.alt)}</small>` : ''}</span><span class="sde"><b>${x.v[0]}</b>${x.v[1] ? `<small>${x.v[1]}</small>` : ''}</span></${e}>`; };
    const e = k.git || k.sayfa ? 'button' : 'div', ad = `${B(k.ad)}${k.vur ? ` <strong class="yt-vur">${B(k.vur)}</strong>` : ''}`;
    return `<div class="y-kutu y-top"${k.r ? ` data-yr="${k.r}"` : ''}><div class="yt-bas"><span class="bas"><span class="y-ikon">${I(k.ik)}</span><em>${ad}</em></span><span class="yt-sag">${K.std()}${k.tekAy ? '' : K.molc()}${k.det ? `<button type="button" class="yt-det" ${oz(k)}>${k.det}${I('sag')}</button>` : ''}</span></div><div class="yt-don">${K.ayHap({ b: k.r, tek: k.tekAy })}${k.tekAy ? '' : K.mini()}</div>
      ${k.d ? `<${e}${e === 'button' ? ` type="button" ${oz(k)}` : ''} class="yt-ust"><span class="d1">${k.d[0]}</span>${k.d[1] ? `<span class="d2">${k.d[1]}</span>` : ''}${k.alt ? `<span class="alt">${C(k.alt)}</span>` : ''}${e === 'button' ? I('sag', 'ok') : ''}</${e}>` : ''}${k.sat.length ? `<div class="ic${sik ? ' sik' : ''}">${k.sat.map(st).join('')}</div>` : ''}</div>`;
  }
  /** Sayfanın kutuları: { id, ad, f } → f kutunun kendi süresi, ölçeği ve şirketiyle çalışır (K.kutuda); { id, html } hazır kutu */
  function kutuYeri(kod, l, n) {
    const v = l.filter((x) => x && (!x.yk || GT.yetki.gor(x.yk))), s = v.filter((x) => !x.k).length; // yk: kutunun bağlı olduğu sekme (v84, js/yetki.js)
    return K.izgara(app.sayfa + ':' + kod, v.map((x) => K.kutuda(x.id, () => { const o = x.f ? x.f() : null; return { id: x.id, k: x.k || 12 / (n || Math.min(4, s || 1)), min: x.min, ad: x.ad || (o && o.ad), sinif: ['genis', x.sinif, tam()].filter(Boolean).join(' '), html: x.html ? x.html() : topKutu(o) }; })), 'y-tops');
  }
  /** Toplamın içi: bütün şirketlerde iki grup, grup seçiliyse şirketleri. say(seçim) → rakam, yazi(seçim) → [satır1, satır2], pen: açılacak pencerenin türü */
  function icSat(say, yazi, pen, yok = 'bu dönemde yok', b = '') {
    const sec = D.sec; if (!Y.grupMu(sec)) return [];
    const T = say(sec), l = sec === 'tum' ? Y.gruplar().map((g) => ({ ad: g.ad, s: g.id, git: `grup:${pen}|${g.id}${b ? '|' + b : ''}` })) : Y.kodlar(sec).map((S) => ({ ad: S.ad, kod: S.k, s: S.k, git: 'sirket:' + S.k }));
    return l.map((x) => { const n = say(x.s); return { ad: esc(x.ad), kod: x.kod, git: x.git, gr: Y.renk(x.s), v: n ? yazi(x.s) : ['–'], alt: n ? `payı ${yz(T ? (n / T) * 100 : 0)}` : yok }; });
  }
  /** tur: rakam türü; b: 's' | 't' | 'iki' */
  const icTur = (tur, b, pen = tur) => { const l = K.donAylar(), al = b === 't' ? 't' : 's'; return icSat((s) => tpl(tur, s, l)[al], (s) => yaz(tpl(tur, s, l), b).map((x) => (x.startsWith('<i>') ? 'tutar raporda yok' : x)), pen, undefined, b); };

  const taksit = (ay) => Y.taksit(ay), tkGun = (t) => K.gunE(t.gun);
  /** "18'inde 4.361 · 25'inde 1.869 · LNG / CNG 280" */
  const odeAlt = (sec, l) => { const tk = taksit(l[l.length - 1]).map((t, i) => `${tkGun(t)} <b>${mn(tpl('tk' + i, sec, l).t)}</b>`), g = tpl('lng', sec, l).t; return tk.join(' · ') + (g ? ` · LNG / CNG <b>${mn(g)}</b>` : ''); };

  /** Fiyatlar sayfasının kutuları (ana sayfada yalnız Hızlı Bilgi var) */
  function fiyatKutulari() {
    const a = K.ay(), pm = kay(a, -1), l = [];
    for (const x of Y.anaFiyat()) {
      const f = Y.fiyat(a, x.kat), o = Y.fiyat(pm, x.kat); if (!f) continue;
      l.push({ r: 'fiyat', ay: ayAd(a), ik: 'etiket', ad: x.ad, d: [bt(u.fmt(f.f, 6), 'TL/Sm3'), f.iki ? `${bt(u.fmt(f.f2, 6), '2. fiyat')}` : ''], alt: !o ? 'önceki ay yok' : Math.abs(o.f2 - f.f) < 1e-9 ? `${K.ayT(pm)} ile aynı` : `${K.ayT(pm)} <b>${u.fmt(o.f2, 6)}</b> · ${deg(f.f, o.f2)}`, git: 'amac:' + x.kat });
    }
    const k = Y.anaFiyat()[0], f = k && Y.fiyat(a, k.kat);
    if (f) l.push({ id: 'otv', r: 'fiyat', ay: ayAd(a), ik: 'belge', ad: 'ÖTV', d: [bt(u.fmt(f.o, 4), 'TL/Sm3')], alt: `Konut + ÖTV <b>${u.fmt(f.f + f.o, 6)}</b>`, git: 'fiyatlar' });
    const t = Y.tufe(a), s = Y.sonTufe();
    l.push({ r: 'fiyat', ay: ayAd(t.ka), ik: 'yuzde', ad: `TÜFE · ${K.ayT(a)} fiyatına`, d: [t.o === null ? '–' : yz(t.o * 100, 2)], alt: t.o === null ? `${ayAd(t.ka)} TÜFE’si girilmedi` : `Hizmet fiyatı × <b>${u.fmt(1 + t.o, 4)}</b>${s && s.o !== null ? ` · son TÜFE ${ayAd(s.ay)} ${yz(s.o * 100, 2)}` : ''}`, git: 'tufe' });
    return l;
  }

  // ---------------- yıllar ve aylar: büyük analiz kutusu ----------------
  /* v78 (kullanıcı istedi): "büyük bir kutu formunda olsun, analiz ve seçimleri en iyi yapacağımız yer olacak; ödenecek, satış, Botaş ve
     LNG / CNG ayrımı içinde bakabilmeliyiz". Kutunun kendi şirketi, süresi ve ölçeği vardır; sağdaki düğmeler ölçü ve kaynağı, soldakiler
     gösterimi (rakam, pay, değişim) seçer. */
  const satMi = Y.satisMi, KAYNAK = [['alis', 'Toplam'], ['botas', 'Botaş'], ['lng', 'LNG / CNG'], ['ayr', 'Ayrımlı', 'Her satırın altında Botaş ve LNG / CNG']];
  const AYR = [['botas', 'Botaş'], ['lng', 'LNG / CNG']], SATIS_AYR = [['satis', 'Toplam', 'Tutar + SKB'], ['stu', 'Gaz Tutarı'], ['sskb', 'SKB', 'Sistem kullanım bedeli']];
  /** Ayları açık yıllar: başta yalnız seçili yıl; birden çok yıl seçilince hepsi kapalı, yıl toplamları yan yana */
  N.acikYillar = () => (D.yil === null ? (K.cokYil() ? [] : [yil(K.ay())]) : D.yil);
  /** Tablonun yılları, en yeni başta: seçilen sürenin yılları; tek ay ve tek yılda bir önceki yıl da görünür */
  function tabloYil(tur) {
    const l = K.donAylar(), s = yil(K.ay()), i = K.cokYil() || K.don() === 'don' ? yil(l[0] || K.ay()) : String(s - 1);
    return [...new Set(Y.aylar(satMi(tur) ? 'satis' : 'alis').map(yil))].filter((y) => y >= i && y <= s).reverse();
  }
  const tabloBos = (st) => (Y.aylar(st ? 'satis' : 'alis').length ? bos(`${K.donAd()} için ${st ? 'satış' : 'alış'} verisi yok`) : bos(st ? SATIS_YOK() : 'Alış verisi yok', st ? 'Tahakkuk raporları müşteri bilgisi içerdiği için internete konmaz.' : ''));
  const seciliAy = () => new Set(['ay', 'don'].includes(K.don()) ? K.donAylar() : []);
  /** Tablonun verisi. o: { tur, br: 's' | 't' | 'iki', ayr: [[tür, ad]] } → { yl, ac, kol: [{ y, n, l } | { a, l }], sat: [{ c, s, ad, kod, gr, h: [{ s, t }] }] }
      c: 't' toplam, 'g' grup, 's' şirket, 'a' ayrım satırı; h: hücrelerin yazısı (gösterime göre rakam, pay ya da değişim) */
  function matVeri(o) {
    const st = satMi(o.tur), ayl = Y.aylar(st ? 'satis' : 'alis'), yl = tabloYil(o.tur), ac = N.acikYillar(), sec = D.sec, kol = [], G = D.gst;
    for (const y of yl) { const l = ayl.filter((a) => yil(a) === y), m = ac.includes(y) ? l.slice().reverse() : []; kol.push({ y, n: m.length, l }); m.forEach((a) => kol.push({ a, l: [a] })); }
    const T = G === 'p' ? kol.map((k) => tpl(o.tur, sec, k.l)) : null;
    const hucre = (t, s, k, i) => {
      if (G === 'd') { const f = (al) => { const g = Y.gecenYil(t, s, k.l, al); return g ? deg(g[0], g[1]) : null; }; return { s: f('s'), t: f('t') }; }
      const v = tpl(t, s, k.l); if (G === 'p') { const f = (al) => (v[al] === null || !T[i][al] ? null : yz((v[al] / T[i][al]) * 100)); return { s: f('s'), t: f('t') }; }
      return { s: v.s === null ? null : mn(v.s), t: v.t === null ? null : mn(v.t) };
    };
    const sat = [], ekle = (c, s, ad, kod) => {
      const gr = Y.renk(s); sat.push({ c, s, ad, kod, gr, h: kol.map((k, i) => hucre(o.tur, s, k, i)) });
      for (const [t, a] of o.ayr) { const h = kol.map((k, i) => hucre(t, s, k, i)); if (kol.some((k) => tpl(t, s, k.l).s)) sat.push({ c: 'a', s, ad: a, gr, h }); }
    };
    if (Y.grupMu(sec)) ekle('t', sec, Y.secAd(sec));
    if (sec === 'tum') Y.gruplar().forEach((g) => { ekle('g', g.id, g.ad); if (!D.kapG.includes(g.id)) Y.kodlar(g.id).forEach((S) => ekle('s', S.k, S.ad, S.k)); }); else Y.kodlar(sec).forEach((S) => ekle('s', S.k, S.ad, S.k));
    return { yl, ac, kol, sat, st };
  }
  const gosterimAd = () => ({ p: 'Yüzde, aynı sütunun toplamı içindeki paydır', d: 'Geçen yılın aynı aylarına göre değişim; yıl sütununda iki yılda da verisi olan aylar karşılaştırılır' }[D.gst]);
  const olcuNot = (o) => (satMi(o.tur) ? `${o.br === 's' ? '' : 'Tutarlar KDV hariç; Yalova ve Çorlu’nun tutarı yalnız Haziran 2024 – Şubat 2025 raporlarında var. '}Satış raporunda Botaş ile LNG / CNG ayrımı yoktur` : o.br === 's' ? '' : `Ödenecek tutar, ${kdvAd()}, fiyat farkı içinde`);
  function matris(o) {
    if (app.telefon) return telAylar(o);
    const V = matVeri(o), { yl, ac, kol } = V, br = o.br, cift = br === 'iki', secili = seciliAy(), sayi = D.gst === 'r'; if (!yl.length) return tabloBos(V.st);
    const yok = '<span class="yok">–</span>', hc = (v) => (cift ? (v.s === null && v.t === null ? yok : `${v.s === null ? '–' : v.s}<span class="ik2">${v.t === null ? '–' : v.t}</span>`) : v[br] === null ? yok : v[br]);
    const ad = { t: (r) => esc(r.ad), a: (r) => esc(r.ad), g: (r) => { const kp = D.kapG.includes(r.s); return `<button type="button" data-ykap="${esc(r.s)}" aria-expanded="${!kp}">${I('asagi', kp ? 'kap' : '')}${esc(r.ad)}</button>`; }, s: (r) => `<button type="button" data-ygit="sirket:${r.kod}"><span class="kod">${r.kod}</span>${esc(r.ad)}</button>` };
    const g = V.sat.map((r) => `<tr class="${r.c}"${r.gr ? ` data-gr="${r.gr}"` : ''}><td class="ad">${ad[r.c](r)}</td>${r.h.map((v, i) => `<td class="${kol[i].y ? 'yt ilk' : secili.has(kol[i].a) ? 'sec' : ''}${D.gst === 'd' && String(v[cift ? 's' : br]).startsWith('▼') ? ' dus' : ''}">${hc(v)}</td>`).join('')}</tr>`).join('');
    const acik = yl.some((y) => ac.includes(y)), not = [sayi ? (cift ? `Üst satır ${brm('Sm3')}, alt satır ${brm('TL')}` : 'Rakamlar ' + brm(br === 't' ? 'TL' : 'Sm3')) : gosterimAd(), olcuNot(o)].filter(Boolean).join('. ');
    return `<div class="y-mat"><table class="y-m${cift ? ' cift' : ''}${kol.length < 7 ? ' dar' : ''}"><thead><tr><th class="ad"><button type="button" class="y-aykap" data-yis="ayKapat" aria-expanded="${acik}">${I('asagi', acik ? '' : 'kap')}${acik ? 'Ayları Kapat' : 'Ayları Aç'}</button></th>${kol.filter((k) => k.y).map((k) => `<th class="ilk ybas" data-yybas="${k.y}" colspan="${1 + k.n}"><span><button type="button" data-yyil="${k.y}" aria-expanded="${!!k.n}" title="${k.y} aylarını ${k.n ? 'kapat' : 'aç'}">${k.y}${I('asagi', k.n ? '' : 'kap')}</button></span></th>`).join('')}</tr>
      <tr><th class="ad">Şirket</th>${kol.map((k) => (k.y ? `<th class="yt ilk">${k.l.length < 12 ? k.l.length + ' Ay' : 'Yıl'} Toplamı</th>` : `<th${secili.has(k.a) ? ' class="sec"' : ''}><button type="button" data-yay="${k.a}">${K.ayT(k.a)}</button></th>`)).join('')}</tr></thead><tbody>${g}</tbody></table></div>
      <div class="y-not">${not}.<span class="y-ekr"> Yıla basınca ayları açılır ya da kapanır, aya basınca o ay seçilir, şirkete basınca ayrıntısı açılır.</span></div>`;
  }
  /** Telefonda tablo yerine liste: yıllar, açık yılın altında ayları, en yeni başta */
  function telAylar(o) {
    const { tur, br, ayr } = o, st = satMi(tur), ayl = Y.aylar(st ? 'satis' : 'alis'), yl = tabloYil(tur), ac = N.acikYillar(); if (!yl.length) return tabloBos(st);
    const kucuk = (l) => ayr.map(([t, ad]) => { const v = tpl(t, D.sec, l); return v.s ? `${ad} ${mn(br === 't' ? v.t : v.s)}` : ''; }).filter(Boolean).join(' · ');
    const dg1 = (v) => `<span class="deg">${br === 't' ? `<b>${mn(v.t)}</b> ${brm('TL')}` : `<b>${mn(v.s)}</b> ${brm('Sm3')}${br === 'iki' && v.t !== null ? `<small>${mn(v.t)} ${brm('TL')}</small>` : ''}`}</span>`;
    return `<div class="y-tl">${yl.map((y) => { const l = ayl.filter((a) => yil(a) === y).reverse(), on = ac.includes(y); return `<button type="button" class="kalin" data-yyil="${y}" aria-expanded="${on}">${I('asagi', on ? '' : 'kap')}<span class="gad"><b>${y}</b><small>${kucuk(l) || l.length + ' ay'}</small></span>${dg1(tpl(tur, D.sec, l))}</button>` + (on ? l.map((a) => { const k = kucuk([a]); return `<button type="button" class="${K.don() === 'ay' && a === K.ay() ? 'on' : ''}" data-yay="${a}"><span class="gad"><b>${ayAd(a)}</b>${k ? `<small>${k}</small>` : ''}</span>${dg1(tpl(tur, D.sec, a))}</button>`; }).join('') : ''); }).join('')}</div>`;
  }
  /** Tablonun paylaşılan hâli: ekranda ne görünüyorsa o; iki birimde Sm3 ve TL ayrı tablo */
  function matModel(o) {
    const V = matVeri(o), tip = { t: 'toplam', g: 'grup', s: '', a: 'alt' }, bl = (o.br === 'iki' ? ['s', 't'] : [o.br]).map((b) => ({ baslik: o.br === 'iki' ? (b === 's' ? 'Gaz hacmi' : 'Tutar') : undefined, kolonlar: [{ ad: 'Şirket', sol: true }].concat(V.kol.map((k) => ({ ad: k.y ? 'Toplam' : K.ayT(k.a), grup: k.y || yil(k.a), grupTur: b === 's' ? 'sm3' : 'tl' }))), satirlar: V.sat.map((r) => ({ tip: tip[r.c], gr: r.gr, h: [(r.kod ? r.kod + ' ' : '') + r.ad].concat(r.h.map((v) => (v[b] === null ? '–' : v[b]))) })) }));
    const br = D.gst === 'r' ? (o.br === 'iki' ? `${brm('Sm3')} ve ${brm('TL')}` : brm(o.br === 't' ? 'TL' : 'Sm3')) : { p: 'pay %', d: 'geçen yıla göre değişim' }[D.gst];
    return { ust: 'Gaz Takip', baslik: `${o.baslik}, yıllar ve aylar`, alt: `${K.donAd()} · ${Y.secAd(D.sec)} · ${br}`, bolumler: bl, not: olcuNot(o) || undefined, dosya: `${o.baslik} yıllar ve aylar ${K.donAd()}` };
  }
  /** Rapor düzenindeki tablo kutusu (v81): başlığından kapanır, kendi ayı, süresi, ölçeği ve Paylaş düğmesi vardır. f() → { ic, model } */
  const raporKutu = (id, ad, k, f) => ({ id, k, min: 4, ad, sinif: 'tablo', html: () => {
    const b = app.sayfa + ':' + id, kp = K.bolKapali(b); return `<div class="y-kutu y-tab y-rt${kp ? ' kapali' : ''}"><div class="yb-ust"><h2>${bolBas(b, ad)}</h2>${K.serit()}${kp ? '' : '<span data-ytpay></span>'}</div>${kp ? '' : f().ic}</div>`;
  }, model: () => K.kutuda(id, () => f().model()) });
  /** Raporun başındaki tek satır: dönemin toplamları yan yana. l: [{ ad, rz, v, alt, git }] */
  const ozetKutu = (f) => ({ id: 'ozet', k: 12, min: 6, ad: 'Toplamlar', sinif: 'tablo', html: () => `<div class="y-kutu y-tab y-ozs"><div class="yb-ust"><span class="yb-kim">${esc(Y.secAd(D.sec))}</span>${K.serit()}</div><div class="oz-l">${f().map((x) => { const e = x.git ? 'button' : 'div'; return `<div class="oz-h"><${e}${x.git ? ` type="button" data-ygit="${esc(x.git)}"` : ''}><span class="oz-ad">${B(x.ad)}</span><b>${x.v}</b><small>${x.alt ? C(x.alt) : '&nbsp;'}</small></${e}>${x.rz || ''}</div>`; }).join('')}</div></div>` });
  /** Büyük kutu. f() → { r, baslik, tur, ayr, br, sag }: sağdaki seçenekler; kutunun kendi seçimiyle çalışır */
  const tabloKutu = (f) => ({ id: 'tablo', k: 12, min: 6, ad: 'Yıllar ve Aylar', sinif: 'tablo', html: () => {
    const o = f(), id = app.sayfa + ':tablo', kp = K.bolKapali(id);
    return `<div class="y-kutu y-tab${kp ? ' kapali' : ''}" data-yr="${o.r}"><div class="yb-ust"><h2>${bolBas(id, 'Yıllar ve Aylar')}</h2>${K.serit()}</div>${kp ? '' : `<div class="yb-sec">${K.sirketSec()}${app.telefon ? '' : K.seg('gst', [['r', 'Rakam'], ['p', 'Pay %'], ['d', 'Değişim %', 'Geçen yılın aynı aylarına göre']], D.gst, 'Gösterim')}<span data-ytpay></span><div class="yb-sag">${o.sag}</div></div>${matris(o)}`}</div>`;
  }, model: () => K.kutuda('tablo', () => matModel(f())) });

  // ---------------- paylaşma ----------------
  /** Seçili dönemin şirket tablosu: Sm3 ve TL sütunları gruplu */
  function sirketModel(tur) {
    const l = K.donAylar(), sec = D.sec, al = tur !== 'satis', sa = tur !== 'alis' && !satisYok(), ad0 = al && sa ? 'Gaz alış ve satışları' : al ? 'Gaz alışları' : 'Gaz satışları', kol = [{ ad: 'Şirket', sol: true }];
    if (al) kol.push({ ad: 'Alış', grup: 'Gaz hacmi · ' + brm('Sm3'), grupTur: 'sm3' }); if (sa) kol.push({ ad: 'Satış', grup: 'Gaz hacmi · ' + brm('Sm3'), grupTur: 'sm3' });
    if (al) kol.push({ ad: 'Ödenecek', grup: 'Tutar · ' + brm('TL'), grupTur: 'tl' }); if (sa) kol.push({ ad: 'Tutar + SKB', grup: 'Tutar · ' + brm('TL'), grupTur: 'tl' });
    const sat = (ad, s, tip) => { const a = tpl('alis', s, l), z = tpl('satis', s, l); return { tip, gr: Y.renk(s), h: [ad].concat(al ? [mn(a.s)] : [], sa ? [mn(z.s)] : [], al ? [mn(a.t)] : [], sa ? [mn(z.t)] : []) }; };
    const R = [];
    if (sec === 'tum') Y.gruplar().forEach((g) => { R.push(sat(g.ad, g.id, 'grup')); Y.kodlar(g.id).forEach((S) => R.push(sat(`${S.k} ${S.ad}`, S.k, 'alt'))); }); else Y.kodlar(sec).forEach((S) => R.push(sat(`${S.k} ${S.ad}`, S.k, '')));
    if (Y.grupMu(sec)) R.push(sat(Y.secAd(sec), sec, 'toplam'));
    return { ust: 'Gaz Takip', baslik: ad0, alt: `${K.donAd()} · ${Y.secAd(sec)}${al ? ' · ödenecek ' + kdvAd() : ''}${sa ? ' · satış KDV hariç' : ''}`, bolumler: [{ kolonlar: kol, satirlar: R }], dosya: `${ad0} ${K.donAd()}` };
  }
  function odemeModel() {
    const l = K.donAylar(), tk = taksit(K.ay()), kol = [{ ad: 'Şirket', sol: true }].concat(tk.map((t) => ({ ad: `${tkGun(t)} %${Math.round(t.oran * 100)}`, grup: 'Botaş · TL', grupTur: 'tl' })), [{ ad: 'Botaş toplamı', grup: 'Botaş · TL', grupTur: 'tl' }, { ad: 'LNG / CNG', grup: 'Toplam · TL', grupTur: 'tl' }, { ad: 'Ödenecek', grup: 'Toplam · TL', grupTur: 'tl' }]);
    const sat = (ad, s, tip) => { const b = tpl('botas', s, l).t || 0, g = tpl('lng', s, l).t || 0; return { tip, gr: Y.renk(s), h: [ad].concat(tk.map((t, i) => T0(tpl('tk' + i, s, l).t)), [T0(b), T0(g), T0(b + g)]) }; }, R = [], sec = D.sec;
    if (sec === 'tum') Y.gruplar().forEach((g) => { R.push(sat(g.ad, g.id, 'grup')); Y.kodlar(g.id).forEach((S) => R.push(sat(`${S.k} ${S.ad}`, S.k, 'alt'))); }); else Y.kodlar(sec).forEach((S) => R.push(sat(`${S.k} ${S.ad}`, S.k, '')));
    if (Y.grupMu(sec)) R.push(sat(Y.secAd(sec), sec, 'toplam'));
    return { ust: 'Gaz Takip', baslik: `${K.donAd()} alışlarının ödemesi`, alt: `${Y.secAd(sec)} · ${kdvAd()}, fiyat farkı içinde`, bolumler: [{ kolonlar: kol, satirlar: R }], dosya: `Ödemeler ${K.donAd()}` };
  }
  function fiyatModel() {
    const a = K.ay(); return { ust: 'Gaz Takip', baslik: 'Botaş birim fiyatları', alt: `${ayAd(a)} · TL/Sm3, KDV hariç`, bolumler: [{ kolonlar: [{ ad: 'Kullanım amacı', sol: true }, { ad: 'Fiyat' }, { ad: 'ÖTV' }, { ad: 'Fiyat + ÖTV' }], satirlar: Y.fiyatAmac().map((x) => { const f = Y.fiyat(a, x.kat); return { tip: '', h: [x.ad].concat(f ? [u.fmt(f.f, 6), u.fmt(f.o, 6), u.fmt(f.f + f.o, 6)] : ['–', '–', '–']) }; }) }], dosya: `Botaş fiyatları ${ayAd(a)}` };
  }

  // ---------------- sayfalar ----------------
  const kdvDug = () => `<button type="button" class="y-sirsec" data-yis="kdv" title="Alış ve ödeme tutarları: KDV dahil / hariç">${B(kdvAd())}</button>`;
  const birimSec = () => K.seg('birim', [['s', 'Sm3'], ['t', 'TL'], ['iki', 'İkisi']], D.birim, 'Birim');
  /** Sayfa çizer: başlık satırı + bölümler; model: Paylaş düğmesi, tablo: kendi Paylaş düğmesi olan kutular */
  function ciz(kap, sag, bolumler, model, tablo) {
    const k = K.sayfa(kap, K.baslik(sag) + bolumler.join(''));
    if (model) k.querySelector('[data-ypay]').appendChild(GT.paylas.buton(model));
    [].concat(tablo || []).forEach((t) => { const e = k.querySelector(`[data-ykut="${t.id}"] [data-ytpay]`); if (e) e.appendChild(GT.paylas.buton(t.model)); }); return k;
  }
  const L = () => K.donAylar();
  const kutuT = (id, tur, ad, ik, git, pen) => ({ id, f: () => { const v = tpl(tur, D.sec, L()); return { ik, ad, d: v.s === null ? ['–'] : yaz(v), alt: kiyas(tur, D.sec), git, sat: icTur(tur, birim(), pen) }; } });
  const kutuTL = (ad, ik, v, alt, o) => Object.assign({ ik, ad, d: [bt(mn(v))], alt, sat: [] }, o);

  /** Hızlı Bilgi (kullanıcı istedi: yalnız birim fiyat ve TÜFE; v79: fazlası Detay'da, sayfadan çıkmadan pencerede) */
  function hizliBilgi() {
    const a = K.ay(), pm = kay(a, -1), t = Y.tufe(a), s = Y.sonTufe(), sat = [];
    for (const x of Y.anaFiyat()) {
      const f = Y.fiyat(a, x.kat), o = Y.fiyat(pm, x.kat); if (!f) continue;
      sat.push({ ad: x.ad, alt: f.iki ? 'ay içinde değişti' : !o ? ayAd(a) : Math.abs(o.f2 - f.f) < 1e-9 ? `${K.ayT(pm)} ile aynı` : `${K.ayE(pm)} göre ${deg(f.f, o.f2)}`, v: [bt(u.fmt(f.f, 6), 'TL/Sm3'), f.iki ? 'sonra ' + u.fmt(f.f2, 6) : ''], git: 'amac:' + x.kat });
    }
    sat.push({ ad: 'TÜFE · ' + ayAd(t.ka), alt: `${K.ayT(a)} hizmet fiyatına uygulanan`, v: [t.o === null ? '–' : yz(t.o * 100, 2)], git: 'tufe' });
    if (s && s.o !== null && s.ay !== t.ka) sat.push({ ad: 'Son TÜFE · ' + ayAd(s.ay), alt: typeof s.y === 'number' ? `yıllık ${yz(s.y * 100, 2)}` : '', v: [yz(s.o * 100, 2)], git: 'tufe' });
    return { r: 'fiyat', ik: 'etiket', ad: 'Hızlı Bilgi', det: 'Detay', git: 'hizli', tekAy: 1, sat };
  }
  /** Tek şirket seçiliyken ana sayfa kutusunun içi: Botaş ve LNG / CNG */
  const kalemSat = (b) => [['botas', 'Botaş', 'grup:botas|' + D.sec], ['lng', 'LNG / CNG', 'lng']].map(([tur, ad, git]) => { const l = L(), al = b === 't' ? 't' : 's', v = tpl(tur, D.sec, l), T = tpl('alis', D.sec, l)[al]; return { ad, git, v: yaz(v, b), alt: `payı ${yz(T ? ((v[al] || 0) / T) * 100 : 0)}` }; });

  const satisKalem = (sec, l) => { const x = Y.satisAyrinti(sec, l); return !x.t ? [] : [['Gaz tutarı', x.tu], ['Sistem kullanım bedeli', x.skb]].map(([ad, n]) => ({ ad, git: 'satis', v: [bt(mn(n))], alt: `payı ${yz((n / x.t) * 100)}` })); };

  /** Ana sayfa: Toplam Gaz Hacmi Alış, Toplam Ödenecek, Toplam Satış (içlerinde gruplar) ve Hızlı Bilgi. Yıllar ve Aylar kutusu ana sayfada
      yoktur (v79, kullanıcı istedi); Ödemeler, Gaz Alışları ve Gaz Satışları sayfalarındadır */
  function ana(kap) {
    const br = D.birim, son = Y.cari(), l0 = L(), veri = tpl('alis', D.sec, l0).s !== null || tpl('satis', D.sec, l0).s !== null;
    const alisK = (b) => () => {
      const sec = D.sec, A = tpl('alis', sec, L()), dolu = A.s !== null, t = b === 't';
      return { r: t ? 'odeme' : 'alis', ik: t ? 'kart' : 'alev', ad: t ? 'Toplam' : 'Toplam Gaz Hacmi', vur: t ? 'Ödenecek' : 'Alış', d: [!dolu ? '–' : t ? bt(mn(A.t)) : bs(mn(A.s))], alt: dolu ? kiyas('alis', sec, b) + (t ? ` · ${kdvAd()}` : '') : 'alış verisi yok', git: t ? 'odeme' : 'alis:s', sat: !dolu ? [] : Y.grupMu(sec) ? icTur('alis', b) : kalemSat(b) };
    };
    const satisK = () => {
      const sec = D.sec, l = L(), S = tpl('satis', sec, l), k = { r: 'satislar', ik: 'cubuk', ad: 'Toplam', vur: 'Satış' };
      return Object.assign(k, S.s === null ? { d: ['–'], alt: satisYok() ? SATIS_YOK() : 'bu dönemde satış raporu yok', sayfa: 'satislar', sat: [] } : { d: yaz(S, br), alt: kiyas('satis', sec, br === 't' ? 't' : 's') + (br === 's' ? '' : ' · KDV hariç'), git: 'satis', sat: Y.grupMu(sec) ? icTur('satis', br) : br === 's' ? [] : satisKalem(sec, l) });
    };
    const bosMu = veri ? '' : bos(K.donAd() + ' için veri yok', tpl('alis', 'tum', [son]).s === null ? 'Henüz alış verisi girilmedi. Veriler Veri sekmesinden girilir.' : `Verisi olan son ay ${ayAd(son)}.`);
    ciz(kap, K.sirketSec() + kdvDug() + birimSec(), [ustBol(bosMu + kutuYeri('ust', (veri ? [br !== 't' && { id: 'hacim', yk: 'alis', f: alisK('s') }, br !== 's' && { id: 'odenecek', yk: 'odeme', f: alisK('t') }, { id: 'satis', yk: 'satislar', f: satisK }, GT.store.aylar().includes(K.ay()) && { id: 'hizli', yk: 'fiyat', f: hizliBilgi }] : [])))], () => sirketModel('iki'));
  }

  function odeme(kap) {
    const l0 = L(), a = K.ay(), sag = K.sirketSec() + kdvDug(), tk = taksit(a);
    if (tpl('alis', D.sec, l0).t === null) { ciz(kap, sag, [bolum(K.donAd(), esc(Y.secAd(D.sec)), bos(K.donAd() + ' için ödeme yok'))]); return; }
    const tb = tabloKutu(() => { const kv = D.mo; return { r: 'odeme', baslik: 'Ödenecek', tur: kv === 'ayr' ? 'alis' : kv, ayr: kv === 'ayr' ? tk.map((t, i) => ['tk' + i, `Botaş ${tkGun(t)}`]).concat([['lng', 'LNG / CNG']]) : [], br: 't', sag: K.seg('mo', [['alis', 'Toplam'], ['botas', 'Botaş']].concat(tk.map((t, i) => ['tk' + i, tkGun(t), `Botaş ödemesinin %${Math.round(t.oran * 100)} taksiti`]), [['lng', 'LNG / CNG'], ['ayr', 'Ayrımlı', 'Her satırın altında taksitler ve LNG / CNG']]), kv, 'Kaynak') }; });
    const T = () => tpl('alis', D.sec, L()).t, tekAy = () => K.don() === 'ay', top = (f) => L().reduce((t, x) => t + f(x), 0);
    ciz(kap, sag, [
      ustBol(kutuYeri('ust', [{ id: 'toplam', f: () => kutuTL('Toplam Ödenecek', 'kart', T(), kiyas('alis', D.sec, 't') + ` · ${kdvAd()}`, { git: 'odeme', sat: icTur('alis', 't') }) }].concat(
        tk.map((t, i) => ({ id: 'tk' + i, f: () => kutuTL(tekAy() ? t.ad : 'Ayın ' + tkGun(t), 'takvim', tpl('tk' + i, D.sec, L()).t, `Botaş <b>%${Math.round(t.oran * 100)}</b>`, { git: 'odeme', sat: icTur('tk' + i, 't', 'alis') }) })),
        [{ id: 'lng', f: () => { const g = tpl('lng', D.sec, L()).t || 0; return kutuTL('LNG / CNG', 'kamyon', g, `toplamın <b>${yz((g / (T() || 1)) * 100)}</b> payı`, { git: 'lng', sat: icTur('lng', 't') }); } }, tb]))),
      bolum('Fiyat farkı, revize ve kayıt', '', kutuYeri('diger', [
        { id: 'fark', f: () => kutuTL('Fiyat Farkı', 'revize', top((x) => Y.fark(D.sec, x).f) * kdvK('alis'), 'ödenecek tutarın içinde', { git: 'fark' }) },
        { id: 'revize', f: () => kutuTL('Revize Faturaları', 'belge', top((x) => Y.revize(D.sec, x).t), `<b>${u.fmt(top((x) => Y.revize(D.sec, x).n), 0)}</b> kayıt · KDV hariç`, { sayfa: 'revize' }), yk: 'revize' },
        { id: 'kayit', f: () => kutuTL('Muhasebe Kaydı', 'liste', top((x) => Y.icmal(D.sec, x)), 'İcmal maliyeti · KDV hariç', { sayfa: 'kayit' }), yk: 'kayit' },
        { id: 'takip', ad: 'Ödeme Takibi', html: () => N.kutu({ ik: 'onay', ad: 'Ödeme Takibi', d: ['Ödendi İşaretleri'], alt: 'şirket ve tedarikçi listesi', sayfa: 'odemeler' }) }], 4), '', 'diger')], odemeModel, tb);
  }

  /* v81 (kullanıcı istedi: "gaz alışları ve satışları raporsal olsun"): kutu yerine rapor. Başta dönemin toplamları tek satırda, altında şirketlere
     göre tablo, yıllar ve aylar, en altta kırılımlar (kullanım amacı, tedarikçi; satışta tarife tipi, kar merkezi). Her tablonun kendi ayı ve
     Paylaş / Excel düğmesi vardır. */
  const ekran = (l) => bolum('Ayrıntılı ekranlar', '', altDug(l), '', 'ekran');
  function alis(kap) {
    const sag = K.sirketSec() + kdvDug() + birimSec(), var1 = tpl('alis', D.sec, L()).s !== null, br = birim();
    const tb = tabloKutu(() => { const kv = D.mt; return { r: 'alis', baslik: 'Gaz alışları', tur: kv === 'ayr' ? 'alis' : kv, ayr: kv === 'ayr' ? AYR : [], br: birim(), sag: K.seg('mt', KAYNAK, kv, 'Kaynak') }; });
    const oz1 = ozetKutu(() => {
      const l = L(), sec = D.sec, A = tpl('alis', sec, l), b = tpl('botas', sec, l), n = tpl('lng', sec, l), al = br === 't' ? 't' : 's', y = (v) => (v[al] === null ? '–' : al === 't' ? bt(mn(v.t)) : bs(mn(v.s))), py = (v) => (v[al] && A[al] ? `payı <b>${yz((v[al] / A[al]) * 100)}</b>` : 'bu dönemde yok'), gy = K.don() === 'ay' ? '' : gecen('alis', sec, l, al), gyA = gy ? `Geçen yıla göre <b>${gy}</b>` : kapsam('alis', l);
      return [{ ad: al === 't' ? 'Toplam ödenecek' : 'Toplam alış', rz: al === 't' ? kdvRz() : '', v: y(A), alt: gyA, git: al === 't' ? 'odeme' : 'alis:s' }, { ad: 'Botaş', v: y(b), alt: py(b), git: Y.grupMu(sec) ? `grup:botas|${sec}|${al}` : 'sirket:' + sec }, { ad: 'LNG / CNG', v: y(n), alt: py(n), git: 'lng' }]
        .concat(br === 'iki' ? [{ ad: 'Ödenecek', rz: kdvRz(), v: A.t === null ? '–' : bt(mn(A.t)), alt: 'fiyat farkı içinde', git: 'odeme' }] : []);
    });
    const kt = [oz1, raporKutu('sirket', 'Şirketlere Göre', 12, () => turListe('alis', birim())), tb,
      raporKutu('amac', 'Kullanım Amacına Göre', 6, () => { const { am, t } = amacTablo(); return am.length ? { ic: tabloHtml(t), model: tabloModel('Kullanım amacına göre Botaş alışı', `${K.donAd()} · ${Y.secAd(D.sec)}`, t) } : { ic: bos('Bu dönemde Botaş alışı yok', ''), model: () => null }; }),
      raporKutu('ted', 'LNG / CNG Tedarikçileri', 6, () => { const t = tedTablo(); return t.sat.length ? { ic: tabloHtml(t), model: tabloModel('LNG / CNG tedarikçileri', `${K.donAd()} · ${Y.secAd(D.sec)}`, t) } : { ic: bos('Bu dönemde LNG / CNG alışı yok', ''), model: () => null }; })];
    ciz(kap, sag, [ustBol(var1 ? kutuYeri('rapor', kt) : bos(K.donAd() + ' için alış verisi yok') + kutuYeri('rapor', [tb])),
      !var1 ? '' : ekran([sayfaDug('Botaş alışları, il il', 'botas', null, 'alev'), sayfaDug('LNG / CNG alışları, lokasyon lokasyon', 'cng', null, 'kamyon'), dg('Kullanım amacı, ay ay', 'data-yeski="kademe"', 'katman'), dg('Dönem karşılaştırma', 'data-yeski="donem"', 'liste')])], () => sirketModel('alis'), kt.slice(1));
  }

  /** Satış raporunun kırılımı: 'tt' tarife tipi, 'km' kar merkezi (en büyük 7'si, gerisi tek satırda) */
  function satisKirilim(alan, ad) {
    const X = GT.satis, br = D.birim, l = Y.satisGrup(D.sec, L(), alan).filter((x) => x.s), T = u.sum(l, (x) => x.s), TT = u.sum(l, (x) => x.t), yaz1 = (x) => (alan === 'km' ? X.kmAd(x.a).y : X.tarifeAd(x.a));
    const sira = l.sort((p, q) => q.s - p.s), bas = alan === 'km' && sira.length > 8 ? sira.slice(0, 7) : sira, son = sira.slice(bas.length), hs = (n, s, t, c) => ({ c, v: [n].concat(br === 't' ? [] : [mn(s), yz((s / T) * 100)], br === 's' ? [] : [t ? mn(t) : null], br === 't' ? [TT && t ? yz((t / TT) * 100) : null] : []) });
    const t = { kol: [{ ad }].concat(br === 't' ? [] : [{ ad: 'Satış', b: brm('Sm3'), s: 1, ana: 1 }, { ad: 'Pay', s: 1 }], br === 's' ? [] : [{ ad: 'Tutar + SKB', b: brm('TL'), s: 1, ek: 'KDV Hariç', ana: br === 't' }], br === 't' ? [{ ad: 'Pay', s: 1 }] : []),
      sat: bas.map((x) => hs(esc(yaz1(x)), x.s, x.t)).concat(son.length ? [hs(`Diğer ${son.length} kar merkezi`, u.sum(son, (x) => x.s), u.sum(son, (x) => x.t))] : [], l.length ? [hs('Toplam', T, TT, 'top')] : []) };
    return l.length ? { ic: tabloHtml(t), model: tabloModel(`Gaz satışı, ${ad.toLocaleLowerCase('tr')}`, `${K.donAd()} · ${Y.secAd(D.sec)}`, t) } : { ic: bos('Bu dönemin raporunda bu ayrıntı yok', 'Eski yılların kaynakları yalnız toplam gaz hacmini verir.'), model: () => null };
  }
  function satislar(kap) {
    const sag = K.sirketSec() + birimSec(), br = D.birim;
    if (satisYok()) { ciz(kap, '', [bolum('Gaz satışları', '', bos(SATIS_YOK(), K.satisDurum === 'bekle' ? 'Birkaç saniye sürer.' : 'Tahakkuk raporları müşteri bilgisi içerdiği için internete konmaz; bu sayfa masaüstü programda dolu açılır.'))]); return; }
    const var1 = !!Y.satisAyrinti(D.sec, L()).s;
    const tb = tabloKutu(() => { const kv = br === 's' ? 'satis' : D.ska; return { r: 'satislar', baslik: 'Satış', tur: kv, ayr: [], br, sag: br === 's' ? '' : K.seg('ska', SATIS_AYR, kv, 'Satış ayrımı') }; });
    const oz1 = ozetKutu(() => {
      const l = L(), sec = D.sec, v = Y.satisAyrinti(sec, l), g = gecen('satis', sec, l, 's'), gt = gecen('satis', sec, l, 't'), tl = (n) => (n ? bt(mn(n)) : '–'), yk = v.t ? '' : 'tutar raporda yok', git = Y.grupMu(sec) ? 'satis' : 'sirket:' + sec;
      return [br !== 't' && { ad: 'Satılan gaz', v: v.s ? bs(mn(v.s)) : '–', alt: g ? `Geçen yıla göre <b>${g}</b>` : kapsam('satis', l), git }].concat(br === 's' ? [] : [{ ad: 'Gaz tutarı', v: tl(v.tu), alt: yk || `payı <b>${yz((v.tu / v.t) * 100)}</b>`, git }, { ad: 'Sistem kullanım bedeli', v: tl(v.skb), alt: yk || `payı <b>${yz((v.skb / v.t) * 100)}</b>`, git }, { ad: 'Tutar + SKB', rz: kdvRz('satis'), v: tl(v.t), alt: yk || (gt ? `Geçen yıla göre <b>${gt}</b>` : ''), git }]).filter(Boolean);
    });
    const kt = [oz1, raporKutu('sirket', 'Şirketlere Göre', 12, () => turListe('satis', br)), tb, raporKutu('tt', 'Tarife Tipine Göre', 6, () => satisKirilim('tt', 'Tarife tipi')), raporKutu('km', 'Kar Merkezine Göre', 6, () => satisKirilim('km', 'Kar merkezi'))];
    ciz(kap, sag, [ustBol(var1 ? kutuYeri('rapor', kt) : bos(K.donAd() + ' için satış raporu yok') + kutuYeri('rapor', [tb])),
      !var1 ? '' : ekran([['ozet', 'cubuk', 'Şirketler'], ['km', 'hedef', 'Kar merkezleri'], ['hesap', 'liste', 'Ana hesaplar'], ['tt', 'katman', 'Tarife tipleri']].map(([s, ik, ad]) => sayfaDug(ad, 'satis', { sekme: s }, ik)))], () => sirketModel('satis'), kt.slice(1));
  }

  // ---------------- Fiyatlar ----------------
  /** Kullanım amacı × son 12 ay (seçili ay daha eskiyse o aya kadar 12 ay); telefonda yalnız seçili ay, kutu kutu */
  function fiyatListe() {
    const a = K.ay(), tum = K.aylar('fiyat'), s12 = tum.slice(-12), ayl = (s12.includes(a) ? s12 : tum.filter((x) => x <= a).slice(-12)).reverse(), tel = app.telefon, goster = tel ? [a] : ayl, th = (x) => (x === a ? ' class="sec"' : ''), ilk = Y.anaFiyat()[0];
    const hc = (v, d = 6) => (v === null || v === undefined ? '<span class="yok">–</span>' : u.fmt(v, d));
    return tel ? kutular(Y.fiyatAmac().map((x) => { const f = Y.fiyat(a, x.kat); return { kucuk: 1, ad: esc(x.ad), d: [f ? u.fmt(f.f, 6) : '–'], alt: f ? `ÖTV ile <b>${u.fmt(f.f + f.o, 6)}</b>` : '', git: 'amac:' + x.kat }; }), 2)
      : `<div class="y-mk"><div class="y-mat"><table class="y-m"><thead><tr><th class="ad" style="height:38px;padding-left:16px">Kullanım Amacı</th>${goster.map((x) => `<th${th(x)}><button type="button" data-yay="${x}">${u.ayKisa(x)}</button></th>`).join('')}</tr></thead><tbody>${Y.fiyatAmac().map((x) => `<tr><td class="ad"><button type="button" data-ygit="amac:${esc(x.kat)}">${esc(x.ad)}</button></td>${goster.map((m) => { const f = Y.fiyat(m, x.kat); return `<td${th(m)}>${f ? hc(f.f) + (f.iki ? `<span class="ik2">${hc(f.f2)}</span>` : '') : hc(null)}</td>`; }).join('')}</tr>`).join('')}
      <tr class="t"><td class="ad">ÖTV</td>${goster.map((m) => { const f = ilk && Y.fiyat(m, ilk.kat); return `<td${th(m)}>${hc(f && f.o, 4)}</td>`; }).join('')}</tr><tr class="g"><td class="ad"><button type="button" data-ygit="tufe">TÜFE, İki Ay Önceki</button></td>${goster.map((m) => { const t = Y.tufe(m); return `<td${th(m)}>${t.o === null ? hc(null) : yz(t.o * 100, 2)}</td>`; }).join('')}</tr></tbody></table></div><div class="y-not">TL/Sm3, ÖTV ve KDV hariç. TÜFE satırı o ayın hizmet fiyatına uygulanan orandır: ${K.ayT(a)} fiyatı = ${K.ayT(kay(a, -1))} hizmet fiyatı × (1 + ${K.ayT(kay(a, -2))} TÜFE).</div></div>`;
  }
  function fiyat(kap) {
    const a = K.ay(), tel = app.telefon, lok = Y.lokasyonlar('tum', a), mk = fiyatListe();
    const el = lok.filter((x) => x.v.manuel).length, ey = GT.tarife && GT.tarife.var && GT.tarife.var(), S = (sekme, o) => Object.assign({ sayfa: 'fiyatlar', hedef: { sekme } }, o);
    ciz(kap, '', [
      bolum('Botaş ve TÜFE', '', kutular(fiyatKutulari(), 4, 'fiyat:ust')), bolum('Botaş birim fiyatları', 'kullanım amacına göre', tel ? mk : K.izgara('fiyat:liste', [{ id: 'liste', k: 12, min: 6, ad: 'Botaş Birim Fiyatları', html: mk }]), dg('Botaş fiyat listesi', 'data-ysayfa="fiyatlar" data-yhedef="{&quot;sekme&quot;:&quot;botas&quot;}"'), 'liste'),
      bolum('Hizmet fiyatı, sistem kullanım bedeli ve geçmiş', '', kutular([{ ik: 'konum', ad: 'LNG / CNG hizmet fiyatı', d: [`${lok.length}<span class="y-b">lokasyon</span>`], alt: el ? `${el} tanesi elle, diğerleri TÜFE ile` : 'TÜFE ile güncellenir', git: 'hizmet' }, S('bedel', { id: 'bedel', ik: 'sinir', ad: 'Sistem kullanım bedeli', d: ['6<span class="y-b">kademe</span>'], alt: 'şirket şirket, 2005’ten bugüne' }), S('gecmis', { id: 'gecmis', ik: 'saat', ad: 'Botaş fiyat geçmişi', d: [ey ? '2005 – ' + yil(app.sonAy()) : 'Aç'], alt: 'yıl yıl bütün kullanım amaçları' }), { ik: 'yuzde', ad: 'TÜFE ve Yİ-ÜFE', d: ['1994 – ' + yil(app.sonAy())], alt: 'endeksler, karşılaştırma', sayfa: 'tufe' }, S('il', { id: 'il', kucuk: 1, ik: 'konum', ad: 'İl bazlı fiyatlar', d: ['Kademe Sınırı'], alt: 'il il konut limitleri' }), S('skbtum', { id: 'skbtum', kucuk: 1, ik: 'liste', ad: 'Bütün sistem kullanım bedelleri', d: ['Tek Liste'], alt: 'Excel’e aktarmak için' })], 4, 'fiyat:diger'), '', 'diger')], fiyatModel);
  }

  // ---------------- pencereler ----------------
  const tabloHtml = (t) => (app.telefon ? telTablo(t) : `<div class="y-mk"><div class="y-mat"><table class="y-t${t.ust ? ' ustlu' : ''}"><thead>${t.ust ? grupBas(t.kol.slice(1)) : ''}<tr>${t.kol.map((k) => `<th class="${k.s ? 's' : ''}${k.ana && t.ust ? ' ana' : ''}">${B(k.ad)}${k.b ? `<span class="y-b ${/Sm3/.test(k.b) ? 's' : /TL/.test(k.b) ? 't' : ''}">${k.b}${k.ek ? ` · ${k.ek}` : ''}</span>` : ''}</th>`).join('')}</tr></thead><tbody>${t.sat.map((r) => `<tr class="${r.c || ''}"${r.gr ? ` data-gr="${r.gr}"` : ''}${r.git ? ` data-y data-ygit="${esc(r.git)}" tabindex="0"` : ''}>${r.v.map((v, i) => `<td class="${t.kol[i].s ? 's' : ''}${t.kol[i].ana && t.ust ? ' ana' : ''}">${v === null || v === undefined ? '–' : v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${t.not ? `<div class="y-not">${t.not}</div>` : ''}</div>`);
  /** Telefonda tablo satırları liste olur: ad, altında iki bilgi, sağda ana rakam */
  function telTablo(t) {
    const aI = adI(t); let ai = t.kol.findIndex((k) => k.ana); if (ai < 0) ai = t.kol.length - 1;
    return `<div class="y-tl">${t.sat.map((r) => { const ara = t.kol.map((k, j) => (j <= aI || j === ai || k.gizTel || r.v[j] === null || r.v[j] === undefined || r.v[j] === '' ? '' : `${k.ad} ${r.v[j]}${k.b ? ' ' + k.b : ''}`)).filter(Boolean).slice(0, 2).join(' · '); return `<${r.git ? `button type="button" data-ygit="${esc(r.git)}"` : 'div'} class="${r.c ? 'kalin' : ''}"${r.gr ? ` data-gr="${r.gr}"` : ''}><span class="gad"><b>${r.v[aI]}</b>${ara ? `<small>${ara}</small>` : ''}</span><span class="deg"><b>${r.v[ai] === null || r.v[ai] === undefined ? '–' : r.v[ai]}</b> ${t.kol[ai].b || ''}</span></${r.git ? 'button' : 'div'}>`; }).join('')}</div>${t.not ? `<div class="y-not">${t.not}</div>` : ''}`;
  }
  /** Sütunların üst başlığı: solda "Gaz Hacmi", sağda "Tutar" (v81). kol[].bas; son: sondaki boş sütun sayısı */
  function grupBas(kol, son = 0) {
    const g = []; for (const k of kol) { const e = g[g.length - 1]; if (e && e.ad === (k.bas || '')) e.n++; else g.push({ ad: k.bas || '', n: 1 }); }
    return `<tr class="gb"><th></th>${g.map((x) => `<th colspan="${x.n}" class="${x.ad === 'Gaz Hacmi' ? 'gs' : x.ad === 'Tutar' ? 'gt1' : ''}">${x.ad ? `<span>${x.ad}</span>` : ''}</th>`).join('')}${son ? `<th colspan="${son}"></th>` : ''}</tr>`;
  }
  /** Alış, ödenecek ve satış pencerelerinin listesi (v79, kullanıcı istedi: "LNG / CNG ayrımı ve şirketler ayrı ayrı yazmasın, liste hâlinde gelsin;
      gruplar açılıp kapanabilsin, şirketler tıklanabilsin"). Grup başlığına basınca şirketleri kapanır, şirkete basınca ayrıntısı açılır.
      kol: [{ ad, kisa: telefondaki adı, b: birim, g: paylaşımda üst başlık, ana, f: seçim → yazı }], dolu: listede gösterilecek şirketler. Dönen { ic: HTML, model } */
  function liste(kol, { baslik, not = '', dolu = () => true, ust = false }) {
    const sec = D.sec, kapG = D.kapG, kod = (g) => Y.kodlar(g).filter((S) => dolu(S.k)), gl = sec === 'tum' ? Y.gruplar().filter((g) => kod(g.id).length) : [], v = (s) => kol.map((k) => k.f(s) || '–'), telV = app.telefon ? (s) => kol.map((k) => (k.gizTel ? '' : (k.tel || k.f)(s) || '')) : () => 0, sir = (S) => ({ kod: S.k, ad: S.ad, gr: Y.renk(S.k), v: v(S.k), tv: telV(S.k) });
    const R = (Y.grupMu(sec) ? [{ c: 'top', ad: Y.secAd(sec), v: v(sec), tv: telV(sec) }] : []).concat(sec === 'tum' ? gl.flatMap((g) => [{ c: 'ara', g: g.id, ad: g.ad, n: kod(g.id).length, gr: Y.renk(g.id), v: v(g.id), tv: telV(g.id) }].concat(kod(g.id).map((S) => Object.assign(sir(S), { ust: g.id })))) : kod(sec).map(sir));
    const gor = R.filter((r) => !r.ust || !kapG.includes(r.ust)), ka = gl.length > 1 && gl.every((g) => kapG.includes(g.id)), ai = Math.max(0, kol.findIndex((k) => k.ana)), kp = (r) => kapG.includes(r.g);
    const birimS = (b, ek) => (b ? `<span class="y-b ${/Sm3/.test(b) ? 's' : 't'}">${b}${ek ? ` · ${ek}` : ''}</span>` : ''), nt = not ? `<div class="y-not">${not}</div>` : '';
    const ic = app.telefon ? `<div class="y-tl y-lst">${gor.map((r) => { const x = r.g ? `button type="button" data-ykap="${r.g}" aria-expanded="${!kp(r)}"` : r.kod ? `button type="button" data-ygit="sirket:${r.kod}"` : 'div', ara = kol.map((k, i) => (i === ai || !r.tv[i] ? '' : `<span class="tk">${k.kisa || k.ad} ${r.tv[i]}</span>`)).filter(Boolean).slice(0, kol.some((k) => k.g === 'Botaş') ? 3 : 2).join(' · '); return `<${x} class="${r.c ? 'kalin' : ''}"${r.gr ? ` data-gr="${r.gr}"` : ''}>${r.g ? I('asagi', kp(r) ? 'kap' : '') : ''}<span class="gad"><b>${esc(r.ad)}</b>${ara ? `<small>${ara}</small>` : ''}</span><span class="deg"><b>${r.v[ai]}</b> ${kol[ai].b || ''}</span></${x.split(' ')[0]}>`; }).join('')}</div>${nt}`
      : `<div class="y-mk y-lst"><div class="y-mat"><table class="y-t"><thead>${ust ? grupBas(kol, 1) : ''}<tr><th>${gl.length > 1 ? `<button type="button" class="y-aykap" data-yis="grupKapat" aria-expanded="${!ka}">${I('asagi', ka ? 'kap' : '')}${ka ? 'Grupları Aç' : 'Grupları Kapat'}</button>` : 'Şirket'}</th>${kol.map((k) => `<th class="s${k.ana ? ' ana' : ''}">${B(k.ad)}${birimS(k.b, k.ek)}</th>`).join('')}<th></th></tr></thead><tbody>${gor.map((r) => `<tr class="${r.c || ''}"${r.gr ? ` data-gr="${r.gr}"` : ''}${r.g ? ` data-y data-ykap="${r.g}"` : r.kod ? ` data-y data-ygit="sirket:${r.kod}"` : ''}><td>${r.g ? `<button type="button" aria-expanded="${!kp(r)}" title="${kp(r) ? 'Şirketleri aç' : 'Şirketleri kapat'}">${I('asagi', kp(r) ? 'kap' : '')}${esc(r.ad)}<small>${r.n} şirket</small></button>` : r.kod ? `<button type="button"><span class="kod">${r.kod}</span>${esc(r.ad)}</button>` : esc(r.ad)}</td>${r.v.map((x, i) => `<td class="s${kol[i].ana ? ' ana' : ''}">${x}</td>`).join('')}<td class="gt">${r.kod ? I('sag') : ''}</td></tr>`).join('')}</tbody></table></div>${nt}</div>`;
    const model = () => ({ ust: 'Gaz Takip', baslik, alt: `${K.donAd()} · ${Y.secAd(sec)}`, bolumler: [{ kolonlar: [{ ad: 'Şirket', sol: true }].concat(kol.map((k) => ({ ad: k.ad + (k.ek ? ', ' + k.ek.replace('KDV H', 'KDV h').replace('KDV D', 'KDV d') : ''), grup: k.b ? (k.g ? k.g + ' · ' : '') + k.b : undefined, grupTur: k.b ? (/Sm3/.test(k.b) ? 'sm3' : 'tl') : undefined }))), satirlar: R.map((r) => ({ tip: { top: 'toplam', ara: 'grup' }[r.c] || (r.ust ? 'alt' : ''), gr: r.gr, h: [(r.kod ? r.kod + ' ' : '') + r.ad].concat(r.v.map(duz)) })) }], not: not ? duz(not) : undefined, dosya: `${baslik} ${K.donAd()}`.replace(/[·|/]/g, ' ') });
    return { ic, model };
  }
  /** tur: alis | botas | lng | satis; b: 's' yalnız Sm3, 't' yalnız TL, 'iki' ikisi. TL'de Botaş ödemesinin 18 / 25 taksitleri de sütundur.
      v81 (kullanıcı istedi: "LNG / CNG payı yer alsın, önceki aya göre gerek yok"): alışta şirketin kendi alışındaki LNG / CNG yüzdesi; önceki ay sütunu yok */
  function turListe(tur, b, o = {}) {
    const l = K.donAylar(), a = K.ay(), st = tur === 'satis', al = b === 't' ? 't' : 's', bS = brm('Sm3'), bT = brm('TL'), kol = [], z = (n) => (n ? mn(n) : null), T = tpl(tur, D.sec, l)[al], G = tpl('lng', D.sec, l)[al];
    const lp = (s) => { const g = tpl('lng', s, l)[al], n = tpl('alis', s, l)[al]; return g && n ? yz((g / n) * 100) : null; };
    const s1 = (ad, t, alan, br, g, ana, ek) => kol.push(Object.assign({ ad, b: br, g, ana, bas: alan === 's' ? 'Gaz Hacmi' : 'Tutar', f: (s) => z(tpl(t, s, l)[alan]) }, ek));
    const pay = () => { const bas = al === 's' ? 'Gaz Hacmi' : 'Tutar'; if (tur === 'alis' && G) kol.push({ ad: 'LNG / CNG Payı', bas, gizTel: 1, f: lp }); kol.push({ ad: 'Toplamdaki Payı', kisa: 'Toplamdaki payı', bas, f: (s) => { const n = tpl(tur, s, l)[al]; return n && T ? yz((n / T) * 100) : null; } }); };
    const lngEk = { tel: (s) => { const v = z(tpl('lng', s, l)[al]); return v && `${v} (${lp(s)})`; } }, kdv = { ek: B(kdvAd()) };
    if (tur === 'alis') {
      if (b !== 't') { s1('Botaş', 'botas', 's', bS, 'Gaz hacmi'); s1('LNG / CNG', 'lng', 's', bS, 'Gaz hacmi', 0, lngEk); s1('Toplam Alış', 'alis', 's', bS, 'Gaz hacmi', 1); pay(); }
      if (b === 't') taksit(a).forEach((x, i) => s1(`${tkGun(x)} %${Math.round(x.oran * 100)}`, 'tk' + i, 't', bT, 'Botaş', 0, { kisa: tkGun(x) }));
      if (b !== 's') { s1(b === 't' ? 'Botaş Toplamı' : 'Botaş', 'botas', 't', bT, b === 't' ? 'Botaş' : 'Ödenecek', 0, b === 't' ? { gizTel: 1 } : {}); s1('LNG / CNG', 'lng', 't', bT, 'Ödenecek', 0, b === 't' ? lngEk : {}); s1('Ödenecek', 'alis', 't', bT, 'Ödenecek', b === 't', kdv); if (b === 't') pay(); }
    } else if (st) {
      const sa = (ad, k, br, g, ana, ek) => kol.push(Object.assign({ ad, b: br, g, ana, bas: k === 's' ? 'Gaz Hacmi' : 'Tutar', f: (s) => z(Y.satisAyrinti(s, l)[k]) }, ek));
      if (b !== 't') { sa('Satılan Gaz', 's', bS, 'Gaz hacmi', 1); pay(); } if (b !== 's') { sa('Gaz Tutarı', 'tu', bT, 'Satış'); sa('SKB', 'skb', bT, 'Satış'); sa('Tutar + SKB', 't', bT, 'Satış', b === 't', { ek: 'KDV Hariç' }); if (b === 't') pay(); }
    } else { if (b !== 't') { s1('Alış', tur, 's', bS, 'Gaz hacmi', 1); pay(); } if (b !== 's') { s1('Ödenecek', tur, 't', bT, 'Tutar', b === 't', kdv); if (b === 't') pay(); } }
    const dk = (s) => gecen(tur, s, l, al); // geçen yılın aynı ayları: satışta ve bir aydan uzun sürede
    if ((st || K.don() !== 'ay') && kol.length < 8 && Y.kodlar(D.sec).some((S) => dk(S.k))) kol.push({ ad: 'Geçen Yıla Göre', bas: '', f: dk });
    const not = [st ? (b === 's' ? '' : 'KDV hariç. Yalova ve Çorlu’nun tutarı yalnız Haziran 2024 – Şubat 2025 raporlarında var.') : b === 's' ? '' : `${kdvAd()}, fiyat farkı içinde.`, tur === 'alis' && G ? 'LNG / CNG payı, satırın kendi alışı içindeki paydır.' : ''].filter(Boolean).join(' ');
    return liste(kol, Object.assign({ baslik: { alis: b === 't' ? 'Ödenecek' : 'Gaz alışı', botas: 'Botaş alışı', lng: 'LNG / CNG', satis: 'Gaz satışı' }[tur], not, ust: b === 'iki' }, o));
  }
  const duz = (v) => String(v === null || v === undefined ? '–' : v).replace(/<[^>]+>/g, '');
  const adI = (t) => (t.kol[0].ad === 'Şk' ? 1 : 0);
  const tabloModel = (ad, alt, t) => () => ({ ust: 'Gaz Takip', baslik: ad, alt, bolumler: [{ kolonlar: t.kol.map((k, i) => { const b = (k.b && i && k.b) || k.gb || ''; return { ad: k.ad + (k.ek ? `, ${k.ek.replace('KDV H', 'KDV h').replace('KDV D', 'KDV d')}` : ''), sol: !k.s, grup: b || undefined, grupTur: /Sm3/.test(b) ? 'sm3' : /TL/.test(b) ? 'tl' : undefined }; }), satirlar: t.sat.map((r) => ({ tip: { top: 'toplam', ara: 'grup' }[r.c] || '', gr: r.gr, h: r.v.map(duz) })) }], not: t.not ? duz(t.not) : undefined, dosya: `${ad} ${alt}`.replace(/[·|/]/g, ' ') });
  const altDug = (l) => { const x = l.filter(Boolean); return x.length ? `<div class="y-altdug">${x.join('')}</div>` : ''; };
  const sayfaDug = (ad, s, hd, ik) => dg(ad, `data-ysayfa="${s}"${hd ? ` data-yhedef="${esc(JSON.stringify(hd))}"` : ''}`, ik);
  const girNot = (k) => (app.telSalt || !GT.yetki.gor('veri') ? '' : `<div class="y-kural" style="margin:16px 0 0">${I('kalem')}<span>Bu rakamlar <b>Veri › ${k}</b> kutusundan girilir.</span></div>`);

  /** Botaş alışı, kullanım amacına göre: pencerede ve Gaz Alışları raporunda aynı tablo */
  function amacTablo() {
    const am = Y.amaclar(D.sec, K.donAylar()), T = u.sum(am, (x) => x.s), n = (v) => mn(v);
    return { am, T, t: { kol: [{ ad: 'Kullanım amacı' }, { ad: 'Tip' }, { ad: 'Alış', b: brm('Sm3'), s: 1, ana: 1 }, { ad: 'Pay', s: 1 }, { ad: 'Matrah', b: brm('TL'), s: 1 }], sat: am.map((x) => ({ v: [esc(x.ad), esc(x.tip), n(x.s), yz((x.s / T) * 100), n(x.t)] })).concat(am.length ? [{ c: 'top', v: ['Toplam', '', n(T), '%100', n(u.sum(am, (x) => x.t))] }] : []), not: 'Botaş dönem faturaları, KDV hariç. Taşıma ve LNG / CNG içinde yok.' } };
  }
  /** LNG / CNG alışı, tedarikçiye göre */
  function tedTablo() {
    const k = kdvK('lng'), v = Y.tedarikci(D.sec, K.donAylar()), T = u.sum(v, (x) => x.s), ek = B(kdvAd()), tl = { b: brm('TL'), s: 1 }, sat = v.filter((x) => x.s || x.d || x.f).map((x) => ({ v: [esc(x.ad), esc(x.gaz), mn(x.s), T ? yz((x.s / T) * 100) : null, mn(x.d * k), mn(x.f * k), mn((x.d + x.f) * k)] })), z = (f) => mn(u.sum(v, f));
    if (sat.length) sat.push({ c: 'top', v: ['Toplam', '', z((x) => x.s), '%100', z((x) => x.d * k), z((x) => x.f * k), z((x) => (x.d + x.f) * k)] });
    return { kol: [{ ad: 'Tedarikçi' }, { ad: 'Gaz' }, { ad: 'Alış', b: brm('Sm3'), s: 1 }, { ad: 'Pay', s: 1 }, { ad: 'Dönem faturası', ...tl, gizTel: 1 }, { ad: 'Fiyat farkı', ...tl, gizTel: 1 }, { ad: 'Ödenecek', ...tl, ana: 1, ek }], sat, not: kdvAd() + '.' };
  }
  N.pencere = function (g) {
    const i = g.indexOf(':'), id = i < 0 ? g : g.slice(0, i), arg = i < 0 ? '' : g.slice(i + 1), l = K.donAylar(), sec = D.sec, a = K.ay(), donem = K.donAd(), alt0 = `${donem} · ${Y.secAd(sec)}`;
    const st = (ad, d, alt, o) => Object.assign({ kucuk: 1, ad, d: [].concat(d), alt }, o), ara = (ad) => `<div class="y-bol"><h2>${B(ad)}</h2></div>`, secA = Y.secAd(sec), kt = (l1, n, k = 'ust') => kutular(l1, n, `p-${id}:${k}`);
    if (id === 'grup') {
      const [tur, gr, b0] = arg.split('|'), b = b0 || birim(); if (!Y.grupMu(gr) && !Y.sirket(gr)) return null;
      return K.secIle(gr, () => { const L1 = turListe(tur, b); return { r: tur === 'satis' ? 'satislar' : b0 === 't' ? 'odeme' : 'alis', gr: Y.renk(gr), rz: b === 's' ? '' : kdvRz(tur), ad: Y.secAd(gr), alt: { satis: 'Gaz satışı', botas: 'Botaş alışı', lng: 'LNG / CNG alışı', alis: b === 't' ? 'Ödenecek' : b === 's' ? 'Gaz alışı' : 'Alış ve ödenecek' }[tur], model: L1.model, ic: L1.ic + (tur === 'botas' ? altDug([sayfaDug('Botaş alışları ekranı', 'botas', null, 'alev')]) : '') }; });
    }
    if (id === 'sirket') {
      const S = Y.sirket(arg); if (!S) return null;
      const A = tpl('alis', arg, l), b = tpl('botas', arg, l), n = tpl('lng', arg, l), sy = satisYok(), z = sy ? {} : tpl('satis', arg, l), x0 = sy ? {} : Y.satisAyrinti(arg, l), ps = (v, T) => (v && T ? yz((v / T) * 100) : '–'), grAd = (Y.gruplar().find((g) => g.id === 'g:' + S.g) || { ad: S.g }).ad;
      const ays = K.aylar('ana').filter((x) => +yil(x) >= Math.min(yil(a) - 1, yil(l[0] || a))).reverse(), secl = new Set(l), hc = 'Gaz Hacmi', tt = 'Tutar', gs = { b: 'Sm3', s: 1, bas: hc }, gt = { b: 'TL', s: 1, bas: tt };
      const t = { ust: 1, kol: [{ ad: 'Ay' }, { ad: 'Botaş alışı', ...gs, gizTel: 1 }, { ad: 'LNG / CNG alışı', ...gs, gizTel: 1 }, { ad: 'Toplam alış', ...gs }, { ad: 'LNG / CNG payı', s: 1, bas: hc, gb: 'Sm3' }].concat(sy ? [] : [{ ad: 'Satış', ...gs }], [{ ad: 'Ödenecek', ...gt, ana: 1, ek: B(kdvAd()) }], sy ? [] : [{ ad: 'Tutar + SKB', ...gt, ek: 'KDV Hariç' }]),
        sat: ays.map((x) => { const p = tpl('botas', arg, x), r = tpl('lng', arg, x), q = tpl('satis', arg, x), T = tpl('alis', arg, x), v = (k) => (k === null ? null : T0(k)); return { c: secl.has(x) ? 'ara' : '', v: [ayAd(x), v(p.s), r.s ? T0(r.s) : null, v(T.s), r.s && T.s ? yz((r.s / T.s) * 100) : null].concat(sy ? [] : [v(q.s)], [v(T.t)], sy ? [] : [v(q.t)]) }; }), not: `Ödenecek ${kdvAd()}, fiyat farkı içinde; satış KDV hariç. Seçili dönem koyu zeminli.` };
      const uzunMu = K.don() !== 'ay', alisB = cift({ r: 'alis', sol: { ad: 'Gaz alışı', v: A.s === null ? '–' : bs(mn(A.s)), alt: A.s === null ? 'bu dönemde alış yok' : uzunMu ? kiyas('alis', arg, 's') : '' }, sag: { ad: 'Ödenecek', rz: kdvRz(), v: A.t === null ? '–' : bt(mn(A.t)), alt: A.t === null ? '' : 'fiyat farkı içinde' }, sat: A.s === null ? [] : [['Botaş', mn(b.s), ps(b.s, A.s), mn(b.t)]].concat(b.t ? taksit(a).map((k, i) => [`${uzunMu ? 'Ayın ' + tkGun(k) : tkGun(k)} ödenecek`, '', '%' + Math.round(k.oran * 100), mn(tpl('tk' + i, arg, l).t), 'alt']) : [], [n.s || n.t ? ['LNG / CNG', mn(n.s), ps(n.s, A.s), mn(n.t)] : ['LNG / CNG', '–', '–', '–']]) });
      const tt4 = sy ? [] : Y.satisGrup(arg, l, 'tt').filter((x) => x.s).sort((p, q) => q.s - p.s).slice(0, 4); // satışın tarife tipleri
      const satisB = cift({ r: 'satislar', sol: { ad: 'Gaz satışı', v: sy || z.s === null ? '–' : bs(mn(z.s)), alt: sy ? SATIS_YOK() : z.s === null ? 'bu dönemde rapor yok' : kiyas('satis', arg, 's') }, sag: { ad: 'Tutar + SKB', rz: kdvRz('satis'), v: x0.t ? bt(mn(x0.t)) : '–', alt: z.s && !x0.t ? 'tutar raporda yok' : x0.t ? `gaz tutarı <b>${mn(x0.tu)}</b> · SKB <b>${mn(x0.skb)}</b>` : '' }, sat: tt4.length ? tt4.map((x) => [GT.satis.tarifeAd(x.a), mn(x.s), ps(x.s, z.s), x.t ? mn(x.t) : '–']) : x0.t ? [['Gaz tutarı', '', ps(x0.tu, x0.t), mn(x0.tu)], ['Sistem kullanım bedeli', '', ps(x0.skb, x0.t), mn(x0.skb)]] : [] });
      return { gr: Y.renk(arg), kim: { kod: S.k, ad: S.ad }, ad: `${S.k} ${S.ad}`, alt: grAd + (S.il.length > 1 ? ` · ${S.il.join(' ve ')}` : ''), model: tabloModel(`${S.k} ${S.ad}`, donem, t),
        ic: K.izgara('p-sirket:cift', [{ id: 'alis', k: 6, min: 4, ad: 'Gaz Alışı', html: alisB }, { id: 'satis', k: 6, min: 4, ad: 'Gaz Satışı', html: satisB }])
          + altDug(S.il.map((x) => sayfaDug(`${esc(x)} Botaş alışı`, 'botas', { sekme: 'sirket', sirket: x }, 'alev')).concat(S.il.map((x) => n.s && sayfaDug(`${esc(x)} LNG / CNG`, 'cng', { sirket: x }, 'kamyon')), [!sy && sayfaDug('Satış ayrıntısı', 'satis', { kod: S.k, grup: '' }, 'cubuk')])) + ara('Ay ay') + tabloHtml(t) };
    }
    if (id === 'alis') { const L1 = turListe('alis', arg || birim()); return { r: 'alis', ad: 'Gaz alışı', alt: secA, rz: (arg || birim()) === 's' ? '' : kdvRz(), model: L1.model, ic: L1.ic + altDug([dg('LNG / CNG tedarikçileri', 'data-ygit="lng"', 'kamyon'), sayfaDug('Gaz alışları sayfası', 'alis', null, 'alev')]) }; }
    if (id === 'odeme') { const L1 = turListe('alis', 't'); return { r: 'odeme', ad: 'Ödenecek', alt: secA, rz: kdvRz(), model: L1.model, ic: L1.ic + altDug([dg('LNG / CNG tedarikçileri', 'data-ygit="lng"', 'kamyon'), sayfaDug('Ödeme işaretleri', 'odemeler', null, 'onay'), dg('Önceki aylarla karşılaştır', 'data-yeski="odeme"', 'saat')]) }; }
    if (id === 'satis') { const L1 = turListe('satis', arg || birim()); return { r: 'satislar', ad: 'Gaz satışı', alt: secA, rz: (arg || birim()) === 's' ? '' : kdvRz('satis'), model: L1.model, ic: L1.ic + altDug([sayfaDug('Satış ayrıntısı ekranı', 'satis', null, 'cubuk')]) }; }
    if (id === 'hizli') return { r: 'fiyat', sade: 1, ad: 'Birim fiyatlar ve TÜFE', alt: 'TL/Sm3, KDV hariç', model: fiyatModel, ic: kt(fiyatKutulari(), 4) + ara('Botaş birim fiyatları') + fiyatListe() + altDug([dg('LNG / CNG hizmet fiyatı', 'data-ygit="hizmet"', 'konum'), sayfaDug('Fiyatlar sayfası', 'fiyat', null, 'etiket')]) };
    if (id === 'lng') {
      const t = tedTablo();
      return { r: 'alis', ad: 'LNG / CNG', alt: secA, rz: kdvRz(), model: tabloModel('LNG / CNG tedarikçileri', alt0, t), ic: kt([st('Alış', yaz(tpl('lng', sec, l), 'iki'), kiyas('lng', sec))], 1) + altDug([sayfaDug('LNG / CNG alışları ekranı', 'cng', null, 'kamyon'), dg('Tedarikçi, il ve lokasyon ağacı', 'data-yeski="tedarikci"', 'liste')]) + ara('Tedarikçiler') + tabloHtml(t) + ara('Şirketler') + turListe('lng', birim(), { dolu: (k) => !!(tpl('lng', k, l).s || tpl('lng', k, l).t) }).ic };
    }
    if (id === 'kullanim') {
      const { am, T, t } = amacTablo();
      return { r: 'alis', ad: 'Kullanım amacına göre', alt: secA + ' · Botaş', model: tabloModel('Kullanım amacına göre Botaş alışı', alt0, t), ic: kt(am.slice(0, 6).map((x) => st(esc(x.ad), bs(mn(x.s)), `payı <b>${yz((x.s / T) * 100)}</b>`, { oran: (x.s / T) * 100 })), 3) + altDug([dg('Ay ay, grup ve şirket seçerek', 'data-yeski="kademe"', 'katman')]) + ara('Tablo') + tabloHtml(t) };
    }
    if (id === 'fiyatlar') return { r: 'fiyat', sade: 1, ad: 'Botaş birim fiyatları', alt: 'TL/Sm3', model: fiyatModel, ic: kt(Y.fiyatAmac().map((x) => { const f = Y.fiyat(a, x.kat); return st(esc(x.ad), f ? u.fmt(f.f, 6) : '–', f ? `ÖTV ile <b>${u.fmt(f.f + f.o, 6)}</b>` : '', { git: 'amac:' + x.kat }); }), 4) + girNot('Botaş birim fiyatları') };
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
      return { r: 'fiyat', sade: 1, ad: 'LNG / CNG hizmet fiyatı', alt: 'TL/Sm3, KDV hariç', model: tabloModel('LNG / CNG hizmet fiyatı', ayAd(a), t), ic: altDug([dg('Yıl yıl, il ve lokasyon ağacı', 'data-yeski="hizmet"', 'liste')]) + tabloHtml(t) + girNot('LNG / CNG hizmet fiyatı') };
    }
    if (id === 'fark') {
      const k = kdvK('alis'), grl = sec === 'tum' ? Y.gruplar().map((x) => [x.ad, x.id]) : [[Y.secAd(sec), sec]], top = (s) => l.reduce((r, x) => { const f = Y.fark(s, x); for (const z in f) r[z] = (r[z] || 0) + f[z] * k; return r; }, {}), T = top(sec), rv = u.sum(l, (x) => Y.revize(sec, x).n), rt = u.sum(l, (x) => Y.revize(sec, x).t);
      const t = { kol: [{ ad: 'Kalem' }, { ad: 'Dönem faturası', b: 'TL', s: 1 }, { ad: 'Fiyat farkı', b: 'TL', s: 1 }, { ad: 'Ödenecek', b: 'TL', s: 1, ana: 1 }], sat: grl.map(([ad, s]) => { const f = top(s); return { gr: Y.renk(s), v: ['Botaş · ' + esc(ad), T0(f.bd), T0(f.bf), T0(f.bd + f.bf)] }; }).concat([{ v: ['LNG / CNG', T0(T.ld), T0(T.lf), T0(T.ld + T.lf)] }, { c: 'top', v: ['Toplam', T0(T.bd + T.ld), T0(T.f), T0(T.bd + T.ld + T.f)] }]), not: `${kdvAd()}. Revize: ${u.fmt(rv, 0)} kayıt, ${T0(rt)} TL (KDV hariç).` };
      return { r: 'odeme', ad: 'Fiyat farkı', alt: secA, rz: kdvRz(), model: tabloModel('Fiyat farkı', alt0, t), ic: kt([st('Toplam', bt(mn(T.f)), kdvAd()), st('Botaş', bt(mn(T.bf))), st('LNG / CNG', bt(mn(T.lf)))], 3) + altDug([sayfaDug('Revize kayıtları', 'revize', null, 'revize'), dg('Önceki aylarla karşılaştır', 'data-yeski="odeme"', 'saat')]) + '<div style="height:16px"></div>' + tabloHtml(t) };
    }
    if (id === 'kapanis') { const kg = arg || sec, k = Y.kapanis(kg, a); return { r: 'raporlar', sade: 1, gr: Y.renk(kg), bl: 'fiyat', ad: 'Kapanış takip', alt: `${Y.secAd(kg)} · ${k.dolu} / ${k.toplam} kutucuk`, ic: kt([...k.il].map(([ad, v]) => { const o = (v.dolu / v.toplam) * 100; return st(ad === '*' ? 'Genel' : esc(ad), '%' + Math.round(o), v.dolu === v.toplam ? 'tamam' : `${v.toplam - v.dolu} iş kaldı`, { r: v.dolu === v.toplam ? 'odeme' : 'raporlar', oran: o }); }), 4) + altDug([sayfaDug('Kapanış Takip sayfası', 'takip', null, 'onay')]) }; }
    if (id === 'ozet') {
      const p = tpl('alis', sec, l), s = tpl('satis', sec, l), sa = !satisYok(), tk = taksit(a);
      return { r: 'raporlar', ad: 'Yönetici özeti', alt: secA, model: () => sirketModel('iki'), ic: `<div class="y-a4"><h4>Gaz ${sa ? 'alış ve satış' : 'alış'} özeti</h4><div class="tr">${esc(Y.secAd(sec))} · ${donem}</div><div class="r4"><div><span>Alış · ${brm('Sm3')}</span><b>${mn(p.s)}</b></div><div><span>Ödenecek · ${brm('TL')}</span><b>${mn(p.t)}</b></div>${sa ? `<div><span>Satış · ${brm('Sm3')}</span><b>${mn(s.s)}</b></div><div><span>Tutar + SKB · ${brm('TL')}</span><b>${mn(s.t)}</b></div>` : ''}</div>${K.don() === 'ay' && p.t ? `<p>Botaş ödemesi: ${tk.map((x, j) => `${x.ad} ${mn(tpl('tk' + j, sec, l).t)} ${brm('TL')}`).join(', ')}. LNG / CNG: ${mn(tpl('lng', sec, l).t)} ${brm('TL')}. Tutarlar ${kdvAd()}.</p>` : ''}
        <table><tr><th>Şirket</th><th>Alış ${brm('Sm3')}</th><th>Ödenecek ${brm('TL')}</th>${sa ? `<th>Satış ${brm('Sm3')}</th><th>Tutar + SKB ${brm('TL')}</th>` : ''}</tr>${Y.kodlar(sec).map((S) => { const x = tpl('alis', S.k, l), z = tpl('satis', S.k, l); return `<tr data-gr="${Y.renk(S.k)}"><td>${S.k} ${esc(S.ad)}</td><td>${mn(x.s)}</td><td>${mn(x.t)}</td>${sa ? `<td>${mn(z.s)}</td><td>${mn(z.t)}</td>` : ''}</tr>`; }).join('')}<tr class="t"><td>Toplam</td><td>${mn(p.s)}</td><td>${mn(p.t)}</td>${sa ? `<td>${mn(s.s)}</td><td>${mn(s.t)}</td>` : ''}</tr></table></div>${altDug([sayfaDug('Ayrıntılı aylık rapor ve sunum', 'rapor', null, 'sunum')])}` };
    }
    return null;
  };

  /** Eski programın karşılaştırma pencereleri (js/views/panel.js): sütun ekleme, dönem ve grup seçimi, aylar matrisi */
  N.eski = function (id) {
    const a = app.ay, P = GT.kutuDuzen, l0 = K.donAylar().filter((x) => Y.aylar('alis').includes(x)), l = l0.length ? l0 : [a], son = l[l.length - 1], y = l.length === 1 ? null : yil(son); // eski pencereler (ay, yıl ya da null, aylar) ister
    ({ odeme: () => P.odemePencere('botas', son, y, l, true), kademe: () => P.kademePencere(son, y, l, true), trend: () => P.trendPencere(son, y, l, true), tedarikci: () => P.tedarikciPencere(son, y, l, true), hizmet: () => P.hizmetPencere(GT.store.aylar().includes(K.ay()) ? K.ay() : a), donem: () => P.donemPencere('toplam', a, { y: yil(son), n: '1', aylar: l, kdv: D.kdv }) }[id] || (() => {}))();
  };

  const sayfa = (f) => ({ ciz: (kap) => { K.ayUydur(); f(kap); } });
  Object.assign(GT.sayfalar, { ana: sayfa(ana), odeme: sayfa(odeme), alis: sayfa(alis), satislar: sayfa(satislar), fiyat: sayfa(fiyat) });
  /** Aynı parçalarla yazılan öteki sayfalar için (js/views/yeni-rapor.js, yeni-ayar.js) */
  N.ortak = { tpl, mn, brm, bs, bt, yz, T0, deg, kdvAd, kdvDug, birimSec, satisYok, SATIS_YOK, gecenYil, kapsam, kutuYeri, ustBol, ciz, dg, altDug, sayfaDug, sirketModel, sayfa };
})();
