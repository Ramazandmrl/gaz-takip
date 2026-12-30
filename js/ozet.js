/* Gaz Takip Programı - paylaşılabilir özet kutuları (Excel'deki kırmızı Ödemeler tablosu gibi),
   sütun seçici, kopyala (Excel/e-posta), resim (telefonda paylaş), Excel; küçük aylık trend grafiği; ay şeridi */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const KIRMIZI = '#1763C2', MAVI = '#1B457F'; // v58: mavi ve koyu mavi (adlar Excel'deki eski renklerden)
  const ozet = (GT.ozet = {});

  // ---------------- ortak yardımcılar ----------------
  const yil = (ay) => ay.slice(0, 4);
  const yilAylari = (ay) => GT.store.aylar().filter((a) => yil(a) === yil(ay) && a <= ay);
  const yuzde = (t) => '%' + Math.round(t.oran * 100);
  const gunKisa = (d) => `${d.getDate()} ${u.AYLAR[d.getMonth()].slice(0, 3)}`;
  /** Botaş grubu görünen adı: "Diğer" grubu şirket adlarıyla (Yalova & Çorlu) */
  ozet.grupAdi = (g) => (g.ad && g.ad !== 'Diğer' ? g.ad : g.satirlar.map((s) => s.sirket).join(' & '));
  ozet.baslik = () => (GT.S.ana.ayarlar && GT.S.ana.ayarlar.ozetBaslik) || 'Enerya & Yalova Çorlu Gaz Ödemeleri';
  /** Ana sayfanın tepe adı (v72, kullanıcı istedi) */
  ozet.anaBaslik = () => (GT.S.ana.ayarlar && GT.S.ana.ayarlar.anaBaslik) || 'Enerya Grup Gaz Hacmi ve TL Rakamları';
  function donemAraligi(ay) { const l = yilAylari(ay); return l.length ? `${u.AYLAR[+l[0].slice(5) - 1].slice(0, 3)}–${u.AYLAR[+ay.slice(5) - 1].slice(0, 3)} ${yil(ay)}` : yil(ay); }
  /** Şirket bazında LNG/CNG tutarı (KDV dahil, dönem + fiyat farkı) ve Sm3 */
  function cngSirket(ay) {
    const m = {};
    for (const r of GT.h.cngAy(ay)) {
      const s = r.lok.sirket || '';
      m[s] = m[s] || { tl: 0, sm3: 0 };
      m[s].tl += r.V;
      if (!r.revize) m[s].sm3 += r.T;
    }
    return m;
  }

  // =====================================================================
  //  Modeller: { baslik, alt, ust:{sol,orta,sag}, sutunlar:[{b,alt}], satirlar:[{ad,tur,renk,h:[{v,d,t}]}] }
  // =====================================================================
  /** Seçilebilir sütunlar: { id, b, alt, f(satirVerisi)->deger, d, temel } */
  function odemeSutunlari(ay) {
    const tk = GT.h.taksitler(ay);
    const s = [{ id: 'J', b: 'Ödenecek Toplam', f: (x) => x.J, temel: true, tl: true }];
    tk.forEach((t, i) => s.push({ id: 'Jtk' + i, b: `${yuzde(t)} Ödeme`, alt: `${u.tarih(t.tarih)} ${u.gunAd(t.tarih)}`, f: (x) => x.Jtk[i], temel: true, tl: true }));
    s.push({ id: 'B', b: 'Dönem Ft (KDV dahil)', f: (x) => x.B, tl: true });
    tk.forEach((t, i) => s.push({ id: 'Btk' + i, b: `Dönem ${yuzde(t)}`, f: (x) => x.Btk[i], tl: true }));
    s.push(
      { id: 'E', b: 'Botaş Fiyat Farkı (+)', f: (x) => x.E, tl: true },
      { id: 'F', b: 'Enerya Fiyat Farkı (−)', f: (x) => x.F, tl: true },
      { id: 'G', b: 'Net Fiyat Farkı', f: (x) => x.G, tl: true },
      { id: 'sm3', b: 'Botaş Sm3', f: (x) => x.sm3, d: 0 },
      { id: 'cng', b: 'LNG/CNG (KDV dahil)', f: (x) => x.cng, tl: true },
      { id: 'genel', b: 'Botaş + LNG/CNG', f: (x) => x.J + x.cng, tl: true },
      { id: 'onceki', b: 'Önceki ay ödenecek', f: (x) => x.onceki, tl: true },
      { id: 'degisim', b: 'Değişim %', f: (x) => (x.onceki ? x.J / x.onceki - 1 : null), yuzde: true },
      { id: 'durum', b: 'Ödeme durumu', f: (x) => x.durum, metin: true },
    );
    return s;
  }
  function odemeVerisi(ay) {
    const h = GT.h, ob = h.odemeBotas(ay), obO = h.odemeBotas(u.ayKaydir(ay, -1)), cs = cngSirket(ay);
    const tk = ob.taksitler;
    const satir = (s) => {
      const o = obO.satirlar.find((x) => x.sirket === s.sirket);
      const odenen = tk.filter((t, i) => Math.abs(s.Jtk[i]) < 0.005 || (h.odemeDurum(ay, h.odemeAnahtar('botas', s.sirket, i)) || {}).odendi);
      return Object.assign({}, s, { sm3: h.botasDonem(ay, s.sirket).sm3, cng: (cs[s.sirket] || {}).tl || 0, onceki: o ? o.J : 0, durum: odenen.length === tk.length ? '✔ Ödendi' : odenen.length ? `${odenen.length}/${tk.length} ödendi` : 'Bekliyor' });
    };
    const topla = (liste) => {
      const t = { J: 0, B: 0, E: 0, F: 0, G: 0, sm3: 0, cng: 0, onceki: 0, Jtk: tk.map(() => 0), Btk: tk.map(() => 0), durum: '' };
      for (const x of liste) { for (const k of ['J', 'B', 'E', 'F', 'G', 'sm3', 'cng', 'onceki']) t[k] += x[k]; tk.forEach((_, i) => { t.Jtk[i] += x.Jtk[i]; t.Btk[i] += x.Btk[i]; }); }
      return t;
    };
    const gruplar = ob.gruplar.map((g) => { const satirlar = g.satirlar.map(satir); return { ad: ozet.grupAdi(g), satirlar, toplam: topla(satirlar) }; });
    return { tk, gruplar, genel: topla(gruplar.flatMap((g) => g.satirlar)) };
  }
  function yilToplami(ay, fn) { return u.sum(yilAylari(ay), fn); }

  ozet.odemeModel = function (ay, secili) {
    const v = odemeVerisi(ay), tum = odemeSutunlari(ay);
    const sut = tum.filter((s) => s.temel || secili.includes(s.id));
    const hucre = (x) => sut.map((s) => { const d = s.f(x); return s.metin ? { t: d || '' } : s.yuzde ? { v: d, yuzde: true } : { v: d, d: s.d === undefined ? 0 : s.d, tl: !!s.tl }; });
    const satirlar = [];
    for (const g of v.gruplar) {
      for (const x of g.satirlar) satirlar.push({ ad: x.sirket, renk: u.sirketRenk(x.sirket), h: hucre(x) });
      if (v.gruplar.length > 1) satirlar.push({ ad: g.ad, tur: 'grup', h: hucre(g.toplam) });
    }
    satirlar.push({ ad: 'G. Toplam', tur: 'genel', h: hucre(v.genel) });
    // köşeler: grupların yıl toplamları
    const grupYil = (gi) => {
      const ad = v.gruplar[gi] && v.gruplar[gi].ad;
      const tutar = yilToplami(ay, (a) => { const g = GT.h.odemeBotas(a).gruplar.find((x) => ozet.grupAdi(x) === ad); return g ? g.toplam.J : 0; });
      return { et: `${ad} · ${yil(ay)} toplamı`, alt: donemAraligi(ay) + ' alışları', deger: tutar, satirlar: v.tk.map((t) => [yuzde(t), tutar * t.oran]) };
    };
    const genelYil = () => { const t = yilToplami(ay, (a) => GT.h.odemeBotas(a).toplam.J); return { et: `${yil(ay)} genel toplamı`, alt: donemAraligi(ay), deger: t, satirlar: v.tk.map((x) => [yuzde(x), t * x.oran]) }; };
    return {
      anahtar: 'odeme', baslik: ozet.baslik(), ay, ayEtiket: `${u.AYLAR[+ay.slice(5) - 1]}.${yil(ay)}`,
      alt: `${u.ayAd(ay)} alışları · ödeme ${u.ayAd(u.ayKaydir(ay, (GT.S.ana.ayarlar.odemeAyKaydir ?? 1)))}`,
      ust: {
        sol: grupYil(0),
        orta: { et: `${u.ayAd(ay)} · Ödenecek toplam`, deger: v.genel.J, cipler: v.tk.map((t, i) => ({ et: `${gunKisa(t.tarih)} · ${yuzde(t)}`, alt: u.gunAd(t.tarih), deger: v.genel.Jtk[i] })) },
        sag: v.gruplar.length > 1 ? grupYil(1) : genelYil(),
      },
      ilkSutun: 'Dağıtım Şirketi',
      sutunlar: sut.map((s) => ({ b: s.b, alt: s.alt })),
      satirlar,
    };
  };

  function sm3Sutunlari() {
    return [
      { id: 'konut', b: 'Konut Sm3', f: (x) => x.konut, temel: true },
      { id: 'serbest', b: 'Serbest Sm3', f: (x) => x.serbest, temel: true },
      { id: 'top', b: 'Toplam Sm3', f: (x) => x.top, temel: true },
      { id: 'tasima', b: 'Taşıma Sm3', f: (x) => x.tasima },
      { id: 'rev', b: 'Revize (düzeltilen) Sm3', f: (x) => x.rev },
      { id: 'cng', b: 'LNG/CNG Sm3', f: (x) => x.cng },
      { id: 'genel', b: 'Botaş + LNG/CNG Sm3', f: (x) => x.top + x.cng },
      { id: 'onceki', b: 'Önceki ay toplam Sm3', f: (x) => x.onceki },
      { id: 'degisim', b: 'Değişim %', f: (x) => (x.onceki ? x.top / x.onceki - 1 : null), yuzde: true },
      { id: 'birim', b: 'Ort. birim fiyat (TL/Sm3)', f: (x) => (x.top ? x.matrah / x.top : null), d: 4 },
      { id: 'matrah', b: 'Matrah TL', f: (x) => x.matrah, tl: true },
    ];
  }
  ozet.sm3Model = function (ay, secili) {
    const h = GT.h, ob = h.odemeBotas(ay), cs = cngSirket(ay), onc = u.ayKaydir(ay, -1);
    const tum = sm3Sutunlari(), sut = tum.filter((s) => s.temel || secili.includes(s.id));
    const veri = (ad) => { const b = h.botasDonem(ay, ad), r = h.botasRevize(ay, ad); return { konut: b.konutSm3, serbest: b.serbestSm3, top: b.sm3, tasima: b.tasimaSm3, rev: r.sm3, cng: (cs[ad] || {}).sm3 || 0, onceki: h.botasDonem(onc, ad).sm3, matrah: b.matrah - u.sum(b.satirlar.filter((x) => x.tip === 'Taşıma'), (x) => x.matrah) }; };
    const topla = (l) => { const t = {}; for (const k of ['konut', 'serbest', 'top', 'tasima', 'rev', 'cng', 'onceki', 'matrah']) t[k] = u.sum(l, (x) => x[k]); return t; };
    const hucre = (x) => sut.map((s) => { const d = s.f(x); return s.yuzde ? { v: d, yuzde: true } : { v: d, d: s.d === undefined ? 0 : s.d, tl: !!s.tl }; });
    const satirlar = [], hepsi = [];
    const gruplar = ob.gruplar.map((g) => ({ ad: ozet.grupAdi(g), satirlar: g.satirlar.map((s) => ({ ad: s.sirket, x: veri(s.sirket) })) }));
    for (const g of gruplar) {
      for (const s of g.satirlar) { satirlar.push({ ad: s.ad, renk: u.sirketRenk(s.ad), h: hucre(s.x) }); hepsi.push(s.x); }
      if (gruplar.length > 1) satirlar.push({ ad: g.ad, tur: 'grup', h: hucre(topla(g.satirlar.map((s) => s.x))) });
    }
    const genel = topla(hepsi);
    satirlar.push({ ad: 'G. Toplam', tur: 'genel', h: hucre(genel) });
    const grupYil = (gi) => {
      const g = gruplar[gi]; if (!g) return null;
      const adlar = g.satirlar.map((s) => s.ad);
      const t = yilToplami(ay, (a) => u.sum(adlar, (ad) => h.botasDonem(a, ad).sm3));
      return { et: `${g.ad} · ${yil(ay)} Sm3`, alt: donemAraligi(ay), deger: t, d: 0 };
    };
    return {
      anahtar: 'sm3', baslik: (GT.S.ana.ayarlar.ozetBaslik || 'Enerya & Yalova Çorlu Gaz Ödemeleri').replace(/Ödemeleri?$/i, 'Alışları') + ' (Sm3)', ay, ayEtiket: `${u.AYLAR[+ay.slice(5) - 1]}.${yil(ay)}`,
      alt: `${u.ayAd(ay)} Botaş alışları · konut ve serbest tüketici (taşıma hariç)`,
      ust: { sol: grupYil(0), orta: { et: `${u.ayAd(ay)} · Toplam alış`, deger: genel.top, d: 0, birim: 'Sm3', cipler: [{ et: 'Konut', deger: genel.konut, d: 0 }, { et: 'Serbest', deger: genel.serbest, d: 0 }] }, sag: grupYil(1) || grupYil(0) },
      ilkSutun: 'Dağıtım Şirketi', sutunlar: sut.map((s) => ({ b: s.b })), satirlar,
    };
  };

  function cngSutunlari() {
    return [
      { id: 'donem', b: 'Ödenecek Tutar (Dönem)', f: (x) => x.donem, temel: true, tl: true },
      // v31 (kullanıcı istedi): fiyat farkı varsayılan değil, "⚙ Sütunlar"dan eklenip çıkarılır (Ödemeler'deki LNG / CNG
      // ödemeleri tablosundaki "＋ Fiyat farkı" düğmesiyle aynı ayar)
      { id: 'revize', b: 'Fiyat Farkı', f: (x) => x.revize, tl: true },
      { id: 'toplam', b: 'Ödenecek Toplam', f: (x) => x.toplam, temel: true, tl: true },
      { id: 'sm3', b: 'Sm3', f: (x) => x.sm3 },
      { id: 'hizmet', b: 'Hizmet bedeli (KDV hariç)', f: (x) => x.hizmet, tl: true },
      { id: 'cari', b: 'Cari kod', f: (x) => x.cari, metin: true },
      { id: 'durum', b: 'Ödeme durumu', f: (x) => x.durum, metin: true },
    ];
  }
  ozet.cngModel = function (ay, secili) {
    const h = GT.h, oc = h.odemeCng(ay);
    const sut = cngSutunlari().filter((s) => s.temel || secili.includes(s.id));
    const hucre = (x) => sut.map((s) => { const d = s.f(x); return s.metin ? { t: d || '' } : { v: d, d: 0, tl: !!s.tl }; });
    const satirlar = oc.satirlar.map((s) => ({ ad: s.ted, h: hucre(Object.assign({ durum: (h.odemeDurum(ay, h.odemeAnahtar('cng', s.ted, 0)) || {}).odendi ? '✔ Ödendi' : 'Bekliyor' }, s)) }));
    const top = { donem: oc.toplam.donem, revize: oc.toplam.revize, toplam: oc.toplam.toplam, sm3: u.sum(oc.satirlar, (x) => x.sm3), hizmet: u.sum(oc.satirlar, (x) => x.hizmet), cari: '', durum: '' };
    satirlar.push({ ad: 'Toplam', tur: 'genel', h: hucre(top) });
    const yt = yilToplami(ay, (a) => h.odemeCng(a).toplam.toplam), ys = yilToplami(ay, (a) => u.sum(h.odemeCng(a).satirlar, (x) => x.sm3));
    return {
      anahtar: 'cng', baslik: 'LNG / CNG Ödemeleri', ay, ayEtiket: `${u.AYLAR[+ay.slice(5) - 1]}.${yil(ay)}`, alt: `${u.ayAd(ay)} alışları · tedarikçi bazında (KDV dahil)`,
      ust: { sol: { et: `LNG/CNG · ${yil(ay)} toplamı`, alt: donemAraligi(ay), deger: yt }, orta: { et: `${u.ayAd(ay)} · Ödenecek toplam`, deger: top.toplam, cipler: [{ et: 'Dönem', deger: top.donem }, { et: 'Fiyat farkı', deger: top.revize }] }, sag: { et: `LNG/CNG · ${yil(ay)} Sm3`, alt: donemAraligi(ay), deger: ys, d: 0 } },
      ilkSutun: ' LNG/CNG', sutunlar: sut.map((s) => ({ b: s.b })), satirlar,
    };
  };

  function toplamSutunlari(ay) {
    const tk = GT.h.taksitler(ay);
    return [
      { id: 'B', b: 'Dönem Ft', f: (x) => x.B, temel: true },
      { id: 'G', b: 'Fiyat Farkı', f: (x) => x.G, temel: true },
      { id: 'J', b: 'Ödenecek Toplam', f: (x) => x.J, temel: true },
    ].concat(tk.map((t, i) => ({ id: 'tk' + i, b: `${yuzde(t)} · ${gunKisa(t.tarih)}`, f: (x) => (x.tk ? x.tk[i] : null) })));
  }
  ozet.toplamModel = function (ay, secili) {
    const h = GT.h, v = odemeVerisi(ay), oc = h.odemeCng(ay);
    const sut = toplamSutunlari(ay).filter((s) => s.temel || secili.includes(s.id));
    const hucre = (x) => sut.map((s) => ({ v: s.f(x), d: 0, tl: true }));
    const satirlar = v.gruplar.map((g) => ({ ad: `Botaş · ${g.ad}`, h: hucre({ B: g.toplam.B, G: g.toplam.G, J: g.toplam.J, tk: g.toplam.Jtk }) }));
    satirlar.push({ ad: 'Botaş toplamı', tur: 'grup', h: hucre({ B: v.genel.B, G: v.genel.G, J: v.genel.J, tk: v.genel.Jtk }) });
    satirlar.push({ ad: 'LNG / CNG', h: hucre({ B: oc.toplam.donem, G: oc.toplam.revize, J: oc.toplam.toplam, tk: null }) });
    const genel = { B: v.genel.B + oc.toplam.donem, G: v.genel.G + oc.toplam.revize, J: v.genel.J + oc.toplam.toplam, tk: null };
    satirlar.push({ ad: 'Genel Toplam', tur: 'genel', h: hucre(genel) });
    const yb = yilToplami(ay, (a) => h.odemeBotas(a).toplam.J), yc = yilToplami(ay, (a) => h.odemeCng(a).toplam.toplam);
    return {
      anahtar: 'toplam', baslik: 'Botaş + LNG/CNG Ödeme Özeti (TL)', ay, ayEtiket: `${u.AYLAR[+ay.slice(5) - 1]}.${yil(ay)}`, alt: `${u.ayAd(ay)} alışları · KDV dahil`,
      ust: { sol: { et: `Botaş · ${yil(ay)} toplamı`, alt: donemAraligi(ay), deger: yb }, orta: { et: `${u.ayAd(ay)} · Genel toplam`, deger: genel.J, cipler: [{ et: 'Botaş', deger: v.genel.J }, { et: 'LNG/CNG', deger: oc.toplam.toplam }] }, sag: { et: `LNG/CNG · ${yil(ay)} toplamı`, alt: donemAraligi(ay), deger: yc } },
      ilkSutun: 'Kalem', sutunlar: sut.map((s) => ({ b: s.b })), satirlar,
    };
  };
  const SUTUN_TANIM = { odeme: odemeSutunlari, sm3: sm3Sutunlari, cng: cngSutunlari, toplam: toplamSutunlari };
  const MODEL = { odeme: ozet.odemeModel, sm3: ozet.sm3Model, cng: ozet.cngModel, toplam: ozet.toplamModel };

  // =====================================================================
  //  Görünüm: sayfa üzerinde HTML, kopyalama (satır içi biçimli HTML + TSV), resim, Excel
  // =====================================================================
  const hucreYazi = (c, ondalik) => (c.t !== undefined ? c.t : c.v === null || c.v === undefined ? '' : c.yuzde ? u.fmtYuzde(c.v, 1) : u.fmt(c.v, ondalik === undefined ? c.d || 0 : ondalik));
  const tutarYazi = (v, d) => (typeof v === 'number' ? u.fmt(v, d || 0) : '');
  // v37 (kullanıcı istedi): telefonda TL tutarları milyon (ondalık verilmemiş tutar = TL; Sm3 tutarlarında d verilir)
  const ekranTutar = (v, d) => (d === undefined && u.tel() && typeof v === 'number' ? u.fmtMn(v) : tutarYazi(v, d));
  const ekranHucre = (c) => (c.tl && u.tel() && typeof c.v === 'number' ? u.fmtMn(c.v) : hucreYazi(c));
  function kose(k, sinif) {
    if (!k) return '<div></div>';
    return `<div class="oz-kose ${sinif}"><div class="et">${u.esc(k.et)}${k.d === undefined && u.tel() ? ' <small>mn TL</small>' : ''}</div><div class="deger">${ekranTutar(k.deger, k.d)}</div>${k.alt ? `<div class="alt">${u.esc(k.alt)}</div>` : ''}${(k.satirlar || []).map(([a, b]) => `<div class="satir"><span>${u.esc(a)}</span><b>${ekranTutar(b)}</b></div>`).join('')}</div>`;
  }
  function htmlCiz(m) {
    const o = m.ust.orta;
    let h = `<div class="oz-ust">${kose(m.ust.sol, 'sol')}
      <div class="oz-orta"><div class="et">${u.esc(o.et)}</div><div class="deger">${ekranTutar(o.deger, o.d)}${o.birim ? ` <small>${o.birim}</small>` : ` <small>${u.tlEk()}</small>`}</div>
        <div class="cipler">${(o.cipler || []).map((c) => `<span class="cip"><span>${u.esc(c.et)}${c.alt ? ` <i>${u.esc(c.alt)}</i>` : ''}</span><b>${ekranTutar(c.deger, c.d)}</b></span>`).join('')}</div></div>
      ${kose(m.ust.sag, 'sag')}</div>`;
    const mnVar = u.tel() && m.satirlar.some((r) => r.h.some((c) => c.tl));
    h += `<div class="oz-tablo-sar"><table class="oz-tablo"><thead><tr><th class="ay">${u.esc(m.ayEtiket)}</th><th class="baslik" colspan="${m.sutunlar.length}">${u.esc(m.baslik)}${mnVar ? ' <small class="mn-et">mn TL</small>' : ''}</th></tr>
      <tr><th class="ilk">${u.esc(m.ilkSutun)}</th>${m.sutunlar.map((s) => `<th>${u.esc(s.b)}${s.alt ? `<span>${u.esc(s.alt)}</span>` : ''}</th>`).join('')}</tr></thead><tbody>`;
    // v29 (kullanıcı istedi): şirket / tedarikçi adına tıklanınca yalnız o şirketin / tedarikçinin ayrıntı penceresi açılır
    const tikla = ['odeme', 'sm3', 'cng'].includes(m.anahtar) && !!GT.odemeDetay;
    for (const r of m.satirlar) {
      const tk = tikla && !r.tur;
      h += `<tr class="${r.tur || ''}"><th class="ilk${tk ? ' tik' : ''}"${tk ? ` data-i="satir" data-ad="${u.esc(r.ad)}" tabindex="0" role="button" title="${u.esc(r.ad)}: ayrıntı"` : ''}${r.renk ? ` style="--renk:${r.renk}"` : ''}>${r.renk ? '<i class="renk-nokta"></i>' : ''}${u.esc(r.ad)}</th>${r.h.map((c) => `<td class="${typeof c.v === 'number' && c.v < -0.004 ? 'neg' : ''} ${c.t !== undefined ? 'metin' : ''}"${typeof c.v === 'number' ? ` data-v="${c.v}"` : ''}>${u.esc(ekranHucre(c))}</td>`).join('')}</tr>`;
    }
    return h + '</tbody></table></div>';
  }
  /** E-posta/Excel için satır içi biçimli tablo (Excel'deki kırmızı görünüm). Sayılar 2 ondalıkla: Excel sayı olarak alır. */
  function kopyaHtml(m) {
    const td = 'border:1px solid #d9d9d9;padding:3px 8px;font-family:Calibri,Arial,sans-serif;font-size:11pt;';
    const kir = `background:${KIRMIZI};color:#ffffff;font-weight:bold;`;
    const o = m.ust.orta;
    let h = `<table style="border-collapse:collapse">`;
    h += `<tr><td style="${td}background:${MAVI};color:#fff;font-weight:bold">${u.esc(m.ayEtiket)}</td><td colspan="${m.sutunlar.length}" style="${td}font-weight:bold;font-size:12pt">${u.esc(m.baslik)}</td></tr>`;
    h += `<tr><td style="${td}${kir}">${u.esc(o.et)}</td><td colspan="${m.sutunlar.length}" style="${td}font-weight:bold;font-size:13pt">${tutarYazi(o.deger, 2)} ${o.birim || 'TL'}${(o.cipler || []).length ? ' &nbsp;·&nbsp; ' + o.cipler.map((c) => `${u.esc(c.et)}: ${tutarYazi(c.deger, 2)}`).join(' &nbsp;·&nbsp; ') : ''}</td></tr>`;
    h += `<tr><td style="${td}${kir}">${u.esc(m.ilkSutun)}</td>${m.sutunlar.map((s) => `<td style="${td}${kir}text-align:center">${u.esc(s.b)}${s.alt ? '<br>' + u.esc(s.alt) : ''}</td>`).join('')}</tr>`;
    for (const r of m.satirlar) {
      const toplam = r.tur === 'grup' || r.tur === 'genel';
      h += `<tr><td style="${td}${kir}">${u.esc(r.ad)}</td>${r.h.map((c) => `<td style="${td}${toplam ? kir : 'font-weight:bold;'}text-align:${c.t !== undefined ? 'left' : 'right'};${!toplam && typeof c.v === 'number' && c.v < 0 ? 'color:#c0262d;' : ''}">${u.esc(hucreYazi(c, c.yuzde ? undefined : 2))}</td>`).join('')}</tr>`;
    }
    const s = m.ust.sol, g = m.ust.sag;
    const koseler = [s, g].filter(Boolean).map((k) => `${u.esc(k.et)}: <b>${tutarYazi(k.deger, k.d === undefined ? 2 : k.d)}</b>`).join(' &nbsp;|&nbsp; ');
    if (koseler) h += `<tr><td colspan="${m.sutunlar.length + 1}" style="${td}font-size:10pt;color:#444">${koseler}</td></tr>`;
    return h + '</table>';
  }
  function kopyaMetin(m) {
    const satirlar = [[m.ayEtiket, m.baslik], [m.ust.orta.et, u.excelSayi(m.ust.orta.deger)], [m.ilkSutun].concat(m.sutunlar.map((s) => s.b + (s.alt ? ' ' + s.alt : '')))];
    for (const r of m.satirlar) satirlar.push([r.ad].concat(r.h.map((c) => (c.t !== undefined ? c.t : c.yuzde ? u.fmtYuzde(c.v, 2) : u.excelSayi(c.v)))));
    return satirlar.map((s) => s.join('\t')).join('\r\n');
  }
  function excelIndir(m) {
    const rows = [[{ v: m.ayEtiket, s: 'kalin' }, { v: m.baslik, s: 'kalin' }], [{ v: m.ust.orta.et, s: 'kalin' }, { v: m.ust.orta.deger, s: 'kalinSayi' }], []];
    rows.push([m.ilkSutun].concat(m.sutunlar.map((s) => s.b + (s.alt ? ' ' + s.alt : ''))));
    for (const r of m.satirlar) {
      const t = r.tur === 'grup' || r.tur === 'genel';
      rows.push([{ v: r.ad, s: 'kalin' }].concat(r.h.map((c) => (c.t !== undefined ? c.t : typeof c.v === 'number' ? { v: c.v, s: c.yuzde ? 'yuzde' : t ? 'kalinSayi' : 'sayi' } : ''))));
    }
    GT.xlsx.indir(`${m.baslik.replace(/[^\wçğıöşüÇĞİÖŞÜ]+/g, '_')}_${m.ay}`, [{ ad: 'Özet', satirlar: rows, baslikSatiri: 3, genislik: [24].concat(m.sutunlar.map(() => 20)) }]);
  }

  /** Özet tablosunu tuvale çizer (telefonda paylaşım / resim olarak kopyalama) */
  function resimCiz(m) {
    const olcek = 2, font = '"Segoe UI", Roboto, Arial, sans-serif';
    const c = document.createElement('canvas'), x = c.getContext('2d');
    const satirY = 30, pad = 12;
    x.font = `bold 13px ${font}`;
    const metinler = m.satirlar.map((r) => r.h.map((h) => hucreYazi(h)));
    const genis = [Math.max(150, ...m.satirlar.map((r) => x.measureText(r.ad).width + 2 * pad), x.measureText(m.ilkSutun).width + 2 * pad)];
    m.sutunlar.forEach((s, i) => { x.font = `bold 12px ${font}`; const bw = Math.max(x.measureText(s.b).width, s.alt ? x.measureText(s.alt).width : 0); x.font = `bold 13px ${font}`; genis.push(Math.max(110, bw + 2 * pad, ...metinler.map((r) => x.measureText(r[i]).width + 2 * pad))); });
    const W = Math.max(640, u.sum(genis)), ustH = 112, basH = 34, sutH = 44;
    const H = ustH + basH + sutH + m.satirlar.length * satirY + 30;
    c.width = W * olcek; c.height = H * olcek;
    x.scale(olcek, olcek);
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
    // üst: köşeler ve vurgulu toplam
    const kutu = (k, x0, w, hiza) => {
      if (!k) return;
      x.textAlign = hiza; const tx = hiza === 'left' ? x0 + 12 : hiza === 'right' ? x0 + w - 12 : x0 + w / 2;
      x.fillStyle = '#5b6573'; x.font = `600 11px ${font}`; x.fillText(k.et.toUpperCase(), tx, 22);
      x.fillStyle = '#111'; x.font = `bold 18px ${font}`; x.fillText(tutarYazi(k.deger, k.d), tx, 46);
      x.fillStyle = '#5b6573'; x.font = `11px ${font}`;
      let y = 64; if (k.alt) { x.fillText(k.alt, tx, y); y += 16; }
      (k.satirlar || []).forEach(([a, b]) => { x.fillText(`${a}: ${tutarYazi(b)}`, tx, y); y += 15; });
    };
    const kw = W * 0.27;
    kutu(m.ust.sol, 0, kw, 'left'); kutu(m.ust.sag, W - kw, kw, 'right');
    const o = m.ust.orta;
    x.fillStyle = KIRMIZI; x.fillRect(kw + 6, 8, W - 2 * kw - 12, ustH - 16);
    x.textAlign = 'center'; x.fillStyle = '#fff';
    x.font = `600 12px ${font}`; x.fillText(o.et, W / 2, 30);
    x.font = `bold 24px ${font}`; x.fillText(tutarYazi(o.deger, o.d) + ' ' + (o.birim || 'TL'), W / 2, 60);
    x.font = `12px ${font}`; x.fillText((o.cipler || []).map((cp) => `${cp.et}: ${tutarYazi(cp.deger, cp.d)}`).join('   ·   '), W / 2, 86);
    // başlık şeridi
    let y = ustH;
    x.fillStyle = MAVI; x.fillRect(0, y, genis[0], basH);
    x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = `bold 13px ${font}`; x.fillText(m.ayEtiket, pad, y + 22);
    x.fillStyle = '#111'; x.font = `bold 15px ${font}`; x.fillText(m.baslik, genis[0] + pad, y + 22);
    y += basH;
    // sütun başlıkları
    let xx = 0;
    x.fillStyle = KIRMIZI; x.fillRect(0, y, W, sutH);
    x.fillStyle = '#fff';
    [m.ilkSutun].concat(m.sutunlar.map((s) => s.b)).forEach((b, i) => {
      const s = i ? m.sutunlar[i - 1] : null;
      x.textAlign = i ? 'center' : 'left'; x.font = `bold 12px ${font}`;
      const tx = i ? xx + genis[i] / 2 : xx + pad;
      x.fillText(b, tx, y + (s && s.alt ? 18 : 27));
      if (s && s.alt) { x.font = `11px ${font}`; x.fillText(s.alt, tx, y + 34); }
      xx += genis[i];
    });
    y += sutH;
    // satırlar
    m.satirlar.forEach((r, ri) => {
      const toplam = r.tur === 'grup' || r.tur === 'genel';
      x.fillStyle = toplam ? KIRMIZI : '#fff'; x.fillRect(0, y, W, satirY);
      x.fillStyle = KIRMIZI; x.fillRect(0, y, genis[0], satirY);
      x.strokeStyle = toplam ? 'rgba(255,255,255,.35)' : '#e3e3e3'; x.beginPath(); x.moveTo(0, y + satirY - 0.5); x.lineTo(W, y + satirY - 0.5); x.stroke();
      x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = `bold 13px ${font}`; x.fillText(r.ad, pad, y + 20);
      xx = genis[0];
      metinler[ri].forEach((t, i) => {
        const v = r.h[i].v;
        x.fillStyle = toplam ? '#fff' : typeof v === 'number' && v < -0.004 ? '#c0262d' : '#111';
        x.textAlign = r.h[i].t !== undefined ? 'left' : 'right';
        x.fillText(t, r.h[i].t !== undefined ? xx + pad : xx + genis[i + 1] - pad, y + 20);
        xx += genis[i + 1];
      });
      y += satirY;
    });
    x.fillStyle = '#8a94a3'; x.textAlign = 'right'; x.font = `10px ${font}`; x.fillText(`Gaz Takip Programı · ${u.tarih(new Date())} ${u.saat()}`, W - 8, H - 10);
    return c;
  }
  async function resimPaylas(m) {
    const c = resimCiz(m);
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    const ad = `${m.baslik.replace(/[^\wçğıöşüÇĞİÖŞÜ]+/g, '_')}_${m.ay}.png`;
    const dosya = new File([blob], ad, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [dosya] })) {
      try { await navigator.share({ files: [dosya], title: m.baslik, text: `${m.baslik} · ${u.ayAd(m.ay)}` }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try {
      if (navigator.clipboard && window.ClipboardItem) { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); u.toast('Resim panoya kopyalandı – e-posta, WhatsApp veya Teams\'e yapıştırabilirsiniz', 'ok'); return; }
    } catch (e) { /* indirmeye düş */ }
    u.indir(ad, blob); u.toast('Resim indirildi', 'ok');
  }

  // ---------------- sütun seçimi ----------------
  const secimAnahtar = (a) => 'gt.ozetSutun.' + a;
  ozet.secili = (a) => { try { return JSON.parse(localStorage.getItem(secimAnahtar(a)) || '[]'); } catch (e) { return []; } };
  /** v31: bir ilave sütunu aç / kapa (ör. LNG / CNG fiyat farkı: ozet.sutunDegis('cng', 'revize')); yeni durumu döner */
  ozet.sutunDegis = (a, id, ac) => {
    const l = ozet.secili(a).filter((x) => x !== id);
    const on = ac === undefined ? !ozet.secili(a).includes(id) : !!ac;
    if (on) l.push(id);
    localStorage.setItem(secimAnahtar(a), JSON.stringify(l));
    return on;
  };
  async function sutunSec(anahtar, ay) {
    const tum = SUTUN_TANIM[anahtar](ay);
    const secili = ozet.secili(anahtar);
    const ic = u.el(`<div><p class="soluk">Temel sütunlar her zaman görünür. İlave etmek istediklerinizi işaretleyin (bu cihazda hatırlanır).</p>
      <div class="sutun-listesi">${tum.map((s) => `<label class="${s.temel ? 'temel' : ''}"><input type="checkbox" value="${s.id}" ${s.temel || secili.includes(s.id) ? 'checked' : ''} ${s.temel ? 'disabled' : ''}> ${u.esc(s.b)}${s.alt ? ` <span class="soluk kucuk">${u.esc(s.alt)}</span>` : ''}</label>`).join('')}</div></div>`);
    const r = await u.modal({ baslik: '⚙ Sütunları seç', icerik: ic, butonlar: [{ yazi: 'Varsayılan', deger: [] }, { yazi: 'Uygula', tip: 'ana', deger: (c) => u.$$('input:checked:not(:disabled)', c).map((x) => x.value) }] });
    if (r === null || r === undefined) return false;
    localStorage.setItem(secimAnahtar(anahtar), JSON.stringify(r));
    return true;
  }

  /** Kırmızı özet kutusu (araç çubuklu). anahtar: 'odeme' | 'sm3' | 'cng' | 'toplam'. sekmeler: [{anahtar, yazi}] (aynı kutuda geçiş) */
  ozet.kutu = function (ay, anahtar, { sekmeler, vurgu } = {}) {
    const k = u.el(`<div class="ozet-kutu ${vurgu ? 'vurgu' : ''}"><div class="oz-arac">${sekmeler ? `<div class="oz-sekme">${sekmeler.map((s) => `<button data-a="${s.anahtar}">${u.esc(s.yazi)}</button>`).join('')}</div>` : ''}
      <span class="bosluk"></span>
      <button class="btn kucuk" data-i="sutun" title="İlave sütun ekle/çıkar">⚙ Sütunlar</button></div><div class="oz-govde"></div></div>`);
    let aktif = anahtar;
    const model = () => MODEL[aktif](ay, ozet.secili(aktif));
    // v29 (kullanıcı istedi): paylaşım ana sayfadaki gibi tek "Paylaş" menüsü (tablo / resim / WhatsApp)
    k.querySelector('.oz-arac').appendChild(GT.paylas.buton(() => ozet.paylasModel(model())));
    const ciz = () => {
      k.querySelector('.oz-govde').innerHTML = htmlCiz(model());
      u.$$('.oz-sekme button', k).forEach((b) => b.classList.toggle('aktif', b.dataset.a === aktif));
    };
    k.addEventListener('click', async (e) => {
      const s = e.target.closest('.oz-sekme button');
      if (s) { aktif = s.dataset.a; ciz(); return; }
      const b = e.target.closest('[data-i]');
      if (!b) return;
      const m = model();
      // v31: sütun seçimi değişince sayfa haberdar olur (Ödemeler'de LNG / CNG fiyat farkı iki tabloda ortak)
      if (b.dataset.i === 'sutun') { if (await sutunSec(aktif, ay)) { ciz(); k.dispatchEvent(new CustomEvent('ozet-sutun', { bubbles: true, detail: aktif })); } }
      else if (b.dataset.i === 'kopya') { const ok = await u.kopyala(kopyaHtml(m), kopyaMetin(m)); u.toast(ok ? 'Özet kopyalandı – e-posta, Excel veya Teams\'e yapıştırabilirsiniz' : 'Kopyalanamadı', ok ? 'ok' : 'hata'); }
      else if (b.dataset.i === 'resim') resimPaylas(m);
      else if (b.dataset.i === 'excel') excelIndir(m);
      else if (b.dataset.i === 'satir' && GT.odemeDetay) GT.odemeDetay(aktif, ay, b.dataset.ad);
    });
    k.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-i="satir"]')) { e.preventDefault(); e.target.click(); } });
    ciz();
    return k;
  };
  /** Özet modelini paylaşım modeline çevirir (ana sayfadaki Paylaş menüsü: tablo / resim / WhatsApp) */
  ozet.paylasModel = function (m) {
    const o = m.ust.orta, d2 = (k) => (k.d === undefined ? 2 : k.d);
    const cip = (o.cipler || []).map((c) => `${c.et}: ${tutarYazi(c.deger, d2(c))}`).join(' · ');
    const kose = [m.ust.sol, m.ust.sag].filter(Boolean).map((k) => `${k.et}${k.alt ? ` (${k.alt})` : ''}: ${tutarYazi(k.deger, d2(k))}`).join(' · ');
    return {
      ust: ozet.baslik(), baslik: m.baslik,
      alt: `${m.alt} · ${o.et}: ${tutarYazi(o.deger, d2(o))} ${o.birim || 'TL'}${cip ? ` (${cip})` : ''}`,
      bolumler: [{
        kolonlar: [{ ad: (m.ilkSutun || '').trim() || 'Kalem' }].concat(m.sutunlar.map((s) => ({ ad: s.b + (s.alt ? ' · ' + s.alt : '') }))),
        satirlar: m.satirlar.map((r) => ({ tip: r.tur === 'genel' ? 'toplam' : r.tur === 'grup' ? 'grup' : '', h: [r.renk ? { y: r.ad, nokta: r.renk } : r.ad].concat(r.h.map((c) => hucreYazi(c))) })),
      }],
      not: kose, dosya: `${m.anahtar}-${m.ay}`,
    };
  };

  // =====================================================================
  //  Küçük aylık trend grafiği (tek seri, tek eksen; seçili ay vurgulu; üzerine gelince değer)
  // =====================================================================
  const OLCULER = {
    odeme: { yazi: 'Ödeme (TL)', f: (a) => { const o = GT.h.ozet(a); return o.botas.J + o.cng.toplam; }, fmt: (v) => u.fmt(v, 0) + ' TL' },
    sm3: { yazi: 'Alış (Sm3)', f: (a) => { const o = GT.h.ozet(a); return o.botasSm3 + o.cngSm3; }, fmt: (v) => u.fmt(v, 0) + ' Sm3' },
    birim: { yazi: 'Ort. Botaş fiyatı (TL/Sm3)', f: (a) => { const ss = GT.h.sirketler(); const m = u.sum(ss, (s) => { const b = GT.h.botasDonem(a, s.ad); return b.matrah - u.sum(b.satirlar.filter((x) => x.tip === 'Taşıma'), (x) => x.matrah); }); const q = u.sum(ss, (s) => GT.h.botasDonem(a, s.ad).sm3); return q ? m / q : null; }, fmt: (v) => u.fmt(v, 4) + ' TL/Sm3' },
  };
  ozet.trend = function (ay, { baslik = '📈 Aylık alış trendi', olcu } = {}) {
    const k = u.el(`<div class="kart trend-kart"><div class="trend-bas"><h3>${baslik}</h3><div class="oz-sekme kucuk">${Object.entries(OLCULER).map(([a, o]) => `<button data-o="${a}">${u.esc(o.yazi)}</button>`).join('')}</div></div><div class="trend-ozet"></div><div class="trend-cizim"></div></div>`);
    let secili = olcu || localStorage.getItem('gt.trendOlcu') || 'odeme';
    // v29: Paylaş (ana sayfadaki gibi): son 15 ay, önceki aya göre değişimle
    k.querySelector('.trend-bas').appendChild(GT.paylas.buton(() => {
      const o = OLCULER[secili] || OLCULER.odeme, l = GT.store.veriAylari().slice(-15).reverse();
      return { ust: ozet.baslik(), baslik: `Aylık trend · ${o.yazi}`, alt: `${u.ayAd(ay)} vurgulu · son ${l.length} ay`,
        bolumler: [{ kolonlar: [{ ad: 'Ay' }, { ad: o.yazi }], satirlar: l.map((a, i) => { const v = o.f(a), p = l[i + 1] ? o.f(l[i + 1]) : null; return { tip: a === ay ? 'vurgu' : '', h: [u.ayAd(a), Object.assign({ y: v === null ? '–' : o.fmt(v) }, p && v !== null ? GT.paylas.degisim(v, p, 1) : {})] }; }) }],
        dosya: `trend-${secili}-${ay}` };
    }));
    const ciz = () => {
      const o = OLCULER[secili] || OLCULER.odeme;
      u.$$('button[data-o]', k).forEach((b) => b.classList.toggle('aktif', b.dataset.o === secili));
      const aylar = GT.store.veriAylari().slice(-15);
      const veri = aylar.map((a) => ({ ay: a, v: o.f(a) }));
      const i = veri.findIndex((d) => d.ay === ay), cur = veri[i], prev = veri[i - 1];
      const fark = cur && prev && prev.v ? cur.v / prev.v - 1 : null;
      k.querySelector('.trend-ozet').innerHTML = cur ? `<b>${u.ayAd(ay)}:</b> ${o.fmt(cur.v)}${fark !== null ? ` <span class="trend-fark">${fark >= 0 ? '▲' : '▼'} ${u.fmtYuzde(Math.abs(fark), 1)} <span class="soluk">önceki aya göre</span></span>` : ''}` : '<span class="soluk">Bu ay için veri yok</span>';
      const W = Math.max(320, Math.round(k.querySelector('.trend-cizim').clientWidth || 640));
      k.querySelector('.trend-cizim').innerHTML = cubuk(veri, ay, o, W);
    };
    // gerçek genişlikle yeniden çiz (yazılar esnemesin)
    if (window.ResizeObserver) {
      let son = 0;
      new ResizeObserver(() => { const w = k.querySelector('.trend-cizim').clientWidth; if (w && Math.abs(w - son) > 8) { son = w; ciz(); } }).observe(k.querySelector('.trend-cizim'));
    }
    k.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-o]');
      if (b) { secili = b.dataset.o; localStorage.setItem('gt.trendOlcu', secili); ciz(); return; }
      const c = e.target.closest('[data-ay]');
      if (c && c.dataset.ay !== ay) GT.app.ayDegistir(c.dataset.ay);
    });
    // üzerine gelince değer
    const ip = u.el('<div class="trend-ipucu gizli"></div>');
    k.appendChild(ip);
    k.addEventListener('mousemove', (e) => {
      const c = e.target.closest('[data-ay]');
      if (!c) { ip.classList.add('gizli'); return; }
      const o = OLCULER[secili] || OLCULER.odeme;
      const v = Number(c.dataset.v), onceki = c.dataset.onc ? Number(c.dataset.onc) : null;
      ip.innerHTML = `<b>${u.ayAd(c.dataset.ay)}</b><br>${o.fmt(v)}${onceki ? `<br><span class="soluk">önceki aya göre ${v >= onceki ? '+' : '−'}${u.fmtYuzde(Math.abs(v / onceki - 1), 1)}</span>` : ''}<br><span class="soluk kucuk">tıklayınca bu aya geç</span>`;
      const r = k.getBoundingClientRect();
      ip.style.left = Math.min(r.width - 170, Math.max(4, e.clientX - r.left + 12)) + 'px';
      ip.style.top = (e.clientY - r.top - 70) + 'px';
      ip.classList.remove('gizli');
    });
    k.addEventListener('mouseleave', () => ip.classList.add('gizli'));
    ciz();
    return k;
  };
  function cubuk(veri, ay, o, W = 640) {
    if (!veri.length) return '<div class="soluk kucuk">Henüz veri yok</div>';
    const H = 118, alt = 18, ust = 16, sol = 4;
    const max = Math.max(...veri.map((d) => d.v || 0)) || 1;
    const bant = (W - sol) / veri.length, gen = Math.min(24, bant * 0.62);
    const yS = (v) => ust + (H - alt - ust) * (1 - (v || 0) / max);
    let s = `<svg viewBox="0 0 ${W} ${H}" class="trend-svg" role="img" aria-label="Aylık ${o.yazi}">`;
    s += `<line x1="0" x2="${W}" y1="${H - alt + 0.5}" y2="${H - alt + 0.5}" class="eksen"/>`;
    s += `<line x1="0" x2="${W}" y1="${yS(max / 2)}" y2="${yS(max / 2)}" class="izgara"/>`;
    veri.forEach((d, i) => {
      const x = sol + i * bant + (bant - gen) / 2, y = yS(d.v), h = H - alt - y;
      const sec = d.ay === ay;
      const r = Math.min(4, h / 2, gen / 2);
      const yol = h > 0 ? `M${x},${H - alt} V${y + r} Q${x},${y} ${x + r},${y} H${x + gen - r} Q${x + gen},${y} ${x + gen},${y + r} V${H - alt} Z` : '';
      s += `<g data-ay="${d.ay}" data-v="${d.v || 0}" data-onc="${i ? veri[i - 1].v || '' : ''}" class="${sec ? 'secili' : ''}"><rect x="${sol + i * bant}" y="0" width="${bant}" height="${H}" fill="transparent"/>${yol ? `<path d="${yol}" class="cubuk"/>` : ''}`;
      s += `<text x="${x + gen / 2}" y="${H - 4}" class="etiket">${u.AYLAR[+d.ay.slice(5) - 1].slice(0, 3)}${d.ay.slice(5) === '01' || i === 0 ? ' ' + d.ay.slice(2, 4) : ''}</text>`;
      if (sec) s += `<text x="${x + gen / 2}" y="${Math.max(11, y - 4)}" class="deger">${u.fmtKisa(d.v)}</text>`;
      s += '</g>';
    });
    s += `<text x="${W - 2}" y="${yS(max / 2) - 3}" class="eksen-yazi" text-anchor="end">${u.fmtKisa(max / 2)}</text>`;
    return s + '</svg>';
  }

  // =====================================================================
  //  Ay şeridi: aylar yan yana (takvim gibi), hızlı geçiş
  // =====================================================================
  /** aylar: ['2026-01', ...]; ek(ay) -> {yazi, oran(0..1), sinif} */
  ozet.aySeridi = function (aylar, secili, onSec, ek) {
    let h = '<div class="ay-seridi"><button class="ay-ok" data-y="-1" aria-label="Önceki">‹</button><div class="ay-liste">';
    let yilOnce = '';
    for (const a of aylar) {
      if (yil(a) !== yilOnce) { yilOnce = yil(a); h += `<span class="ay-yil">${yilOnce}</span>`; }
      const e = ek ? ek(a) || {} : {};
      h += `<button class="ay-hap ${a === secili ? 'secili' : ''} ${e.sinif || ''}" data-ay="${a}" title="${u.ayAd(a)}${e.ipucu ? ' · ' + u.esc(e.ipucu) : ''}"><b>${u.AYLAR[+a.slice(5) - 1].slice(0, 3)}</b>${e.yazi !== undefined ? `<span>${u.esc(e.yazi)}</span>` : ''}${e.oran !== undefined ? `<i class="ay-oran" style="--o:${Math.round(e.oran * 100)}%"></i>` : ''}</button>`;
    }
    h += '</div><button class="ay-ok" data-y="1" aria-label="Sonraki">›</button></div>';
    const el = u.el(h);
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ay]');
      if (b) { onSec(b.dataset.ay); return; }
      const y = e.target.closest('[data-y]');
      if (y) { const i = aylar.indexOf(secili) + Number(y.dataset.y); if (i >= 0 && i < aylar.length) onSec(aylar[i]); }
    });
    setTimeout(() => { const s = el.querySelector('.secili'); let k = s && s.parentElement; while (k && k !== document.body && k.scrollWidth <= k.clientWidth + 1) k = k.parentElement; if (k && k !== document.body) { const a = s.getBoundingClientRect(), b = k.getBoundingClientRect(); k.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2; } }, 0); // v76: yalnız yana kayar, sayfayı aşağı itmez
    return el;
  };
})();
