/* Gaz Takip Programı - Botaş satışları: veri (v49, kullanıcı istedi)
   Kaynak: "TAHAKKUK RAPORLARI" klasöründeki aylık SAP tahakkuk raporları (şirket kodu başına bir Excel, 2017'den bugüne).
   Yalova (7200) ve Çorlu (7100) ayrı düzende: fatura listesi (bütün kırılımlar) ya da yalnız Sm3 yazan aylık özet; 2024'ten bugüne.
   Tahakkuk raporu olmayan eski aylar (2004 – Nisan 2017) yıl sonu gaz icmallerinden, yeni yılların düzenine çevrilmiş (v50);
   tutarları (yalnız şirket toplamı) o ayın fatura listelerinden, bulunabilen aylarda (v51, veri/_kaynak-satis/eski-tutar.json).
   Boş tarife tipi ve hesap sınıfı Konut, boş ana hesap 1. kademe (kullanıcı kuralı; veri/_kaynak-satis/uret.js, KURAL).
   Raporları veri/_kaynak-satis/guncelle.js okur, toplamları veri/satis.js dosyasına yazar. Dosya yalnız bu bilgisayardadır:
   içinde 2. Kademe ve Taşıma abonelerinin adı olduğu için senkrona (GitHub, telefon) ve kod deposuna girmez.

   window.GT_SATIS = { surum, kod: ['2000'…], bas: { 7100: '2024-01' } (raporu bu aydan önce aranmayan şirket),
     ilk: { 2000: '2006-12' } (Enerya şirketinin icmaldeki ilk ayı), eskiAd: { 2000: [2016, 'Kentgaz Denizli'] } (icmal başlığındaki ad, son yılı), sz: { km, ah, sah, hs, tt: [ad…], kisi: [[sözleşme, ad, soyad]…] },
     ay: { '2026-11': { '2000': { s: [satır, Sm3, Tutar, SKB Tutar], km|ah|sah|hs|tt: [no, satır, Sm3, Tutar, SKB, …],
           gun: [[gün, satır, Sm3, Tutar, SKB, [tarife no, Sm3, …]]], det: [tarife, kişi, hs, km, Sm3, Tutar, SKB, …],
           f: rapor dosyası, t: kaydedilme, yarim: ay sonuna gitmeyen raporda son belge tarihi,
           oz: 1 → kaynak yalnız Sm3 veriyor (TL, hesap, sınıf, gün, abone yok), sh: 1 → SKB payı tarifeden hesaplandı, ic: 1 → gaz icmalinden (oz ile birlikte),
           ft: 1 → eski ayın TL'si o ayın fatura listelerinden, yalnız s'de (v51) } } } } */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const X = (GT.satis = {});
  let veri = null, bekleyen = null;
  X.var = () => !!veri;
  X.veri = () => veri;
  /** Veri dosyası sayfa ilk açıldığında okunur (açılışı yavaşlatmasın). Yoksa (telefon, internet sitesi) false */
  X.getir = function () {
    if (veri) return Promise.resolve(true);
    if (!GT.tarife.yerel()) return Promise.resolve(false);
    if (bekleyen) return bekleyen;
    bekleyen = new Promise((coz) => {
      const s = document.createElement('script');
      const bitti = () => {
        clearTimeout(z); s.remove();
        const v = window.GT_SATIS; delete window.GT_SATIS;
        if (v && v.ay && v.sz) veri = v;
        // kar merkezi adları ayrı dosyadadır; okunamazsa yalnız kodlar görünür
        GT.km.getir().then(() => { bekleyen = null; coz(!!veri); });
      };
      const z = setTimeout(bitti, 60000);
      s.onload = bitti; s.onerror = bitti;
      s.src = '../veri/satis.js?t=' + Date.now();
      document.head.appendChild(s);
    });
    return bekleyen;
  };

  // ---------------------------------------------------------------------
  //  Adlar
  // ---------------------------------------------------------------------
  /** Şirket kodu → programdaki ad(lar): 3200 → "Nevşehir-Niğde" */
  X.sirketAd = (kod) => {
    const l = ((GT.S.ana && GT.S.ana.sirketler) || []).filter((s) => String(s.sk) === String(kod)).map((s) => s.ad);
    return l.join('-') || String(kod);
  };
  /** Botaş Alışları'ndaki grup başlıklarıyla aynı kural: grubu boş ya da "Diğer" olan şirket Büyük Marmara'dır */
  X.sirketGrup = (kod) => { const s = ((GT.S.ana && GT.S.ana.sirketler) || []).find((x) => String(x.sk) === String(kod)); return s && s.grup && s.grup !== 'Diğer' ? s.grup : 'Büyük Marmara'; };
  X.gruplar = () => [...new Set(veri.kod.map(X.sirketGrup))];
  X.sirketRenk = (kod) => { const s = ((GT.S.ana && GT.S.ana.sirketler) || []).find((x) => String(x.sk) === String(kod)); return s ? u.sirketRenk(s.ad) : '#5E6E87'; };
  const TT = { 'KNT-EVSEL': 'Konut', MALHIZMET1: '1. Kademe', MALHIZMET2: '2. Kademe', TASIMA: 'Taşıma' };
  /** Ayarlar › Satış Veri Grupları'nda verilen ad (ana.satisAd = { tt, hs: { rapordaki yazı: ad } }); yoksa '' */
  const verilen = (alan, k) => (((GT.S.ana || {}).satisAd || {})[alan] || {})[k] || '';
  X.tarifeAd = (t) => verilen('tt', t) || TT[t] || t || '(boş)';
  X.tarifeOz = (t) => TT[t] || t;
  X.sinifAd = (s) => verilen('hs', s) || s;
  /** Bir sütundaki gruplar: [{ k: rapordaki yazı, ilk, son: ay, ay: kaç ayda var }]. alan: tt | hs | ah | sah | km */
  let grupBellek = {};
  X.gruplarAlan = (alan) => {
    if (!veri) return [];
    if (grupBellek.v !== veri) grupBellek = { v: veri };
    if (grupBellek[alan]) return grupBellek[alan];
    const m = new Map();
    for (const a of Object.keys(veri.ay).sort()) {
      const var1 = new Set();
      for (const d of Object.values(veri.ay[a])) { const l = d[alan] || []; for (let i = 0; i < l.length; i += 5) var1.add(veri.sz[alan][l[i]]); }
      for (const k of var1) { if (!k) continue; const x = m.get(k); if (x) { x.son = a; x.ay++; } else m.set(k, { k, ilk: a, son: a, ay: 1 }); }
    }
    return (grupBellek[alan] = [...m.values()]);
  };
  /** Kar merkezi: { y: ad, k: kod } */
  X.kmAd = (km) => {
    const a = /^\d+$/.test(km) ? GT.km.ad(km) : '';
    return a ? { y: a, k: km } : { y: km || '(boş)', k: '' };
  };
  /** Yalova ve Çorlu: raporları ayrı düzende */
  X.marmara = (kod) => !!(veri.bas || {})[kod];
  /** Şirketin kaynaklardaki ilk ayı; bundan öncesi "eksik" sayılmaz */
  X.ilkAy = (kod) => (veri.bas || {})[kod] || (veri.ilk || {})[kod] || '';
  X.TARIFE = Object.keys(TT);
  /** 6000 + 1 gaz satışı | 2 SKB | 3 taşıma + EPDK kademesi (01-06) + abone türü (raporun HBK sütunundaki harf: M, T, S, O, E) */
  const TUR = { 1: 'konut', 2: 'ticarethane', 3: 'sanayi', 4: 'OSB', 5: 'elektrik' };
  /** EPDK kademesi: '6000103020' → 3 */
  X.hesapKademe = (h) => { const m = /^6000[123]0([1-9])0\d0$/.exec(h || ''); return m ? +m[1] : 0; };
  X.hesapTur = (h) => { const m = /^6000([123])0[1-9]0([1-5])0$/.exec(h || ''); return m ? (m[1] === '3' ? 'taşıma' : TUR[m[2]]) : ''; };
  X.hesapAd = (h) => {
    const m = /^6000([123])0([1-9])0([1-5])0$/.exec(h || '');
    return m ? `${m[2]}. kademe · ${m[1] === '3' ? 'taşıma' : TUR[m[3]]}` : '';
  };
  /** Raporda kurumların adı ikiye bölünüp "soyadı" alanından başlar; kişilerde ad + soyad. Birleşik, okunur hâli */
  const KURUM = /A\.?\s?Ş|LTD|ŞT[İI]|SAN\b|SAN\.|T[İI]C|A\.O|MÜD|BAŞKAN|BELED|OKUL|L[İI]SE|HASTANE|ÜN[İI]V|OTEL|ORGAN[İI]ZE|S[İI]TES[İI]|KOOP|VAKF|DERNE|FABR|[İI]ŞLETME|ANON[İI]M|L[İI]M[İI]TED|KOMUTAN|CEZA|MERKEZ|TUR[İI]ZM|GIDA|[İI]NŞAAT|ENERJ|T\.C/i;
  X.kisiAd = (k) => {
    const ad = k[1] || '', soy = k[2] || '';
    if (!ad || !soy) return ad || soy || '—';
    return KURUM.test(ad + ' ' + soy) || soy.length > 18 || ad.length > 18 ? `${soy} ${ad}` : `${ad} ${soy}`;
  };

  // ---------------------------------------------------------------------
  //  Dönem ve toplama. donem: '2026-11' (ay), '2026' (yıl), '2026-07..2026-09' (iki ay arası, ikisi de içinde; v52), virgülle birden çoğu ('2024,2026-01..2026-03'; v53), '' (bütün yıllar)
  // ---------------------------------------------------------------------
  const icinde = (donem) => {
    const l = donem.split(',').map((p) => { const i = p.indexOf('..'); if (i < 0) return (a) => a.startsWith(p); const b = p.slice(0, i), s = p.slice(i + 2); return (a) => a >= b && a <= s; });
    return l.length === 1 ? l[0] : (a) => l.some((f) => f(a));
  };
  /** Ay listesi → dönem yazısı: art arda aylar aralık, tam yıl yalnız yıl olur */
  X.sikistir = (aylar) => {
    const r = [];
    for (const a of aylar.slice().sort()) { const g = r[r.length - 1]; if (g && u.ayFark(g[1], a) === 1) g[1] = a; else r.push([a, a]); }
    return r.map(([b, s]) => (b === s ? b : b.slice(0, 4) === s.slice(0, 4) && b.endsWith('-01') && s.endsWith('-12') ? b.slice(0, 4) : `${b}..${s}`)).join(',');
  };
  X.aylar = (donem = '', kodlar) => { if (!veri) return []; const ic = icinde(donem); return Object.keys(veri.ay).filter((a) => ic(a) && (!kodlar || kodlar.some((k) => veri.ay[a][k]))).sort(); };
  /** Kaynaklardaki ilk ve son ay */
  let uclar = null;
  X.uclar = () => { if (!uclar) { const l = X.aylar(); uclar = [l[0], l[l.length - 1]]; } return uclar; };
  X.yillar = (kodlar) => [...new Set(X.aylar('', kodlar).map((a) => a.slice(0, 4)))].sort().reverse();
  /** Dönemde aranan şirket kodları: raporları daha sonra başlayan şirket önceki yıllarda listeye girmez */
  X.kodlar = (donem = '') => { const s = X.aylar(donem).pop() || ''; return veri.kod.filter((k) => !(X.ilkAy(k) > s)); };
  const bos = () => [0, 0, 0, 0]; // satır, Sm3, Tutar, SKB Tutar
  const ekle = (a, n, s, t, b) => { a[0] += n; a[1] += s; a[2] += t; a[3] += b; };
  /** Seçilen şirketlerin toplamı: [satır, Sm3, Tutar, SKB] */
  X.toplam = (donem, kodlar) => {
    const t = bos();
    for (const a of X.aylar(donem)) for (const k of kodlar) { const d = veri.ay[a][k]; if (d) ekle(t, ...d.s); }
    return t;
  };
  /** Bir sütuna göre toplamlar. alan: km | ah | sah | hs | tt → Map(ad → Map(kod → [satır, Sm3, Tutar, SKB])) */
  X.grup = (donem, kodlar, alan) => {
    const g = new Map();
    for (const a of X.aylar(donem)) for (const k of kodlar) {
      const d = veri.ay[a][k]; if (!d) continue;
      const l = d[alan];
      for (let i = 0; i < l.length; i += 5) {
        const ad = veri.sz[alan][l[i]];
        let m = g.get(ad); if (!m) g.set(ad, (m = new Map()));
        let t = m.get(k); if (!t) m.set(k, (t = bos()));
        ekle(t, l[i + 1], l[i + 2], l[i + 3], l[i + 4]);
      }
    }
    return g;
  };
  /** Belge tarihine göre günler: Map('2026-11-30' → Map(kod → { t: [satır, Sm3, Tutar, SKB], tt: { 'KNT-EVSEL': Sm3 } })) */
  X.gunler = (donem, kodlar) => {
    const g = new Map();
    for (const a of X.aylar(donem)) for (const k of kodlar) {
      const d = veri.ay[a][k]; if (!d) continue;
      for (const [gun, n, s, t, b, tt] of d.gun) {
        const ad = typeof gun === 'number' ? `${a}-${String(gun).padStart(2, '0')}` : gun;
        let m = g.get(ad); if (!m) g.set(ad, (m = new Map()));
        let x = m.get(k); if (!x) m.set(k, (x = { t: bos(), tt: {} }));
        ekle(x.t, n, s, t, b);
        for (let i = 0; i < tt.length; i += 2) { const q = veri.sz.tt[tt[i]]; x.tt[q] = (x.tt[q] || 0) + tt[i + 1]; }
      }
    }
    return g;
  };
  /** 2. Kademe ve Taşıma aboneleri; birden çok ayda sözleşme başına tek satır */
  X.aboneler = (donem, kodlar) => {
    const g = new Map();
    for (const a of X.aylar(donem)) for (const k of kodlar) {
      const d = veri.ay[a][k]; if (!d) continue;
      for (let i = 0; i < d.det.length; i += 7) {
        const [t, n, hs, km, s, tu, b] = d.det.slice(i, i + 7), kisi = veri.sz.kisi[n], q = `${k}|${t}|${kisi[0]}`;
        let x = g.get(q); if (!x) g.set(q, (x = { kod: k, tt: veri.sz.tt[t], soz: kisi[0], s: 0, t: 0, b: 0, ay: 0, sonAy: '' }));
        x.s += s; x.t += tu; x.b += b;
        if (x.sonAy !== a) { x.sonAy = a; x.ay++; }
        // ad, sınıf ve kar merkezi zamanla değişebilir: en son aydaki yazılır
        x.ad = X.kisiAd(kisi); x.hs = X.sinifAd(veri.sz.hs[hs]); x.km = X.kmAd(veri.sz.km[km]);
      }
    }
    return [...g.values()].sort((x, y) => y.s - x.s || y.t - x.t);
  };
  /** Dönemdeki bütün raporlar yalnız Sm3 veriyor mu */
  const hepsi = (donem, kodlar, alan) => { let n = 0; for (const a of X.aylar(donem)) for (const k of kodlar) { const d = veri.ay[a][k]; if (!d) continue; if (!d[alan]) return false; n++; } return n > 0; };
  X.yalnizSm3 = (donem, kodlar) => hepsi(donem, kodlar, 'oz');
  /** Dönemde raporu olmayan, ay sonuna gitmeyen, Taşıma Sm3'ü eksik yazılmış, yalnız Sm3 veren ve SKB'si hesaplanan aylar:
      { yok: [[ay, [kod…]]], yarim: [[ay, gün, [kod…]]], tas: [[ay, sözleşme sayısı, [kod…]]], oz: [[ay, [kod…]]], sh: [[ay, [kod…]]], ic: [[ay, [kod…]]] (eski icmalden), ft: [[ay, [kod…]]] (eski ayın TL'si fatura listesinden) } */
  X.eksikler = (donem, kodlar) => {
    const yok = [], yarim = [], tas = [], oz = [], sh = [], ic = [], ft = [];
    for (const a of X.aylar(donem)) {
      const e = kodlar.filter((k) => !veri.ay[a][k] && !(X.ilkAy(k) > a)); if (e.length) yok.push([a, e]);
      for (const [ad, l] of [['oz', oz], ['sh', sh], ['ic', ic], ['ft', ft]]) { const q = kodlar.filter((k) => veri.ay[a][k] && veri.ay[a][k][ad] && !(ad === 'oz' && veri.ay[a][k].ic)); if (q.length) l.push([a, q]); }
      const y = kodlar.filter((k) => veri.ay[a][k] && veri.ay[a][k].yarim);
      if (y.length) yarim.push([a, y.map((k) => veri.ay[a][k].yarim).sort().pop(), y]);
      const t = kodlar.filter((k) => veri.ay[a][k] && veri.ay[a][k].te);
      if (t.length) tas.push([a, t.reduce((s, k) => s + veri.ay[a][k].te[0], 0), t]);
    }
    return { yok, yarim, tas, oz, sh, ic, ft };
  };
})();
