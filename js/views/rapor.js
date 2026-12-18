/* Rapor: yönetici özeti (bir bakışta: ne ödenecek, ne zaman, neden değişti) ve aylık rapor (müdür için ayrıntı tabloları).
   - Üstte özet: ödenecek toplam, 18 / 25 ve LNG/CNG ödeme planı, önceki aya göre değişimin kaynakları (köprü),
     temel göstergeler ve dikkat edilecekler (veri kontrolünden)
   - Altta ayrıntı: şirket bazında ödemeler, LNG/CNG tedarikçileri, birim fiyatlar ve TÜFE, yılbaşından bugüne, muhasebe kaydı özeti
   Tutarlar milyon TL (ana sayfadaki gibi); "000" tam TL yapar. Yazdır / PDF, Paylaş ve Excel aynı bölümlerden üretilir.
   Köprü: ödenecek tutarın değişimi = alış miktarı + kullanım amacı dağılımı + birim fiyat + önceki ay fiyat farkı (+ diğer); toplamı
   iki ayın farkına kuruşu kuruşuna eşittir (GT.analiz ayrıştırması, KDV dahil). */
(function () {
  'use strict';
  const GT = window.GT, u = GT.u;
  const ok = (v) => typeof v === 'number' && isFinite(v);
  const MOD = 'gt.rapor.mod';
  const oncekiYil = (a) => `${+a.slice(0, 4) - 1}${a.slice(4)}`;
  const oranF = (a, b) => (ok(a) && ok(b) && a ? b / a - 1 : null);
  const oranMetin = (f) => (f === null ? '–' : Math.abs(f) < 5e-5 ? '%0' : (f > 0 ? '▲ ' : '▼ ') + u.fmtYuzde(Math.abs(f), 1));
  const isaret = (v) => (v > 0 ? '+' : v < 0 ? '−' : '');
  const ay3 = (a) => u.AYLAR[+a.slice(5) - 1].slice(0, 3);

  /** Bir ayın temel tutarları (KDV dahil TL, Sm3) */
  function ayTutar(a) {
    const h = GT.h, ob = h.odemeBotas(a), oc = h.odemeCng(a), oz = h.ozet(a);
    const sm3 = oz.botasSm3 + oz.cngSm3, donemFt = ob.toplam.B + oc.toplam.donem;
    return {
      ay: a, botas: ob.toplam.J, botasDonem: ob.toplam.B, fiyatFarki: ob.toplam.G, tk: ob.toplam.Jtk, cng: oc.toplam.toplam, cngDonem: oc.toplam.donem, cngRevize: oc.toplam.revize,
      toplam: ob.toplam.J + oc.toplam.toplam, botasSm3: oz.botasSm3, cngSm3: oz.cngSm3, sm3, maliyet: sm3 ? donemFt / sm3 : null,
    };
  }

  /** Değişim tablolarının satırları (v27): ödenecek (Botaş, LNG / CNG), alış miktarı, ortalama maliyet, Botaş Konut fiyatı */
  function gostergeler() {
    const kd = GT.grafik.anaKademeler()[0];
    return [
      { ad: 'Ödenecek toplam', alt: 'KDV dahil', fn: (x) => x.toplam, tur: 't', ana: true },
      { ad: 'Botaş', fn: (x) => x.botas, tur: 't', alt0: true },
      { ad: 'LNG / CNG', fn: (x) => x.cng, tur: 't', alt0: true },
      { ad: 'Alış miktarı', alt: 'Sm3', fn: (x) => x.sm3, tur: 'm', ana: true },
      { ad: 'Ortalama maliyet', alt: 'TL/Sm3 · dönem faturası', fn: (x) => x.maliyet, tur: 'f' },
      kd ? { ad: `Botaş fiyatı · ${kd.ad}`, alt: 'TL/Sm3 · ÖTV hariç', fn: (x) => { const f = GT.h.botasFiyat(x.ay, kd.id); return f.yok ? null : f.f1; }, tur: 'f' } : null,
    ].filter(Boolean);
  }
  /** Değişimi bir-iki cümleyle anlatır (x0 → x1; tur 'ay' | 'yil'; xy: geçen yılın aynı ayı) */
  function degisimCumlesi(x0, x1, tur, xy) {
    const B = IKI(), F = (v) => `<b>${B.f(Math.abs(v))} ${B.b}</b>`;
    const o = oranF(x0.toplam, x1.toplam);
    const bas = tur === 'ay' ? `${u.ayAd(x1.ay)} ödenecek tutarı ${u.ayAd(x0.ay)} ayına göre` : `Yılbaşından bu yana (${u.ayAd(x0.ay)} → ${u.ayAd(x1.ay)}) aylık ödenecek tutar`;
    let s = o === null || Math.abs(o) < 5e-4 ? `${bas} aynı kaldı.` : `${bas} ${F(x1.toplam - x0.toplam)} <b class="${o > 0 ? 'artis' : 'azalis'}">(${oranMetin(o)})</b> ${o > 0 ? 'arttı' : 'azaldı'}.`;
    const db = x1.botas - x0.botas, dc = x1.cng - x0.cng;
    if (Math.abs(db) + Math.abs(dc) >= 1) s += Math.abs(db) >= Math.abs(dc) ? ` Farkın büyük kısmı Botaş'ta (${isaret(db)}${B.f(Math.abs(db))} ${B.b}).` : ` Farkın büyük kısmı LNG / CNG'de (${isaret(dc)}${B.f(Math.abs(dc))} ${B.b}).`;
    const sm = oranF(x0.sm3, x1.sm3), mf = oranF(x0.maliyet, x1.maliyet), p = [];
    if (sm !== null) p.push(`alış miktarı ${oranMetin(sm)}`);
    if (mf !== null) p.push(`ortalama maliyet ${oranMetin(mf)}`);
    if (p.length) s += ` Aynı dönemde ${p.join(', ')} değişti.`;
    if (tur === 'yil') {
      // hizmet bedeline uygulanan TÜFE, birikimli
      const l = [];
      for (let a = u.ayKaydir(x0.ay, 1); a <= x1.ay; a = u.ayKaydir(a, 1)) l.push(GT.h.tufeUygulanan(a));
      if (l.length && l.every(ok)) s += ` Hizmet bedellerine uygulanan TÜFE bu sürede birikimli <b>${u.fmtYuzde(l.reduce((m, t) => m * (1 + t), 1) - 1, 2)}</b>.`;
      if (xy) { const g = oranF(xy.toplam, x1.toplam); if (g !== null) s += ` Geçen yılın aynı ayına (${u.ayAd(xy.ay)}) göre ${oranMetin(g)}.`; }
    }
    return s;
  }

  const ETKI = {
    hacim: { ad: 'Alış miktarı', alt: 'toplam Sm3 değişimi × önceki ortalama fiyat' },
    karisim: { ad: 'Kullanım amacı dağılımı', alt: 'alışın ucuz / pahalı fiyatlı kullanım amaçları arasında kayması' },
    fiyat: { ad: 'Birim fiyat', alt: 'Botaş fiyatı, ÖTV ve hizmet bedeli (TÜFE) değişimi' },
    ff: { ad: 'Önceki ay fiyat farkı', alt: 'revize edilen miktarlardan doğan farkın değişimi' },
    diger: { ad: 'Diğer', alt: 'elle girilen tutar, taşıma ve indirim' },
  };
  /** Ödenecek tutarın pm → ay değişimini etkilere ayırır (KDV dahil). Etkilerin toplamı farka eşittir */
  function kopru(ay, pm) {
    const A = GT.analiz, k = 1 + GT.h.kdv();
    const a1 = ayTutar(ay), a0 = ayTutar(pm);
    const tb = A.topla(A.ayristir(pm, ay, 'botas', '')), tc = A.topla(A.ayristir(pm, ay, 'cng', ''));
    const b = { hacim: tb.H * k, karisim: tb.K * k, fiyat: (tb.F + tb.E) * k, ff: a1.fiyatFarki - a0.fiyatFarki };
    b.diger = a1.botas - a0.botas - (b.hacim + b.karisim + b.fiyat + b.ff);
    const c = { hacim: tc.H * k, karisim: tc.K * k, fiyat: (tc.F + tc.E) * k, ff: a1.cngRevize - a0.cngRevize };
    c.diger = a1.cng - a0.cng - (c.hacim + c.karisim + c.fiyat + c.ff);
    const etkiler = Object.keys(ETKI).map((id) => ({ id, ad: ETKI[id].ad, alt: ETKI[id].alt, botas: b[id], cng: c[id], toplam: b[id] + c[id] }));
    return { a0, a1, etkiler, fark: a1.toplam - a0.toplam, sm3Oran: oranF(a0.sm3, a1.sm3), fiyatOran: oranF(a0.maliyet, a1.maliyet) };
  }

  /** Raporun bütün verisi: özet + bölümler. Hücreler birimsizdir ({ t } tutar, { m } miktar, { o } değişim …); ekran, paylaşım ve
      Excel aynı bölümlerden çizilir */
  function veri(ay) {
    const h = GT.h, S = GT.S, veriA = GT.store.veriAylari();
    const pm = u.ayKaydir(ay, -1), py = oncekiYil(ay);
    const pmVar = veriA.includes(pm), pyVar = veriA.includes(py);
    const a1 = ayTutar(ay), a0 = pmVar ? ayTutar(pm) : null, ay_ = pyVar ? ayTutar(py) : null;
    const kp = pmVar ? kopru(ay, pm) : null;
    const tk = h.taksitler(ay);
    const odemeAy = u.ayKaydir(ay, S.ana.ayarlar.odemeAyKaydir === undefined ? 1 : S.ana.ayarlar.odemeAyKaydir);
    const bugun = new Date(); bugun.setHours(0, 0, 0, 0);
    let sirada = false;
    const plan = tk.map((x, i) => {
      const s = !sirada && x.tarih >= bugun && a1.tk[i];
      if (s) sirada = true;
      return { ad: `${x.tarih.getDate()} ${u.AYLAR[x.tarih.getMonth()]}`, alt: `%${Math.round(x.oran * 100)} · Botaş · ${u.gunAd(x.tarih).toLocaleLowerCase('tr')}`, tutar: a1.tk[i] || 0, siradaki: !!s };
    });
    plan.push({ ad: 'LNG / CNG', alt: 'tedarikçi ödemeleri', tutar: a1.cng, lng: true });
    const bolumler = [];

    // ---- köprü: neden değişti ----
    if (kp) {
      const enb = Math.max(1, ...kp.etkiler.map((e) => Math.abs(e.toplam)));
      const satirlar = [{ tip: 'grup', h: [{ y: `${u.ayAd(pm)} ödenecek` }, { t: kp.a0.botas }, { t: kp.a0.cng }, { t: kp.a0.toplam }, ''] }];
      for (const e of kp.etkiler) {
        if (e.id === 'diger' && Math.abs(e.botas) < 1 && Math.abs(e.cng) < 1) continue;
        satirlar.push({ h: [{ y: e.ad, alt: e.id === 'hacim' && kp.sm3Oran !== null ? `Sm3 ${isaret(kp.sm3Oran)}${u.fmtYuzde(Math.abs(kp.sm3Oran), 1)} · önceki ortalama fiyatla` : e.alt }, { fark: e.botas }, { fark: e.cng }, { fark: e.toplam, kalin: true }, { cubuk: e.toplam, enb }] });
      }
      satirlar.push({ tip: 'toplam', h: [{ y: `${u.ayAd(ay)} ödenecek` }, { t: kp.a1.botas }, { t: kp.a1.cng }, { t: kp.a1.toplam }, ''] });
      bolumler.push({ id: 'kopru', ozet: true, baslik: 'Neden değişti?', alt: `${u.ayAd(pm)} → ${u.ayAd(ay)} · ödenecek tutar, KDV dahil`, kolonlar: [{ ad: 'Etki' }, { ad: 'Botaş', b: 't' }, { ad: 'LNG / CNG', b: 't' }, { ad: 'Toplam', b: 't' }, { ad: '', cubuk: true }], satirlar,
        not: 'Etkilerin toplamı iki ayın farkına eşittir. Miktar ve fiyat birlikte değiştiğinde doğan ek tutar birim fiyat satırındadır.' });
    }

    // ---- v27 (kullanıcı istedi): aylık değişim ve yıllık değişim — sade tablolar, üstünde birer cümleyle (eski "Temel
    //      göstergeler" tablosunun yerine; kademe fiyatları ayrıntıda "Botaş birim fiyatları"nda) ----
    {
      const G = gostergeler();
      const tablo = (x0, x1, ad0, ad1) => ({ // v43: yeni ay solda
        kolonlar: [{ ad: 'Gösterge' }, { ad: ad1 }, { ad: ad0 }, { ad: 'Fark' }, { ad: 'Değişim' }],
        satirlar: G.map((g) => {
          const v0 = g.fn(x0), v1 = g.fn(x1), sar = (v) => (g.tur === 't' ? { t: v } : g.tur === 'm' ? { m: v } : { f: v, d: 4 });
          return { tip: g.ana ? 'grup' : g.alt0 ? 'alt' : '', h: [{ y: g.ad, alt: g.alt }, sar(v1), sar(v0), ok(v0) && ok(v1) ? { fark: v1 - v0, d: g.tur === 'f' ? 4 : undefined } : '', { o: [v0, v1] }] };
        }),
      });
      if (a0) bolumler.push(Object.assign({ id: 'aylik', ozet: true, baslik: 'Aylık değişim', alt: `${u.ayAd(pm)} → ${u.ayAd(ay)} · ödenecek tutarlar KDV dahil`, cumle: degisimCumlesi(a0, a1, 'ay') }, tablo(a0, a1, u.ayKisa(pm), u.ayKisa(ay))));
      // yıllık: geçen yıl sonu (Aralık) → bu ay; o ay yoksa yılın ilk ayı. Geçen yılın aynı ayı varsa o da ayrıca
      const yil = ay.slice(0, 4), ys = `${+yil - 1}-12`, yilA = veriA.filter((a) => a.slice(0, 4) === yil && a <= ay);
      const taban = veriA.includes(ys) ? ys : yilA[0] && yilA[0] !== ay ? yilA[0] : null;
      if (taban) {
        const x0 = ayTutar(taban);
        const b = Object.assign({ id: 'yillik', ozet: true, baslik: 'Yıllık değişim', alt: `${taban === ys ? 'yılbaşından bu yana · ' : ''}${u.ayAd(taban)} → ${u.ayAd(ay)}${ay_ ? ` · geçen yılın aynı ayı ${u.ayAd(py)}` : ''}`, cumle: degisimCumlesi(x0, a1, 'yil', ay_) }, tablo(x0, a1, u.ayKisa(taban) + (taban === ys ? ' (yıl sonu)' : ''), u.ayKisa(ay)));
        if (ay_) { b.kolonlar.push({ ad: u.ayKisa(py) }, { ad: 'Geçen yıla göre' }); b.satirlar.forEach((s, i) => { const g = G[i], v = g.fn(ay_); s.h.push(g.tur === 't' ? { t: v } : g.tur === 'm' ? { m: v } : { f: v, d: 4 }, { o: [v, g.fn(a1)] }); }); }
        { const M = GT.tam.birimAl(false); b.not = `${yil} yıl toplamı (${yilA.length} ay): ödenecek ${M.f(u.sum(yilA, (a) => ayTutar(a).toplam))} mn TL · alış ${M.m(u.sum(yilA, (a) => ayTutar(a).sm3))} mn Sm3.`; }
        bolumler.push(b);
      }
    }

    // ---- şirket bazında ödemeler ----
    {
      const ob = h.odemeBotas(ay), ob0 = pmVar ? h.odemeBotas(pm) : null;
      const onceki = (ad) => { const s = ob0 && ob0.satirlar.find((x) => x.sirket === ad); return s ? s.J : null; };
      const kolonlar = [{ ad: 'Şirket' }, { ad: 'Alış', b: 'm' }, { ad: 'Dönem faturası', b: 't' }, { ad: 'Fiyat farkı', b: 't' }, { ad: 'Ödenecek', b: 't' }].concat(tk.map((x) => ({ ad: `${x.tarih.getDate()} ${u.AYLAR[x.tarih.getMonth()].slice(0, 3)} · %${Math.round(x.oran * 100)}`, b: 't' })), [{ ad: 'TL/Sm3' }]);
      if (ob0) kolonlar.push({ ad: 'Geçen aya göre' });
      const hucreler = (ad, x, sm3, o, nokta) => { const c = [{ y: ad, nokta }, { m: sm3 }, { t: x.B }, { t: x.G }, { t: x.J, kalin: true }].concat(x.Jtk.map((v) => ({ t: v })), [{ f: sm3 ? x.B / sm3 : null, d: 4 }]); if (ob0) c.push({ o: [o, x.J] }); return c; };
      const satirlar = [];
      for (const g of ob.gruplar) {
        const gs = u.sum(g.satirlar, (s) => h.botasDonem(ay, s.sirket).sm3);
        satirlar.push({ tip: 'grup', h: hucreler(GT.ozet.grupAdi(g), g.toplam, gs, ob0 ? u.sum(g.satirlar, (s) => onceki(s.sirket)) : null) });
        if (g.satirlar.length > 1 || GT.ozet.grupAdi(g) !== g.satirlar[0].sirket) for (const s of g.satirlar) satirlar.push({ tip: 'alt', h: hucreler(s.sirket, s, h.botasDonem(ay, s.sirket).sm3, onceki(s.sirket), u.sirketRenk(s.sirket)) });
      }
      satirlar.push({ tip: 'toplam', h: hucreler('Botaş toplamı', ob.toplam, a1.botasSm3, ob0 ? ob0.toplam.J : null) });
      bolumler.push({ id: 'sirket', baslik: 'Şirket bazında Botaş ödemeleri', alt: `${u.ayAd(ay)} alışları · ödemesi ${u.ayAd(odemeAy)} · KDV dahil`, kolonlar, satirlar, not: 'Ödenecek = dönem faturası + önceki ay fiyat farkı. TL/Sm3 = dönem faturası ÷ alış (taşıma hariç).' });
    }

    // ---- LNG / CNG tedarikçileri ----
    {
      const oc = h.odemeCng(ay), oc0 = pmVar ? h.odemeCng(pm) : null;
      const kolonlar = [{ ad: 'Tedarikçi' }, { ad: 'Alış', b: 'm' }, { ad: 'Dönem faturası', b: 't' }, { ad: 'Fiyat farkı', b: 't' }, { ad: 'Ödenecek', b: 't' }, { ad: 'TL/Sm3' }];
      if (oc0) kolonlar.push({ ad: 'Geçen aya göre' });
      const satirlar = oc.satirlar.filter((x) => x.toplam || x.sm3).sort((a, b) => b.toplam - a.toplam).map((x) => {
        const o = oc0 && oc0.satirlar.find((y) => y.ted === x.ted);
        const c = [{ y: x.ted, alt: h.tedarikci(x.ted).gaz || '' }, { m: x.sm3 }, { t: x.donem }, { t: x.revize }, { t: x.toplam, kalin: true }, { f: x.sm3 ? x.donem / x.sm3 : null, d: 4 }];
        if (oc0) c.push({ o: [o ? o.toplam : null, x.toplam] });
        return { h: c };
      });
      const tc = [{ y: 'LNG / CNG toplamı' }, { m: a1.cngSm3 }, { t: oc.toplam.donem }, { t: oc.toplam.revize }, { t: oc.toplam.toplam, kalin: true }, { f: a1.cngSm3 ? oc.toplam.donem / a1.cngSm3 : null, d: 4 }];
      if (oc0) tc.push({ o: [oc0.toplam.toplam, oc.toplam.toplam] });
      satirlar.push({ tip: 'toplam', h: tc });
      bolumler.push({ id: 'cng', baslik: 'LNG / CNG tedarikçileri', alt: `${u.ayAd(ay)} alışları · KDV dahil`, kolonlar, satirlar });
    }

    // ---- birim fiyatlar ve TÜFE ----
    {
      const kolonlar = [{ ad: 'Kullanım amacı' }, { ad: u.ayKisa(ay) }];
      if (pmVar) kolonlar.push({ ad: u.ayKisa(pm) }, { ad: 'Değişim' });
      const fy = (a, kd) => { const f = h.botasFiyat(a, kd); return f.yok || !f.f1 ? null : f.f1; };
      const satirlar = GT.grafik.kademeSirasi().filter((kd) => fy(ay, kd) !== null).map((kd) => {
        const c = [{ y: GT.grafik.kademeAd(kd) }, { f: fy(ay, kd), d: 4 }];
        if (pmVar) c.push({ f: fy(pm, kd), d: 4 }, { o: [fy(pm, kd), fy(ay, kd)] });
        return { h: c };
      });
      const d = S.donem[ay];
      const elle = d && d.hizmet ? Object.keys(d.hizmet).filter((id) => typeof d.hizmet[id] === 'number').length : 0;
      const t = h.tufeUygulanan(ay);
      bolumler.push({ id: 'fiyat', baslik: 'Botaş birim fiyatları', alt: 'TL/Sm3 · ÖTV ve KDV hariç', kolonlar, satirlar,
        not: `Hizmet bedeli: ${u.ayAd(ay)} = ${u.ayAd(pm)} × (1 + ${u.ayAd(h.tufeKaynakAy(ay))} TÜFE ${t === null ? 'girilmedi' : u.fmtYuzde(t, 2)}).${elle ? ` ${elle} lokasyonda hizmet bedeli elle girildi.` : ''}` });
    }

    // ---- yılbaşından bugüne ----
    {
      const yil = ay.slice(0, 4), aylar = veriA.filter((a) => a.slice(0, 4) === yil && a <= ay);
      const l = aylar.map(ayTutar);
      const top = { sm3: u.sum(l, (x) => x.sm3), botas: u.sum(l, (x) => x.botas), cng: u.sum(l, (x) => x.cng), toplam: u.sum(l, (x) => x.toplam), donem: u.sum(l, (x) => x.botasDonem + x.cngDonem) };
      const satirlar = [{ tip: 'grup', h: [{ y: `${yil} · ${ay3(aylar[0] || ay)}–${ay3(ay)} toplamı`, alt: `${aylar.length} ay` }, { m: top.sm3 }, { t: top.botas }, { t: top.cng }, { t: top.toplam, kalin: true }, { f: top.sm3 ? top.donem / top.sm3 : null, d: 4 }, ''] }];
      l.slice().reverse().forEach((x) => { const o = veriA.includes(u.ayKaydir(x.ay, -1)) ? ayTutar(u.ayKaydir(x.ay, -1)) : null; satirlar.push({ tip: x.ay === ay ? 'vurgu' : '', h: [{ y: u.ayAd(x.ay) }, { m: x.sm3 }, { t: x.botas }, { t: x.cng }, { t: x.toplam, kalin: true }, { f: x.maliyet, d: 4 }, o ? { o: [o.toplam, x.toplam] } : ''] }); });
      bolumler.push({ id: 'yil', baslik: 'Yılbaşından bugüne', alt: `${yil} · ödenecek tutarlar KDV dahil · en yeni ay üstte`, kolonlar: [{ ad: 'Ay' }, { ad: 'Alış', b: 'm' }, { ad: 'Botaş', b: 't' }, { ad: 'LNG / CNG', b: 't' }, { ad: 'Ödenecek toplam', b: 't' }, { ad: 'TL/Sm3' }, { ad: 'Önceki aya göre' }], satirlar, ozetTop: top, aylar });
    }

    // ---- muhasebe kaydı özeti ----
    {
      const satirlar = h.sirketler().map((s) => { const ic = h.icmal(ay, s.ad); return { h: [{ y: s.ad, nokta: u.sirketRenk(s.ad) }, { m: ic.alis.toplam }, { t: ic.maliyet.konut }, { t: ic.maliyet.serbest }, { t: ic.maliyet.cng }, { t: ic.maliyet.toplam, kalin: true }] }; });
      const ic = h.sirketler().map((s) => h.icmal(ay, s.ad));
      satirlar.push({ tip: 'toplam', h: [{ y: 'Toplam' }, { m: u.sum(ic, (x) => x.alis.toplam) }, { t: u.sum(ic, (x) => x.maliyet.konut) }, { t: u.sum(ic, (x) => x.maliyet.serbest) }, { t: u.sum(ic, (x) => x.maliyet.cng) }, { t: u.sum(ic, (x) => x.maliyet.toplam), kalin: true }] });
      const kn = GT.kontrol.calistir(ay);
      bolumler.push({ id: 'kayit', baslik: 'Muhasebe kaydı özeti', alt: 'icmal maliyet · dönem faturası + revize · KDV hariç', kolonlar: [{ ad: 'Şirket' }, { ad: 'Alış', b: 'm' }, { ad: 'Konut maliyet', b: 't' }, { ad: 'Serbest maliyet', b: 't' }, { ad: 'LNG-CNG maliyet', b: 't' }, { ad: 'Toplam maliyet', b: 't' }], satirlar,
        not: `Kayıt ↔ Ödemeler mutabakatı: ${kn.mutabakat.every((m) => m.tamam) ? '✓ dönem faturaları tutuyor' : '✗ fark var (Kayıt sayfasına bakın)'}. Ayrıntılı fiş Kayıt sayfasındadır.` });
    }

    // özet sırası (v27): aylık değişim, yıllık değişim, neden değişti
    const ONC = ['aylik', 'yillik', 'kopru'];
    bolumler.sort((x, y) => (ONC.indexOf(x.id) + 1 || 99) - (ONC.indexOf(y.id) + 1 || 99));
    return { ay, pm: pmVar ? pm : null, py: pyVar ? py : null, odemeAy, a1, a0, kopru: kp, plan, bolumler, dikkat: GT.kontrol.onemli(ay), kontrol: GT.kontrol.calistir(ay).sayim };
  }

  // ---------------- çizim ----------------
  const IKI = () => GT.tam.IKI;
  function hucreHtml(c, ilk) {
    const etiket = ilk ? 'th' : 'td';
    if (c === null || c === undefined || c === '') return `<${etiket}></${etiket}>`;
    if (typeof c !== 'object') return `<${etiket}>${u.esc(c)}</${etiket}>`;
    if ('t' in c) return `<td class="${c.kalin ? 'top' : ''}">${IKI().f(c.t)}</td>`;
    if ('m' in c) return `<td>${IKI().m(c.m)}</td>`;
    if ('fark' in c) { const v = c.fark, e = c.d !== undefined ? 5e-5 : 0.5, s = !ok(v) || Math.abs(v) < e ? '' : v > 0 ? 'artis' : 'azalis'; return `<td class="${s}${c.kalin ? ' top' : ''}">${ok(v) ? (Math.abs(v) < e ? '' : isaret(v)) + (c.d !== undefined ? u.fmt(Math.abs(v), c.d) : IKI().f(Math.abs(v))) : '–'}</td>`; }
    if ('o' in c) { const f = oranF(c.o[0], c.o[1]); return `<td class="${f === null || Math.abs(f) < 5e-5 ? '' : f > 0 ? 'artis' : 'azalis'}">${oranMetin(f)}</td>`; }
    if ('cubuk' in c) { const v = c.cubuk; return `<td class="rp-cubuk-h"><span class="rp-cubuk ${v > 0 ? 'artis' : 'azalis'}" aria-hidden="true"><i style="width:${Math.min(50, (Math.abs(v) / c.enb) * 50).toFixed(1)}%"></i></span></td>`; }
    if ('f' in c) return `<td>${ok(c.f) ? u.fmt(c.f, c.d === undefined ? 2 : c.d) : '–'}</td>`;
    return `<${etiket}>${c.nokta ? `<i class="renk-nokta" style="--renk:${c.nokta}"></i>` : ''}${u.esc(c.y)}${c.alt ? `<small>${u.esc(c.alt)}</small>` : ''}</${etiket}>`;
  }
  const SINIF = { grup: 'grup-satir', alt: 'alt-satir', toplam: 'genel', vurgu: 'secili' };
  /** v25 (kullanıcı istedi): bölüm başlığında birim rozetleri; tablodaki rakamların TL mi, Sm3 mü, TL/Sm3 mü olduğu ilk bakışta */
  function rozetler(b) {
    const hucre = (fn) => b.satirlar.some((s) => s.h.some((c) => c && typeof c === 'object' && fn(c)));
    const t = b.kolonlar.some((k) => k.b === 't') || hucre((c) => 't' in c || 'fark' in c);
    const m = b.kolonlar.some((k) => k.b === 'm') || hucre((c) => 'm' in c);
    const f = /TL\/Sm3/.test(b.alt || '') || b.kolonlar.some((k) => /TL\/Sm3/.test(k.ad)) || hucre((c) => 'f' in c);
    return (t ? u.birimRozet('tl', /KDV dahil/.test(b.alt || '') ? 'KDV dahil' : '', 'iki') : '') + (m ? u.birimRozet('sm3', '', 'iki') : '') + (f ? u.birimRozet('fiyat') : '');
  }
  function bolumHtml(b) {
    const bas = b.kolonlar.map((k) => `<th${k.cubuk ? ' class="rp-cubuk-h" aria-hidden="true"' : ''}>${u.esc(k.ad)}${k.b ? `<small>${k.b === 'm' ? IKI().mb : IKI().b}</small>` : ''}</th>`).join('');
    const govde = b.satirlar.map((s) => `<tr class="${SINIF[s.tip] || ''}">${s.h.map((c, i) => hucreHtml(c, i === 0)).join('')}</tr>`).join('');
    return `<section class="kart rp-kart" data-rp="${b.id}"><h3>${u.esc(b.baslik)} <span class="rp-birim">${rozetler(b)}</span> <span class="soluk kucuk">${u.esc((b.alt || '').replace(/^TL\/Sm3 · /, ''))}</span></h3>${b.cumle ? `<p class="rp-acik">${b.cumle}</p>` : ''}<div class="rp-kap"><table class="pn-tablo rp-tablo rp-${b.id}"><thead><tr>${bas}</tr></thead><tbody>${govde}</tbody></table></div>${b.not ? `<p class="pn-not">${u.esc(b.not)}</p>` : ''}</section>`;
  }
  /** Paylaşım modeli hücresi (B: seçili birim) */
  function hucreModel(c, B) {
    if (c === null || c === undefined || c === '') return '';
    if (typeof c !== 'object') return String(c);
    if ('t' in c) return B.f(c.t);
    if ('m' in c) return B.m(c.m);
    if ('fark' in c) { const e = c.d !== undefined ? 5e-5 : 0.5; return ok(c.fark) ? (Math.abs(c.fark) < e ? '' : isaret(c.fark)) + (c.d !== undefined ? u.fmt(Math.abs(c.fark), c.d) : B.f(Math.abs(c.fark))) : '–'; }
    if ('o' in c) return Object.assign({ y: '' }, GT.paylas.degisim(c.o[1], c.o[0], 1));
    if ('cubuk' in c) return '';
    if ('f' in c) return ok(c.f) ? u.fmt(c.f, c.d === undefined ? 2 : c.d) : '–';
    return c.nokta ? { y: c.y, nokta: c.nokta } : c.y;
  }
  const MODEL_TIP = { grup: 'grup', alt: 'alt', toplam: 'toplam', vurgu: 'vurgu' };
  function model(v, tam, ozetMi) {
    const B = GT.tam.birimAl(tam);
    const bl = v.bolumler.filter((b) => !ozetMi || b.ozet).map((b) => {
      const kk = b.kolonlar.map((k, i) => ({ k, i })).filter((x) => !x.k.cubuk);
      return { baslik: b.baslik, kolonlar: kk.map((x) => ({ ad: x.k.ad + (x.k.b ? ` (${x.k.b === 'm' ? B.mb : B.b})` : '') })), satirlar: b.satirlar.map((s) => ({ tip: MODEL_TIP[s.tip] || '', h: kk.map((x) => hucreModel(s.h[x.i], B)) })) };
    });
    const planYazi = v.plan.map((p) => `${p.ad}: ${B.f(p.tutar)}`).join(' · ');
    return { ust: u.ayAd(v.ay), baslik: ozetMi ? 'Yönetici özeti' : 'Aylık rapor', alt: `Ödenecek ${B.f(v.a1.toplam)} ${B.b} · ${planYazi}`, bolumler: bl, not: `${u.ayAd(v.ay)} alışları · ödemesi ${u.ayAd(v.odemeAy)} · KDV dahil`, dosya: `${ozetMi ? 'yonetici-ozeti' : 'aylik-rapor'}-${v.ay}` };
  }
  function excel(v) {
    const sayfalar = v.bolumler.map((b) => {
      const kk = b.kolonlar.map((k, i) => ({ k, i })).filter((x) => !x.k.cubuk);
      const rows = [[{ v: `${b.baslik} – ${u.ayAd(v.ay)}${b.alt ? ' · ' + b.alt : ''}`, s: 'kalin' }], kk.map((x) => x.k.ad + (x.k.b ? (x.k.b === 'm' ? ' (Sm3)' : ' (TL)') : ''))];
      for (const s of b.satirlar) {
        const kalin = s.tip === 'grup' || s.tip === 'toplam';
        rows.push(kk.map((x) => {
          const c = s.h[x.i];
          if (c === null || c === undefined || c === '') return kalin ? { v: '', s: 'kalin' } : '';
          if (typeof c !== 'object') return kalin ? { v: String(c), s: 'kalin' } : String(c);
          if ('t' in c) return ok(c.t) ? { v: c.t, s: kalin ? 'kalinSayi' : 'sayi' } : '';
          if ('m' in c) return ok(c.m) ? { v: c.m, s: kalin ? 'kalinSayi' : 'sayi' } : '';
          if ('fark' in c) return ok(c.fark) ? { v: c.fark, s: c.d !== undefined ? 'sayi4' : 'sayi' } : '';
          if ('o' in c) { const f = oranF(c.o[0], c.o[1]); return f === null ? '' : { v: f, s: 'yuzde' }; }
          if ('f' in c) return ok(c.f) ? { v: c.f, s: 'sayi4' } : '';
          return kalin ? { v: c.y, s: 'kalin' } : c.y;
        }));
      }
      return { ad: b.baslik.replace(/[?]/g, '').replace(/\s*\/\s*/g, '-'), satirlar: rows, baslikSatiri: 1, genislik: kk.map((x, i) => (i === 0 ? 34 : 18)) };
    });
    GT.xlsx.indir(`Rapor_${v.ay}`, sayfalar);
  }

  /** Bir cümleyle: ne ödenecek, ne kadar değişti, en büyük etkenler */
  function cumle(v) {
    const F = (x) => `<b>${IKI().f(x)} ${IKI().b}</b>`;
    let s = `${u.ayAd(v.ay)} alışları için ${u.ayAd(v.odemeAy)} ayında toplam ${F(v.a1.toplam)} ödenecek.`;
    const kp = v.kopru;
    if (!kp) return s;
    const fark = kp.fark, oran = oranF(kp.a0.toplam, kp.a1.toplam);
    if (Math.abs(fark) < 1) return s + ` Tutar ${u.ayAd(v.pm)} ile aynı.`;
    s += ` ${u.ayAd(v.pm)} ayına göre ${F(Math.abs(fark))}${oran === null ? '' : ` (${u.fmtYuzde(Math.abs(oran), 1)})`} <b class="${fark > 0 ? 'artis' : 'azalis'}">${fark > 0 ? 'arttı' : 'azaldı'}</b>.`;
    const onemli = kp.etkiler.filter((e) => Math.abs(e.toplam) >= Math.abs(fark) * 0.05 && Math.abs(e.toplam) >= 1).sort((a, b) => Math.abs(b.toplam) - Math.abs(a.toplam)).slice(0, 3);
    if (onemli.length) {
      const yaz = (e) => `${u.trLower(e.ad)} ${isaret(e.toplam)}${IKI().f(Math.abs(e.toplam))}`;
      s += ` En büyük etken <b>${u.trLower(onemli[0].ad)}</b>: ${isaret(onemli[0].toplam)}${IKI().f(Math.abs(onemli[0].toplam))} ${IKI().b}${onemli[0].id === 'hacim' && kp.sm3Oran !== null ? ` (alış Sm3 ${isaret(kp.sm3Oran)}${u.fmtYuzde(Math.abs(kp.sm3Oran), 1)})` : ''}`;
      if (onemli.length > 1) s += `; ardından ${onemli.slice(1).map(yaz).join(', ')}`;
      s += '.';
    }
    return s;
  }

  GT.rapor = { veri, kopru, ayTutar, hucreModel,
    /** "Botaş birim fiyatları" bölümü: { html, model } (TÜFE sayfasındaki pencerede de açılır; js/tufe-pencere.js) */
    fiyat(ay) { const v = veri(ay), b = v.bolumler.find((x) => x.id === 'fiyat'); return b ? { html: bolumHtml(b), model: () => model(Object.assign({}, v, { bolumler: [b] }), false, false) } : null; } };
  GT.sayfalar.rapor = {
    ciz(kap, ay) {
      const app = GT.app;
      const v = veri(ay);
      let mod = localStorage.getItem(MOD) === 'ozet' ? 'ozet' : 'ayrinti';
      const tamMi = () => !!kok && kok.classList.contains('tam-acik');
      app.baslik(kap, 'Rapor & Sunum', `${u.ayAd(ay)} · yönetici özeti, aylık ve yıllık değişim, aylık rapor ve sunum · tutarlar milyon TL, KDV dahil`, [
        GT.kontrol.dugme(ay),
        { yazi: '🎞 Sunum', ipucu: 'Seçtiğiniz aylardan ya da trendden sunum hazırlayın', tik: () => { const s = document.querySelector('.sn-kart'); if (s) { s.scrollIntoView({ behavior: 'smooth', block: 'start' }); const b = s.querySelector('[data-sn-yap]'); if (b) b.focus({ preventScroll: true }); } } },
        { yazi: '🖨 Yazdır / PDF', ipucu: 'Raporu yazdır ya da PDF olarak kaydet', tik: () => window.print() },
        { yazi: '⬇ Excel', tik: () => excel(v) },
      ]);
      const arac = u.el(`<div class="rp-arac"><div class="pn-grup" role="group" aria-label="Görünüm"><span class="et">Görünüm</span>
        <button type="button" class="kd-cip" data-mod="ozet">Yönetici özeti</button><button type="button" class="kd-cip" data-mod="ayrinti">Özet + ayrıntılı rapor</button></div><span class="rp-sag">${GT.tam.tamBtn(false)}</span></div>`);
      arac.querySelector('.rp-sag').appendChild(GT.paylas.buton(() => model(v, tamMi(), mod === 'ozet')));
      kap.appendChild(arac);

      const fark = v.kopru ? v.kopru.fark : null, oran = v.kopru ? oranF(v.kopru.a0.toplam, v.kopru.a1.toplam) : null;
      const kok = u.el(`<article class="rp" data-tam-kap>
        <header class="rp-yazdir-bas"><b>${u.esc(GT.ozet.baslik())}</b><span>${u.ayAd(ay)} raporu · hazırlanma ${u.tarih(new Date())}${app.kullaniciAdi() ? ' · ' + u.esc(app.kullaniciAdi()) : ''}</span></header>
        <section class="rp-hero">
          <div class="rp-hero-sol">
            <div class="rp-et">Ödenecek toplam ${u.birimRozet('tl', 'KDV dahil', 'iki')}</div>
            <div class="rp-tutar">${IKI().f(v.a1.toplam)} <small>${IKI().b}</small></div>
            <div class="rp-alt">${u.ayAd(ay)} alışları · ödemesi ${u.ayAd(v.odemeAy)}</div>
            ${fark === null ? '' : `<div class="rp-deg ${fark > 0 ? 'artis' : fark < 0 ? 'azalis' : ''}">${oranMetin(oran)} · ${isaret(fark)}${IKI().f(Math.abs(fark))} ${IKI().b} <span class="rp-deg-not">${u.ayAd(v.pm)} ayına göre</span></div>`}
          </div>
          <div class="rp-plan">${v.plan.map((p) => `<div class="rp-p${p.siradaki ? ' siradaki' : ''}${p.lng ? ' lng' : ''}"><span class="rp-p-ad">${u.esc(p.ad)}</span><b>${IKI().f(p.tutar)} <small>${IKI().b}</small></b><span class="rp-p-alt">${u.esc(p.alt)}${p.siradaki ? ' · sıradaki ödeme' : ''}</span></div>`).join('')}</div>
        </section>
        <p class="rp-cumle">${cumle(v)}</p>
        <div class="rp-ozet"></div>
        <section class="kart rp-kart rp-dikkat" data-rp="dikkat"></section>
        <div class="rp-detay"></div>
        <footer class="rp-ayak">Gaz Takip Programı · ${u.ayAd(ay)} · ödeme planı: ayın 18'inde %70, 25'inde %30 · hizmet bedelleri n-2 TÜFE ile güncellenir</footer>
      </article>`);
      v.bolumler.filter((b) => b.ozet).forEach((b) => kok.querySelector('.rp-ozet').insertAdjacentHTML('beforeend', bolumHtml(b)));
      v.bolumler.filter((b) => !b.ozet).forEach((b) => kok.querySelector('.rp-detay').insertAdjacentHTML('beforeend', bolumHtml(b)));
      const dk = kok.querySelector('.rp-dikkat');
      dk.innerHTML = `<h3>Dikkat edilecekler <span class="soluk kucuk">veri kontrolünden · ${v.kontrol.hata} hata, ${v.kontrol.uyari} uyarı, ${v.kontrol.bilgi} bilgi</span><span class="araclar"><button type="button" class="btn kucuk" data-kontrol>Tüm kontroller →</button></span></h3>` +
        (v.dikkat.length ? v.dikkat.map((x) => `<div class="kn-b ${x.sev}"><span class="kn-ik">${x.sev === 'hata' ? '●' : '▲'}</span><div class="kn-m">${u.esc(x.m)}</div></div>`).join('') : '<div class="kn-b tamam"><span class="kn-ik">✓</span><div class="kn-m">Veri kontrolünde hata ya da uyarı yok; Kayıt ile Ödemeler tutuyor.</div></div>');
      dk.querySelector('[data-kontrol]').onclick = () => GT.kontrol.ac(ay);
      // v27: sunum hazırlama (seçilen aylar / trend → önizleme, kayıtlı sunumlar, PDF); raporun üstünde
      kap.appendChild(GT.sunum.kart(ay));
      kap.appendChild(kok);

      const modYaz = () => {
        kok.classList.toggle('yalniz-ozet', mod === 'ozet');
        u.$$('[data-mod]', arac).forEach((b) => { const on = b.dataset.mod === mod; b.classList.toggle('aktif', on); b.setAttribute('aria-pressed', on); });
      };
      arac.addEventListener('click', (e) => {
        if (e.target.closest('[data-tam]')) { const on = !kok.classList.contains('tam-acik'); GT.tam.tamYaz(kok, on); GT.tam.tamYaz(arac, on); return; }
        const b = e.target.closest('[data-mod]');
        if (b) { mod = b.dataset.mod; localStorage.setItem(MOD, mod); modYaz(); }
      });
      modYaz();
    },
  };
})();
